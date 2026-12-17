<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Mijoz cashback balansining bitta kirimi (earn, +) yoki chiqimi (spend, −). */
class ClientCashbackTransaction extends Model
{
    public const EARN = 'earn';
    public const SPEND = 'spend';

    protected $fillable = [
        'workshop_id',
        'client_id',
        'service_log_id',
        'payment_id',
        'type',
        'amount',
        'notes',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function serviceLog(): BelongsTo
    {
        return $this->belongsTo(ServiceLog::class);
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
