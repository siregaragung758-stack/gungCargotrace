<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Carrier;
use App\Models\Location;
use App\Models\Shipment;
use App\Models\ShipmentException;
use App\Models\User;
use App\Services\WeatherService;
use Illuminate\Http\Request;

class LookupController extends Controller
{
    public function meta()
    {
        return response()->json([
            'statuses' => Shipment::STATUSES,
            'transitions' => config('cargotrace.status_transitions'),
            'exception_types' => config('cargotrace.exception_types'),
            'exception_severities' => ShipmentException::SEVERITIES,
            'exception_statuses' => ShipmentException::STATUSES,
            'delay_rules' => config('cargotrace.delay'),
            'roles' => ['admin', 'operator', 'customer'],
        ]);
    }

    public function lookups()
    {
        return response()->json([
            'carriers' => Carrier::orderBy('name')->get(['id', 'name', 'code', 'mode']),
            'locations' => Location::orderBy('country')->get(['id', 'name', 'code', 'city', 'country', 'type', 'lat', 'lng']),
            'customers' => User::where('role', User::ROLE_CUSTOMER)->orderBy('name')->get(['id', 'name', 'email', 'company']),
            'lanes' => Shipment::query()->whereNotNull('lane_region')->distinct()->orderBy('lane_region')->pluck('lane_region'),
        ]);
    }

    public function weather(Request $request, WeatherService $weather)
    {
        $data = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        return response()->json($weather->current((float) $data['lat'], (float) $data['lng']));
    }
}
