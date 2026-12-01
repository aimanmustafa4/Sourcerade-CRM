<?php

namespace App\Http\Requests;

use App\Enums\ReplyChannel;
use App\Enums\ReplyClassification;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReplyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'lead_id' => ['required', 'integer', 'exists:leads,id'],
            'channel' => ['sometimes', Rule::enum(ReplyChannel::class)],
            'subject' => ['nullable', 'string', 'max:255'],
            'body' => ['nullable', 'string', 'max:10000'],
            'classification' => ['required', Rule::enum(ReplyClassification::class)],
            'received_at' => ['sometimes', 'date'],
        ];
    }
}
