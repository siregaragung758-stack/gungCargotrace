<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shipment extends Model
{
    use HasFactory;

    public const STATUSES = ['CREATED', 'BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];

    protected $fillable = [
        'shipment_number', 'reference', 'customer_id', 'carrier_id',
        'origin_location_id', 'destination_location_id', 'cargo_type',
        'weight_kg', 'volume_m3', 'expected_departure', 'expected_arrival',
        'estimated_arrival', 'actual_departure', 'actual_arrival',
        'current_status', 'delay_threshold_hours', 'lane_region', 'notes', 'created_by',
    ];

    protected $casts = [
        'weight_kg' => 'float',
        'volume_m3' => 'float',
        'expected_departure' => 'datetime',
        'expected_arrival' => 'datetime',
        'estimated_arrival' => 'datetime',
        'actual_departure' => 'datetime',
        'actual_arrival' => 'datetime',
        'delay_threshold_hours' => 'integer',
    ];

    protected $appends = [
        'delay_hours',
        'is_delayed',
        'delay_severity',
        'threshold_breached',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function carrier()
    {
        return $this->belongsTo(Carrier::class);
    }

    public function origin()
    {
        return $this->belongsTo(Location::class, 'origin_location_id');
    }

    public function destination()
    {
        return $this->belongsTo(Location::class, 'destination_location_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items()
    {
        return $this->hasMany(ShipmentItem::class);
    }

    public function trackingEvents()
    {
        return $this->hasMany(TrackingEvent::class)->orderBy('event_time');
    }

    public function latestTracking()
    {
        return $this->hasOne(TrackingEvent::class)->ofMany([
            'event_time' => 'max',
            'id' => 'max',
        ]);
    }

    public function exceptions()
    {
        return $this->hasMany(ShipmentException::class);
    }

    public function openExceptions()
    {
        return $this->exceptions()->whereIn('status', ['OPEN', 'INVESTIGATING']);
    }

    // ---------------------------------------------------------------------
    // Computed ETA/delay attributes (deterministic rules)
    // ---------------------------------------------------------------------

    public function getDelayHoursAttribute(): ?float
    {
        if (! $this->estimated_arrival || ! $this->expected_arrival) {
            return null;
        }

        $minutes = $this->expected_arrival->diffInMinutes($this->estimated_arrival, false);

        return round($minutes / 60, 1);
    }

    public function getIsDelayedAttribute(): bool
    {
        return ($this->delay_hours ?? 0) > 0;
    }

    public function getDelaySeverityAttribute(): string
    {
        $hours = $this->delay_hours;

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

    public function getThresholdBreachedAttribute(): bool
    {
        return ($this->delay_hours ?? 0) > $this->delay_threshold_hours;
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function nextStatuses(): array
    {
        return config('cargotrace.status_transitions.' . $this->current_status, []);
    }

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, $this->nextStatuses(), true);
    }

    public function scopeVisibleTo($query, User $user)
    {
        if ($user->isCustomer()) {
            return $query->where('customer_id', $user->id);
        }

        return $query;
    }
}
