<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Shipment;
use App\Models\ShipmentException;
use App\Services\EtaService;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(private EtaService $eta)
    {
    }

    public function stats(Request $request)
    {
        $user = $request->user();
        $base = Shipment::query()->visibleTo($user);

        $total = (clone $base)->count();

        $byStatus = Shipment::selectRaw('current_status, count(*) as total')
            ->when($user->isCustomer(), fn ($q) => $q->where('customer_id', $user->id))
            ->groupBy('current_status')
            ->pluck('total', 'current_status');

        $statusCounts = collect(Shipment::STATUSES)
            ->mapWithKeys(fn ($s) => [$s => (int) ($byStatus[$s] ?? 0)]);

        $delayedCount = (clone $base)
            ->whereNotNull('estimated_arrival')
            ->whereColumn('estimated_arrival', '>', 'expected_arrival')
            ->count();

        $openExceptions = ShipmentException::query()
            ->whereIn('status', ['OPEN', 'INVESTIGATING'])
            ->when($user->isCustomer(), fn ($q) => $q->whereHas('shipment', fn ($s) => $s->where('customer_id', $user->id)))
            ->count();

        $delivered = $statusCounts['DELIVERED'];

        // On-time delivered rate.
        $onTimeDelivered = (clone $base)
            ->where('current_status', 'DELIVERED')
            ->where(function ($q) {
                $q->whereNull('estimated_arrival')
                    ->orWhereColumn('estimated_arrival', '<=', 'expected_arrival');
            })
            ->count();
        $onTimeRate = $delivered > 0 ? round($onTimeDelivered / $delivered * 100, 1) : null;

        // Delay severity distribution among currently-delayed shipments.
        $delayedShipments = (clone $base)
            ->whereNotNull('estimated_arrival')
            ->whereColumn('estimated_arrival', '>', 'expected_arrival')
            ->get(['id', 'expected_arrival', 'estimated_arrival', 'delay_threshold_hours']);

        $severityCounts = ['LOW' => 0, 'MEDIUM' => 0, 'HIGH' => 0];
        $totalDelayHours = 0.0;
        foreach ($delayedShipments as $s) {
            $hours = $s->delay_hours ?? 0;
            $sev = $this->eta->severityForHours($hours);
            if (isset($severityCounts[$sev])) {
                $severityCounts[$sev]++;
            }
            $totalDelayHours += $hours;
        }
        $avgDelayHours = count($delayedShipments) > 0 ? round($totalDelayHours / count($delayedShipments), 1) : 0;

        // Shipments by carrier.
        $byCarrier = Shipment::query()
            ->when($user->isCustomer(), fn ($q) => $q->where('customer_id', $user->id))
            ->join('carriers', 'carriers.id', '=', 'shipments.carrier_id')
            ->selectRaw('carriers.name as carrier, count(*) as total')
            ->groupBy('carriers.name')
            ->orderByDesc('total')
            ->get();

        // Lane summary (the unified "one world" view).
        $lanes = Shipment::query()
            ->when($user->isCustomer(), fn ($q) => $q->where('customer_id', $user->id))
            ->selectRaw("COALESCE(lane_region, 'Unassigned') as lane_region, count(*) as total")
            ->selectRaw('SUM(CASE WHEN estimated_arrival > expected_arrival THEN 1 ELSE 0 END) as delayed_count')
            ->groupBy('lane_region')
            ->orderByDesc('total')
            ->get();

        $shipmentsWithExceptions = ShipmentException::query()
            ->when($user->isCustomer(), fn ($q) => $q->whereHas('shipment', fn ($s) => $s->where('customer_id', $user->id)))
            ->distinct('shipment_id')
            ->count('shipment_id');
        $exceptionRate = $total > 0 ? round($shipmentsWithExceptions / $total * 100, 1) : 0;

        $recent = (clone $base)
            ->with(['customer', 'carrier', 'origin', 'destination', 'latestTracking'])
            ->withCount('openExceptions')
            ->orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'shipment_number' => $s->shipment_number,
                'current_status' => $s->current_status,
                'is_delayed' => $s->is_delayed,
                'delay_severity' => $s->delay_severity,
                'delay_hours' => $s->delay_hours,
                'customer' => optional($s->customer)->name,
                'carrier' => optional($s->carrier)->name,
                'route' => optional($s->origin)->code . ' → ' . optional($s->destination)->code,
                'open_exceptions' => $s->open_exceptions_count,
                'events' => $s->latestTracking ? 1 : 0,
            ]);

        $activeExceptions = ShipmentException::query()
            ->with(['shipment.origin', 'shipment.destination'])
            ->whereIn('status', ['OPEN', 'INVESTIGATING'])
            ->when($user->isCustomer(), fn ($q) => $q->whereHas('shipment', fn ($s) => $s->where('customer_id', $user->id)))
            ->orderByRaw("FIELD(severity, 'CRITICAL','HIGH','MEDIUM','LOW')")
            ->orderByDesc('detected_at')
            ->limit(5)
            ->get()
            ->map(fn ($e) => [
                'id' => $e->id,
                'type' => $e->type,
                'severity' => $e->severity,
                'status' => $e->status,
                'shipment_number' => optional($e->shipment)->shipment_number,
                'route' => $e->shipment ? optional($e->shipment->origin)->code . ' → ' . optional($e->shipment->destination)->code : null,
                'detected_at' => optional($e->detected_at)->toIso8601String(),
            ]);

        return response()->json([
            'kpis' => [
                'total_shipments' => $total,
                'in_transit' => $statusCounts['IN_TRANSIT'],
                'delivered' => $delivered,
                'delayed' => $delayedCount,
                'open_exceptions' => $openExceptions,
                'on_time_rate' => $onTimeRate,
                'exception_rate' => $exceptionRate,
                'avg_delay_hours' => $avgDelayHours,
            ],
            'by_status' => $statusCounts,
            'by_carrier' => $byCarrier,
            'delay_severity' => $severityCounts,
            'lanes' => $lanes,
            'recent_shipments' => $recent,
            'active_exceptions' => $activeExceptions,
        ]);
    }
}
