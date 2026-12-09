<?php

namespace App\Services;

use App\Models\Shipment;

/**
 * Deterministic ETA / delay evaluation.
 *
 * Rule: a shipment is delayed when estimated arrival is later than the
 * expected arrival. Delay severity buckets are configurable through
 * config/cargotrace.php and the per-shipment delay threshold is also honoured.
 */
class EtaService
{
    public function evaluate(Shipment $shipment): array
    {
        $hours = $shipment->delay_hours;
        $threshold = $shipment->delay_threshold_hours;

        return [
            'delay_hours' => $hours,
            'is_delayed' => $shipment->is_delayed,
            'severity' => $shipment->delay_severity,
            'threshold_hours' => $threshold,
            'threshold_breached' => $shipment->threshold_breached,
            'expected_arrival' => optional($shipment->expected_arrival)->toIso8601String(),
            'estimated_arrival' => optional($shipment->estimated_arrival)->toIso8601String(),
        ];
    }

    public function severityForHours(?float $hours): string
    {
        if ($hours === null || $hours <= 0) {
            return 'ON_TIME';
        }

        $mediumAfter = (float) config('cargotrace.delay.medium_after_hours', 6);
        $highAfter = (float) config('cargotrace.delay.high_after_hours', 24);

        if ($hours > $highAfter) {
            return 'HIGH';
        }

        return $hours > $mediumAfter ? 'MEDIUM' : 'LOW';
    }

    public function isDelayed(?float $hours): bool
    {
        return ($hours ?? 0) > 0;
    }
}
