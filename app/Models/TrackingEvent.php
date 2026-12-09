<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TrackingEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'shipment_id', 'status', 'event_time', 'location_id', 'location_name',
        'lat', 'lng', 'description', 'is_exception', 'created_by',
    ];

    protected $casts = [
        'event_time' => 'datetime',
        'lat' => 'float',
        'lng' => 'float',
        'is_exception' => 'boolean',
    ];

    public function shipment()
    {
        return $this->belongsTo(Shipment::class);
    }

    public function location()
    {
        return $this->belongsTo(Location::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
