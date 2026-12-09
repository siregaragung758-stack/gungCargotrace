<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Shipment status lifecycle
    |--------------------------------------------------------------------------
    | Only forward, validated transitions are allowed. DELIVERED is terminal.
    */
    'status_transitions' => [
        'CREATED' => ['BOOKED'],
        'BOOKED' => ['PICKED_UP'],
        'PICKED_UP' => ['IN_TRANSIT'],
        'IN_TRANSIT' => ['DELIVERED'],
        'DELIVERED' => [],
    ],

    /*
    |--------------------------------------------------------------------------
    | ETA / delay rules (deterministic, testable)
    |--------------------------------------------------------------------------
    | A shipment is "delayed" when its estimated arrival is later than the
    | expected arrival. Severity is bucketed by the delay duration and can be
    | tuned here or overridden per shipment via delay_threshold_hours.
    */
    'delay' => [
        'medium_after_hours' => 6,   // 0-6h => LOW, 6-24h => MEDIUM
        'high_after_hours' => 24,    // > 24h => HIGH
        'default_threshold_hours' => 24,
    ],

    'exception_types' => [
        'CUSTOMS_HOLD' => 'Customs Hold',
        'WEATHER_DELAY' => 'Weather Delay',
        'PORT_CONGESTION' => 'Port Congestion',
        'DAMAGED' => 'Damaged Cargo',
        'MISROUTED' => 'Misrouted',
        'DOCUMENTATION_ISSUE' => 'Documentation Issue',
    ],

    'exception_severities' => ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],

    'exception_statuses' => ['OPEN', 'INVESTIGATING', 'RESOLVED'],

    'external' => [
        'weather_base' => env('WEATHER_API_BASE', 'https://api.open-meteo.com/v1'),
        'weather_timeout' => (int) env('WEATHER_TIMEOUT', 5),
    ],
];
