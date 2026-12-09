<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ShipmentResource;
use App\Models\Shipment;
use App\Services\EtaService;
use App\Services\ExceptionService;
use App\Services\ShipmentService;
use App\Services\TrackingService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ShipmentController extends Controller
{
    public function __construct(
        private ShipmentService $shipments,
        private TrackingService $tracking,
        private ExceptionService $exceptions,
        private EtaService $eta,
    ) {
    }

    public function index(Request $request)
    {
        $user = $request->user();

        $query = Shipment::query()
            ->visibleTo($user)
            ->with(['customer', 'carrier', 'origin', 'destination', 'latestTracking'])
            ->withCount('openExceptions');

        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('shipment_number', 'like', "%{$q}%")
                    ->orWhere('reference', 'like', "%{$q}%")
                    ->orWhere('cargo_type', 'like', "%{$q}%");
            });
        }

        if ($status = $request->query('status')) {
            $statuses = array_intersect(explode(',', $status), Shipment::STATUSES);
            if ($statuses) {
                $query->whereIn('current_status', $statuses);
            }
        }

        foreach (['carrier_id', 'origin_location_id', 'destination_location_id'] as $field) {
            if ($value = $request->query($field)) {
                $query->where($field, $value);
            }
        }

        if ($lane = $request->query('lane_region')) {
            $query->where('lane_region', $lane);
        }

        if ($request->query('delayed') === '1') {
            $query->whereNotNull('estimated_arrival')
                ->whereColumn('estimated_arrival', '>', 'expected_arrival');
        } elseif ($request->query('delayed') === '0') {
            $query->where(function ($sub) {
                $sub->whereNull('estimated_arrival')
                    ->orWhereColumn('estimated_arrival', '<=', 'expected_arrival');
            });
        }

        if ($from = $request->query('date_from')) {
            $query->whereDate('expected_departure', '>=', $from);
        }
        if ($to = $request->query('date_to')) {
            $query->whereDate('expected_departure', '<=', $to);
        }

        $sortable = ['shipment_number', 'expected_departure', 'expected_arrival', 'current_status', 'created_at'];
        $sort = in_array($request->query('sort'), $sortable, true) ? $request->query('sort') : 'created_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sort, $dir);

        $perPage = min(max((int) $request->query('per_page', 10), 1), 100);

        return ShipmentResource::collection($query->paginate($perPage)->withQueryString());
    }

    public function store(Request $request)
    {
        $data = $this->validateShipment($request);
        $shipment = $this->shipments->create($data, $request->user());

        return (new ShipmentResource($shipment->load(['customer', 'carrier', 'origin', 'destination', 'items'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Shipment $shipment)
    {
        $this->authorizeView($request, $shipment);

        $shipment->load([
            'customer', 'carrier', 'origin', 'destination', 'items',
            'latestTracking', 'exceptions.creator',
        ]);
        $shipment->loadCount('openExceptions');
        $shipment->load(['trackingEvents.creator', 'trackingEvents.location']);

        return response()->json([
            'shipment' => new ShipmentResource($shipment),
            'tracking' => $shipment->trackingEvents->map(fn ($e) => [
                'id' => $e->id,
                'status' => $e->status,
                'event_time' => optional($e->event_time)->toIso8601String(),
                'location_name' => $e->location_name,
                'lat' => $e->lat,
                'lng' => $e->lng,
                'description' => $e->description,
                'is_exception' => $e->is_exception,
                'created_by' => optional($e->creator)->name,
            ]),
            'eta' => $this->eta->evaluate($shipment),
            'transitions' => $shipment->nextStatuses(),
        ]);
    }

    public function update(Request $request, Shipment $shipment)
    {
        $data = $this->validateShipment($request, $shipment);
        $shipment = $this->shipments->update($shipment, $data, $request->user());

        return new ShipmentResource($shipment->load(['customer', 'carrier', 'origin', 'destination', 'items']));
    }

    public function destroy(Request $request, Shipment $shipment)
    {
        $this->shipments->delete($shipment, $request->user());

        return response()->json(['message' => 'Shipment deleted.']);
    }

    // -----------------------------------------------------------------
    // Tracking
    // -----------------------------------------------------------------

    public function tracking(Request $request, Shipment $shipment)
    {
        $this->authorizeView($request, $shipment);

        return response()->json([
            'data' => $shipment->trackingEvents()
                ->with(['creator', 'location'])
                ->get()
                ->map(fn ($e) => [
                    'id' => $e->id,
                    'status' => $e->status,
                    'event_time' => optional($e->event_time)->toIso8601String(),
                    'location_name' => $e->location_name,
                    'lat' => $e->lat,
                    'lng' => $e->lng,
                    'description' => $e->description,
                    'is_exception' => $e->is_exception,
                    'created_by' => optional($e->creator)->name,
                ]),
        ]);
    }

    public function storeTracking(Request $request, Shipment $shipment)
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(Shipment::STATUSES)],
            'event_time' => ['nullable', 'date'],
            'location_id' => ['nullable', 'exists:locations,id'],
            'location_name' => ['nullable', 'string', 'max:120'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_exception' => ['nullable', 'boolean'],
        ]);

        $event = $this->tracking->addEvent($shipment, $data, $request->user());

        return response()->json([
            'message' => 'Tracking event recorded.',
            'event' => $event,
            'shipment_status' => $shipment->fresh()->current_status,
        ], 201);
    }

    // -----------------------------------------------------------------
    // Exceptions
    // -----------------------------------------------------------------

    public function exceptions(Request $request, Shipment $shipment)
    {
        $this->authorizeView($request, $shipment);

        return response()->json([
            'data' => $shipment->exceptions()->with('creator')->orderByDesc('detected_at')->get(),
        ]);
    }

    public function storeException(Request $request, Shipment $shipment)
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(\App\Models\ShipmentException::TYPES)],
            'severity' => ['required', Rule::in(\App\Models\ShipmentException::SEVERITIES)],
            'description' => ['nullable', 'string', 'max:500'],
            'detected_at' => ['nullable', 'date'],
        ]);

        $exception = $this->exceptions->create($shipment, $data, $request->user());

        return response()->json(['message' => 'Exception logged.', 'exception' => $exception], 201);
    }

    // -----------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------

    private function authorizeView(Request $request, Shipment $shipment): void
    {
        $user = $request->user();
        if ($user->isCustomer() && $shipment->customer_id !== $user->id) {
            abort(403, 'You can only access your own shipments.');
        }
    }

    private function validateShipment(Request $request, ?Shipment $existing = null): array
    {
        return $request->validate([
            'customer_id' => [$existing ? 'sometimes' : 'required', 'exists:users,id'],
            'carrier_id' => ['nullable', 'exists:carriers,id'],
            'origin_location_id' => [$existing ? 'sometimes' : 'required', 'exists:locations,id'],
            'destination_location_id' => [$existing ? 'sometimes' : 'required', 'exists:locations,id', 'different:origin_location_id'],
            'cargo_type' => [$existing ? 'sometimes' : 'required', 'string', 'max:80'],
            'weight_kg' => ['nullable', 'numeric', 'min:0'],
            'volume_m3' => ['nullable', 'numeric', 'min:0'],
            'expected_departure' => [$existing ? 'sometimes' : 'required', 'date'],
            'expected_arrival' => [$existing ? 'sometimes' : 'required', 'date', 'after:expected_departure'],
            'estimated_arrival' => ['nullable', 'date'],
            'delay_threshold_hours' => ['nullable', 'integer', 'min:1', 'max:720'],
            'lane_region' => ['nullable', 'string', 'max:60'],
            'reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['nullable', 'array'],
            'items.*.description' => ['required_with:items', 'string', 'max:150'],
            'items.*.quantity' => ['nullable', 'integer', 'min:1'],
            'items.*.weight_kg' => ['nullable', 'numeric', 'min:0'],
            'items.*.hs_code' => ['nullable', 'string', 'max:40'],
        ]);
    }
}
