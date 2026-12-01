<?php

namespace App\Http\Requests;

use App\Enums\ReplyClassification;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateReplyRequest extends FormRequest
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
            'classification' => ['required', Rule::enum(ReplyClassification::class)],
        ];
    }
}
