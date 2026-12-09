<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * External integration: current weather at a coordinate via Open-Meteo.
 *
 * Demonstrates timeout handling, graceful degradation and caching. This is a
 * supporting signal for operators; it is deliberately NOT used to "predict"
 * shipment delays (deterministic rules in EtaService own that decision).
 */
class WeatherService
{
    public function current(float $lat, float $lng): array
    {
        $key = 'weather:' . round($lat, 2) . ':' . round($lng, 2);

        return Cache::remember($key, now()->addMinutes(10), function () use ($lat, $lng) {
            $base = rtrim(config('cargotrace.external.weather_base'), '/');
            $timeout = config('cargotrace.external.weather_timeout', 5);

            try {
                $response = Http::timeout($timeout)
                    ->retry(2, 200)
                    ->acceptJson()
                    ->get($base . '/forecast', [
                        'latitude' => $lat,
                        'longitude' => $lng,
                        'current' => 'temperature_2m,wind_speed_10m,weather_code',
                        'timezone' => 'UTC',
                    ]);

                if (! $response->successful()) {
                    return $this->unavailable('Upstream responded with HTTP ' . $response->status());
                }

                $current = $response->json('current');

                if (! is_array($current) || ! array_key_exists('temperature_2m', $current)) {
                    return $this->unavailable('Unexpected payload from weather provider.');
                }

                return [
                    'available' => true,
                    'temperature_c' => $current['temperature_2m'] ?? null,
                    'wind_kph' => $current['wind_speed_10m'] ?? null,
                    'condition' => $this->describe($current['weather_code'] ?? null),
                    'observed_at' => $current['time'] ?? null,
                    'provider' => 'Open-Meteo',
                ];
            } catch (Throwable $e) {
                return $this->unavailable('Weather service unavailable.');
            }
        });
    }

    private function unavailable(string $reason): array
    {
        return [
            'available' => false,
            'error' => $reason,
        ];
    }

    private function describe(?int $code): string
    {
        if ($code === null) {
            return 'Unknown';
        }

        return match (true) {
            $code === 0 => 'Clear sky',
            in_array($code, [1, 2, 3], true) => 'Partly cloudy',
            in_array($code, [45, 48], true) => 'Fog',
            in_array($code, [51, 53, 55, 56, 57], true) => 'Drizzle',
            in_array($code, [61, 63, 65, 66, 67, 80, 81, 82], true) => 'Rain',
            in_array($code, [71, 73, 75, 77, 85, 86], true) => 'Snow',
            in_array($code, [95, 96, 99], true) => 'Thunderstorm',
            default => 'Cloudy',
        };
    }
}
