<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ShipmentResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'shipment_number' => $this->shipment_number,
            'reference' => $this->reference,
            'cargo_type' => $this->cargo_type,
            'weight_kg' => $this->weight_kg,
            'volume_m3' => $this->volume_m3,
            'expected_departure' => optional($this->expected_departure)->toIso8601String(),
            'expected_arrival' => optional($this->expected_arrival)->toIso8601String(),
            'estimated_arrival' => optional($this->estimated_arrival)->toIso8601String(),
            'actual_departure' => optional($this->actual_departure)->toIso8601String(),
            'actual_arrival' => optional($this->actual_arrival)->toIso8601String(),
            'current_status' => $this->current_status,
            'next_statuses' => $this->nextStatuses(),
            'delay_threshold_hours' => $this->delay_threshold_hours,
            'lane_region' => $this->lane_region,
            'notes' => $this->notes,
            'delay_hours' => $this->delay_hours,
            'is_delayed' => $this->is_delayed,
            'delay_severity' => $this->delay_severity,
            'threshold_breached' => $this->threshold_breached,
            'open_exceptions_count' => $this->whenCounted('open_exceptions'),
            'customer' => $this->whenLoaded('customer', fn () => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'email' => $this->customer->email,
                'company' => $this->customer->company,
            ]),
            'carrier' => $this->whenLoaded('carrier', fn () => $this->carrier ? [
                'id' => $this->carrier->id,
                'name' => $this->carrier->name,
                'code' => $this->carrier->code,
                'mode' => $this->carrier->mode,
            ] : null),
            'origin' => $this->whenLoaded('origin', fn () => $this->locationPayload($this->origin)),
            'destination' => $this->whenLoaded('destination', fn () => $this->locationPayload($this->destination)),
            'latest_tracking' => $this->whenLoaded('latestTracking', fn () => $this->latestTracking ? [
                'status' => $this->latestTracking->status,
                'event_time' => optional($this->latestTracking->event_time)->toIso8601String(),
                'location_name' => $this->latestTracking->location_name,
                'lat' => $this->latestTracking->lat,
                'lng' => $this->latestTracking->lng,
                'description' => $this->latestTracking->description,
            ] : null),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($i) => [
                'id' => $i->id,
                'description' => $i->description,
                'quantity' => $i->quantity,
                'weight_kg' => $i->weight_kg,
                'hs_code' => $i->hs_code,
            ])),
            'exceptions' => $this->whenLoaded('exceptions', fn () => $this->exceptions->map(fn ($e) => [
                'id' => $e->id,
                'type' => $e->type,
                'severity' => $e->severity,
                'status' => $e->status,
                'description' => $e->description,
                'detected_at' => optional($e->detected_at)->toIso8601String(),
                'resolved_at' => optional($e->resolved_at)->toIso8601String(),
            ])),
            'created_at' => optional($this->created_at)->toIso8601String(),
            'updated_at' => optional($this->updated_at)->toIso8601String(),
        ];
    }

    private function locationPayload($location): ?array
    {
        if (! $location) {
            return null;
        }

        return [
            'id' => $location->id,
            'name' => $location->name,
            'code' => $location->code,
            'city' => $location->city,
            'country' => $location->country,
            'lat' => $location->lat,
            'lng' => $location->lng,
        ];
    }
}
