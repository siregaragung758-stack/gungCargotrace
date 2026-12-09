<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Shipment;
use Illuminate\Http\Request;

class MapController extends Controller
{
    /**
     * Unified "one world" map: every visible shipment as a lane plus its
     * current tracking point. No grouping — all regions on a single map.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Shipment::query()
            ->visibleTo($user)
            ->with(['carrier', 'origin', 'destination', 'latestTracking']);

        if ($request->query('lane_region')) {
            $query->where('lane_region', $request->query('lane_region'));
        }
        if ($request->query('status')) {
            $query->where('current_status', $request->query('status'));
        }
        if ($request->query('delayed') === '1') {
            $query->whereNotNull('estimated_arrival')
                ->whereColumn('estimated_arrival', '>', 'expected_arrival');
        }

        $shipments = $query->get()->map(function (Shipment $s) {
            $current = $s->latestTracking;
            $point = $current && $current->lat && $current->lng
                ? ['lat' => $current->lat, 'lng' => $current->lng, 'name' => $current->location_name, 'time' => optional($current->event_time)->toIso8601String()]
                : ($s->origin ? ['lat' => $s->origin->lat, 'lng' => $s->origin->lng, 'name' => $s->origin->name, 'time' => null] : null);

            return [
                'id' => $s->id,
                'shipment_number' => $s->shipment_number,
                'current_status' => $s->current_status,
                'is_delayed' => $s->is_delayed,
                'delay_severity' => $s->delay_severity,
                'delay_hours' => $s->delay_hours,
                'lane_region' => $s->lane_region,
                'carrier' => optional($s->carrier)->name,
                'carrier_mode' => optional($s->carrier)->mode,
                'origin' => $s->origin ? ['lat' => $s->origin->lat, 'lng' => $s->origin->lng, 'name' => $s->origin->name, 'code' => $s->origin->code] : null,
                'destination' => $s->destination ? ['lat' => $s->destination->lat, 'lng' => $s->destination->lng, 'name' => $s->destination->name, 'code' => $s->destination->code] : null,
                'current' => $point,
            ];
        });

        return response()->json([
            'data' => $shipments,
            'lanes' => $shipments->pluck('lane_region')->filter()->unique()->values(),
        ]);
    }
}
