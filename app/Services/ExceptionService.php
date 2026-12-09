<?php

namespace App\Services;

use App\Models\Shipment;
use App\Models\ShipmentException;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ExceptionService
{
    public function __construct(
        private AuditLogger $audit,
        private NotificationService $notifications,
    ) {
    }

    public function create(Shipment $shipment, array $data, User $actor): ShipmentException
    {
        if (! in_array($data['type'], ShipmentException::TYPES, true)) {
            throw ValidationException::withMessages(['type' => 'Unknown exception type.']);
        }
        if (! in_array($data['severity'], ShipmentException::SEVERITIES, true)) {
            throw ValidationException::withMessages(['severity' => 'Unknown severity.']);
        }

        return DB::transaction(function () use ($shipment, $data, $actor) {
            $exception = $shipment->exceptions()->create([
                'type' => $data['type'],
                'severity' => $data['severity'],
                'status' => 'OPEN',
                'description' => $data['description'] ?? null,
                'detected_at' => isset($data['detected_at']) ? Carbon::parse($data['detected_at']) : now(),
                'created_by' => $actor->id,
            ]);

            // Record the exception on the timeline as well.
            $shipment->trackingEvents()->create([
                'event_time' => $exception->detected_at,
                'location_name' => $shipment->origin?->name,
                'lat' => $shipment->origin?->lat,
                'lng' => $shipment->origin?->lng,
                'description' => 'Exception logged: ' . str_replace('_', ' ', $exception->type) . '.',
                'is_exception' => true,
                'created_by' => $actor->id,
            ]);

            $this->audit->log('exception.created', 'shipment_exception', $exception->id, [
                'shipment_id' => $shipment->id,
                'type' => $exception->type,
                'severity' => $exception->severity,
            ], $actor);

            $this->notifications->notifyShipmentCustomer(
                $shipment,
                'Exception on ' . $shipment->shipment_number,
                sprintf('%s reported (%s severity). Our team is on it.', str_replace('_', ' ', $exception->type), strtolower($exception->severity)),
                'exception'
            );

            return $exception;
        });
    }

    public function update(ShipmentException $exception, array $data, User $actor): ShipmentException
    {
        return DB::transaction(function () use ($exception, $data, $actor) {
            if (isset($data['severity'])) {
                if (! in_array($data['severity'], ShipmentException::SEVERITIES, true)) {
                    throw ValidationException::withMessages(['severity' => 'Unknown severity.']);
                }
                $exception->severity = $data['severity'];
            }

            if (isset($data['description'])) {
                $exception->description = $data['description'];
            }

            if (isset($data['status'])) {
                if (! in_array($data['status'], ShipmentException::STATUSES, true)) {
                    throw ValidationException::withMessages(['status' => 'Unknown status.']);
                }
                $exception->status = $data['status'];
                $exception->resolved_at = $data['status'] === 'RESOLVED' ? now() : null;
            }

            $exception->save();

            $this->audit->log('exception.updated', 'shipment_exception', $exception->id, [
                'status' => $exception->status,
                'severity' => $exception->severity,
            ], $actor);

            if ($exception->status === 'RESOLVED') {
                $this->notifications->notifyShipmentCustomer(
                    $exception->shipment,
                    'Exception resolved on ' . $exception->shipment->shipment_number,
                    'The reported ' . str_replace('_', ' ', $exception->type) . ' has been resolved.',
                    'exception'
                );
            }

            return $exception->fresh();
        });
    }
}
