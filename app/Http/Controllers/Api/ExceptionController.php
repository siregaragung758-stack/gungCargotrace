<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ShipmentException;
use App\Services\ExceptionService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ExceptionController extends Controller
{
    public function __construct(private ExceptionService $service)
    {
    }

    public function index(Request $request)
    {
        $user = $request->user();

        $query = ShipmentException::query()
            ->with(['shipment.origin', 'shipment.destination', 'creator'])
            ->when($user->isCustomer(), function ($q) use ($user) {
                $q->whereHas('shipment', fn ($s) => $s->where('customer_id', $user->id));
            });

        if ($status = $request->query('status')) {
            $statuses = array_intersect(explode(',', $status), ShipmentException::STATUSES);
            if ($statuses) {
                $query->whereIn('status', $statuses);
            }
        }
        if ($severity = $request->query('severity')) {
            $query->where('severity', $severity);
        }
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }
        if ($shipmentId = $request->query('shipment_id')) {
            $query->where('shipment_id', $shipmentId);
        }

        $query->orderByDesc('detected_at');

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        return $query->paginate($perPage)->through(fn ($e) => $this->payload($e));
    }

    public function update(Request $request, ShipmentException $exception)
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(ShipmentException::STATUSES)],
            'severity' => ['nullable', Rule::in(ShipmentException::SEVERITIES)],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $exception = $this->service->update($exception, $data, $request->user());

        return response()->json([
            'message' => 'Exception updated.',
            'exception' => $this->payload($exception->load(['shipment', 'creator'])),
        ]);
    }

    private function payload(ShipmentException $e): array
    {
        return [
            'id' => $e->id,
            'shipment_id' => $e->shipment_id,
            'shipment_number' => optional($e->shipment)->shipment_number,
            'route' => $e->shipment
                ? optional($e->shipment->origin)->code . ' → ' . optional($e->shipment->destination)->code
                : null,
            'type' => $e->type,
            'severity' => $e->severity,
            'status' => $e->status,
            'description' => $e->description,
            'detected_at' => optional($e->detected_at)->toIso8601String(),
            'resolved_at' => optional($e->resolved_at)->toIso8601String(),
            'resolution_hours' => $e->resolved_at && $e->detected_at
                ? round($e->detected_at->diffInMinutes($e->resolved_at) / 60, 1)
                : null,
            'created_by' => optional($e->creator)->name,
        ];
    }
}
