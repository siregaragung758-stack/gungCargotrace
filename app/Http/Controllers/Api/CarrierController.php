<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Carrier;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CarrierController extends Controller
{
    public function index()
    {
        return response()->json([
            'data' => Carrier::withCount('shipments')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:32', 'unique:carriers,code'],
            'mode' => ['required', Rule::in(['sea', 'air', 'land'])],
            'contact_email' => ['nullable', 'email', 'max:150'],
            'tracking_url' => ['nullable', 'url', 'max:255'],
        ]);

        $carrier = Carrier::create($data);

        return response()->json(['message' => 'Carrier created.', 'carrier' => $carrier], 201);
    }

    public function update(Request $request, Carrier $carrier)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => ['sometimes', 'string', 'max:32', Rule::unique('carriers', 'code')->ignore($carrier->id)],
            'mode' => ['sometimes', Rule::in(['sea', 'air', 'land'])],
            'contact_email' => ['nullable', 'email', 'max:150'],
            'tracking_url' => ['nullable', 'url', 'max:255'],
        ]);

        $carrier->update($data);

        return response()->json(['message' => 'Carrier updated.', 'carrier' => $carrier->fresh()]);
    }

    public function destroy(Carrier $carrier)
    {
        $carrier->delete();

        return response()->json(['message' => 'Carrier deleted.']);
    }
}
