<?php

namespace App\Models;

use App\Enums\LeadStage;
use Database\Factories\LeadFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

#[Fillable([
    'campaign_id',
    'first_name',
    'last_name',
    'name',
    'company',
    'email',
    'phone',
    'website',
    'industry',
    'source',
    'owner_id',
    'stage',
    'value',
    'tags',
    'do_not_contact',
    'next_action',
    'next_action_due_at',
    'personal_form_token',
    'last_contacted_at',
])]
class Lead extends Model
{
    /** @use HasFactory<LeadFactory> */
    use HasFactory, SoftDeletes;

    protected static function booted(): void
    {
        static::creating(function (Lead $lead): void {
            if (empty($lead->personal_form_token)) {
                $lead->personal_form_token = Str::random(40);
            }
        });
    }

    protected function casts(): array
    {
        return [
            'stage' => LeadStage::class,
            'value' => 'decimal:2',
            'tags' => 'array',
            'do_not_contact' => 'boolean',
            'next_action_due_at' => 'datetime',
            'last_contacted_at' => 'datetime',
        ];
    }

    protected function email(): Attribute
    {
        return Attribute::make(
            set: fn (string $value): string => strtolower($value),
        );
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    public function replies(): HasMany
    {
        return $this->hasMany(Reply::class);
    }

    public function formSubmissions(): HasMany
    {
        return $this->hasMany(FormSubmission::class);
    }
}
