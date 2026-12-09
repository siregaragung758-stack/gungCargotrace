<?php

namespace App\Services;

use App\Models\Shipment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ShipmentService
{
    public function __construct(
        private AuditLogger $audit,
        private NotificationService $notifications,
    ) {
    }

    public function create(array $data, User $actor): Shipment
    {
        return DB::transaction(function () use ($data, $actor) {
            $shipment = new Shipment();
            $shipment->fill([
                'reference' => $data['reference'] ?? null,
                'customer_id' => $data['customer_id'],
                'carrier_id' => $data['carrier_id'] ?? null,
                'origin_location_id' => $data['origin_location_id'],
                'destination_location_id' => $data['destination_location_id'],
                'cargo_type' => $data['cargo_type'],
                'weight_kg' => $data['weight_kg'] ?? 0,
                'volume_m3' => $data['volume_m3'] ?? null,
                'expected_departure' => $data['expected_departure'],
                'expected_arrival' => $data['expected_arrival'],
                'estimated_arrival' => $data['estimated_arrival'] ?? $data['expected_arrival'],
                'current_status' => 'CREATED',
                'delay_threshold_hours' => $data['delay_threshold_hours']
                    ?? config('cargotrace.delay.default_threshold_hours', 24),
                'lane_region' => $data['lane_region'] ?? null,
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor->id,
            ]);
            $shipment->shipment_number = $this->generateNumber();
            $shipment->save();

            if (! empty($data['items'])) {
                foreach ($data['items'] as $item) {
                    $shipment->items()->create([
                        'description' => $item['description'],
                        'quantity' => $item['quantity'] ?? 1,
                        'weight_kg' => $item['weight_kg'] ?? 0,
                        'hs_code' => $item['hs_code'] ?? null,
                    ]);
                }
            }

            $origin = $shipment->origin;
            $shipment->trackingEvents()->create([
                'status' => 'CREATED',
                'event_time' => now(),
                'location_id' => $origin?->id,
                'location_name' => $origin?->name,
                'lat' => $origin?->lat,
                'lng' => $origin?->lng,
                'description' => 'Shipment registered in the system.',
                'created_by' => $actor->id,
            ]);

            $this->audit->log('shipment.created', 'shipment', $shipment->id, [
                'shipment_number' => $shipment->shipment_number,
            ], $actor);

            $this->notifications->notifyShipmentCustomer(
                $shipment,
                'Shipment ' . $shipment->shipment_number . ' created',
                'A new shipment was registered for you from ' . ($origin?->name ?? 'origin') . '.',
                'status'
            );

            return $shipment->fresh();
        });
    }

    public function update(Shipment $shipment, array $data, User $actor): Shipment
    {
        return DB::transaction(function () use ($shipment, $data, $actor) {
            $allowed = [
                'reference', 'customer_id', 'carrier_id', 'origin_location_id',
                'destination_location_id', 'cargo_type', 'weight_kg', 'volume_m3',
                'expected_departure', 'expected_arrival', 'estimated_arrival',
                'delay_threshold_hours', 'lane_region', 'notes',
            ];

            $changes = [];
            foreach ($allowed as $field) {
                if (array_key_exists($field, $data)) {
                    $changes[$field] = $data[$field];
                }
            }

            $shipment->fill($changes);
            $changedKeys = array_keys($shipment->getDirty());
            $shipment->save();

            if (array_key_exists('items', $data) && is_array($data['items'])) {
                $shipment->items()->delete();
                foreach ($data['items'] as $item) {
                    $shipment->items()->create([
                        'description' => $item['description'],
                        'quantity' => $item['quantity'] ?? 1,
                        'weight_kg' => $item['weight_kg'] ?? 0,
                        'hs_code' => $item['hs_code'] ?? null,
                    ]);
                }
                $changedKeys[] = 'items';
            }

            $this->audit->log('shipment.updated', 'shipment', $shipment->id, [
                'fields' => array_values(array_unique($changedKeys)),
            ], $actor);

            return $shipment->fresh();
        });
    }

    public function delete(Shipment $shipment, User $actor): void
    {
        DB::transaction(function () use ($shipment, $actor) {
            $this->audit->log('shipment.deleted', 'shipment', $shipment->id, [
                'shipment_number' => $shipment->shipment_number,
            ], $actor);

            $shipment->delete();
        });
    }

    private function generateNumber(): string
    {
        do {
            $number = 'CT-' . now()->format('ymd') . '-' . strtoupper(Str::random(4));
        } while (Shipment::where('shipment_number', $number)->exists());

        return $number;
    }
}
