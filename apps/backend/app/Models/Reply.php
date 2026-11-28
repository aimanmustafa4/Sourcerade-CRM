<?php

namespace App\Models;

use App\Enums\ReplyChannel;
use App\Enums\ReplyClassification;
use Database\Factories\ReplyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'lead_id',
    'campaign_id',
    'channel',
    'subject',
    'body',
    'classification',
    'received_at',
    'acknowledged_by',
    'acknowledged_at',
    'first_action_at',
    'chase_sent_at',
    'escalated_at',
])]
class Reply extends Model
{
    /** @use HasFactory<ReplyFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'channel' => ReplyChannel::class,
            'classification' => ReplyClassification::class,
            'received_at' => 'datetime',
            'acknowledged_at' => 'datetime',
            'first_action_at' => 'datetime',
            'chase_sent_at' => 'datetime',
            'escalated_at' => 'datetime',
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function acknowledgedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acknowledged_by');
    }
}
