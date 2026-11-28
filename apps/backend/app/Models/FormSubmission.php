<?php

namespace App\Models;

use App\Enums\DepositStatus;
use Database\Factories\FormSubmissionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'lead_id',
    'campaign_id',
    'email',
    'role',
    'headcount',
    'location',
    'start_date',
    'shift',
    'pay_band',
    'must_haves',
    'whatsapp',
    'whatsapp_consent',
    'deposit_status',
    'deposit_amount',
    'cvs_required',
    'cvs_sourced',
    'cvs_delivered',
    'submitted_at',
])]
class FormSubmission extends Model
{
    /** @use HasFactory<FormSubmissionFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'headcount' => 'integer',
            'start_date' => 'date',
            'must_haves' => 'array',
            'whatsapp_consent' => 'boolean',
            'deposit_status' => DepositStatus::class,
            'deposit_amount' => 'decimal:2',
            'cvs_required' => 'integer',
            'cvs_sourced' => 'integer',
            'cvs_delivered' => 'integer',
            'submitted_at' => 'datetime',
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
}
