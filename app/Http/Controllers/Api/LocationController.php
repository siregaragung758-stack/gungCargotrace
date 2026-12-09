<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocationController extends Controller
{
    public function index()
    {
        return response()->json([
            'data' => Location::orderBy('country')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:32', 'unique:locations,code'],
            'country' => ['required', 'string', 'max:80'],
            'city' => ['nullable', 'string', 'max:80'],
            'type' => ['required', Rule::in(['port', 'airport', 'warehouse', 'hub', 'city'])],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $location = Location::create($data);

        return response()->json(['message' => 'Location created.', 'location' => $location], 201);
    }

    public function update(Request $request, Location $location)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => ['sometimes', 'string', 'max:32', Rule::unique('locations', 'code')->ignore($location->id)],
            'country' => ['sometimes', 'string', 'max:80'],
            'city' => ['nullable', 'string', 'max:80'],
            'type' => ['sometimes', Rule::in(['port', 'airport', 'warehouse', 'hub', 'city'])],
            'lat' => ['sometimes', 'numeric', 'between:-90,90'],
            'lng' => ['sometimes', 'numeric', 'between:-180,180'],
        ]);

        $location->update($data);

        return response()->json(['message' => 'Location updated.', 'location' => $location->fresh()]);
    }

    public function destroy(Location $location)
    {
        $location->delete();

        return response()->json(['message' => 'Location deleted.']);
    }
}
