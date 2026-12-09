<?php

namespace App\Services;

use App\Models\Shipment;
use App\Models\TrackingEvent;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TrackingService
{
    public function __construct(
        private AuditLogger $audit,
        private NotificationService $notifications,
    ) {
    }

    /**
     * Append an immutable tracking event. Existing events are never overwritten.
     * If a status is supplied it must be a valid forward transition.
     */
    public function addEvent(Shipment $shipment, array $data, User $actor): TrackingEvent
    {
        $status = $data['status'] ?? null;
        $eventTime = isset($data['event_time']) ? Carbon::parse($data['event_time']) : now();

        if ($eventTime->isFuture()) {
            throw ValidationException::withMessages([
                'event_time' => 'Event time cannot be in the future.',
            ]);
        }

        $lastEventTime = $shipment->trackingEvents()->max('event_time');
        if ($lastEventTime && $eventTime->lt(Carbon::parse($lastEventTime))) {
            throw ValidationException::withMessages([
                'event_time' => 'Event time must be after the previous tracking event (' . Carbon::parse($lastEventTime)->toDateTimeString() . ').',
            ]);
        }

        if ($status && $status !== $shipment->current_status) {
            if (! $shipment->canTransitionTo($status)) {
                throw ValidationException::withMessages([
                    'status' => sprintf(
                        'Invalid status transition from %s to %s. Allowed: %s.',
                        $shipment->current_status,
                        $status,
                        implode(', ', $shipment->nextStatuses()) ?: 'none (terminal state)'
                    ),
                ]);
            }
        }

        $location = null;
        if (! empty($data['location_id'])) {
            $location = \App\Models\Location::find($data['location_id']);
        }

        $previousStatus = $shipment->current_status;

        return DB::transaction(function () use ($shipment, $data, $actor, $status, $eventTime, $location, $previousStatus) {
            $event = $shipment->trackingEvents()->create([
                'status' => $status,
                'event_time' => $eventTime,
                'location_id' => $location?->id,
                'location_name' => $data['location_name'] ?? $location?->name,
                'lat' => $data['lat'] ?? $location?->lat,
                'lng' => $data['lng'] ?? $location?->lng,
                'description' => $data['description'] ?? null,
                'is_exception' => (bool) ($data['is_exception'] ?? false),
                'created_by' => $actor->id,
            ]);

            if ($status && $status !== $previousStatus) {
                $shipment->current_status = $status;

                if ($status === 'IN_TRANSIT' && ! $shipment->actual_departure) {
                    $shipment->actual_departure = $eventTime;
                }
                if ($status === 'DELIVERED') {
                    $shipment->actual_arrival = $eventTime;
                }

                $shipment->save();

                $this->audit->log('shipment.status_changed', 'shipment', $shipment->id, [
                    'from' => $previousStatus,
                    'to' => $status,
                ], $actor);

                $this->notifications->notifyShipmentCustomer(
                    $shipment,
                    'Shipment ' . $shipment->shipment_number . ' is now ' . $status,
                    sprintf('Your shipment advanced from %s to %s at %s.', $previousStatus, $status, $eventTime->toDayDateTimeString()),
                    'status'
                );
            }

            $this->audit->log('tracking.added', 'shipment', $shipment->id, [
                'status' => $status,
                'event_time' => $eventTime->toIso8601String(),
                'description' => $data['description'] ?? null,
            ], $actor);

            return $event;
        });
    }
}
