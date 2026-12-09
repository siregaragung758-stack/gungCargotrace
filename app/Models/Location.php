<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Location extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'code', 'country', 'city', 'type', 'lat', 'lng',
    ];

    protected $casts = [
        'lat' => 'float',
        'lng' => 'float',
    ];

    public function originShipments()
    {
        return $this->hasMany(Shipment::class, 'origin_location_id');
    }

    public function destinationShipments()
    {
        return $this->hasMany(Shipment::class, 'destination_location_id');
    }
}
