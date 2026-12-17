<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vehicle extends Model
{
    protected $fillable = [
        'client_id',
        'make',
        'model',
        'year',
        'plate_number',
        'vin',
        'avg_monthly_km',
    ];

    protected $casts = [
        'year' => 'integer',
    ];

    // Relationships
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function serviceLogs(): HasMany
    {
        return $this->hasMany(ServiceLog::class);
    }

    // Helper method - Oxirgi servis yozuvi. "Faqat savdo" (next_service_km = 0, masalan
    // dolivka) servis hisoblanmaydi: probeg va keyingi servis oxirgi haqiqiy servisdan olinadi.
    public function latestService()
    {
        return $this->hasOne(ServiceLog::class)->ofMany(['service_date' => 'max', 'id' => 'max'], fn ($q) => $q->where('next_service_km', '>', 0));
    }

    /** Davlat raqami har doim katta harflarda va probelsiz saqlanadi. */
    public function setPlateNumberAttribute(?string $value): void
    {
        $this->attributes['plate_number'] = $value === null ? null : mb_strtoupper(preg_replace('/\s+/u', '', $value));
    }
}
