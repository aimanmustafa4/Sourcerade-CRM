<?php

namespace App\Http\Requests;

use App\Enums\LeadStage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTemplateRequest extends FormRequest
{
    private const ALLOWED_PLACEHOLDERS = ['lead_name', 'first_name', 'company', 'form_link'];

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
            'name' => ['required', 'string', 'max:255'],
            'stage' => ['required', Rule::enum(LeadStage::class)],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                foreach (['subject', 'body'] as $field) {
                    $text = (string) $this->input($field, '');
                    preg_match_all('/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/', $text, $matches);
                    foreach ($matches[1] ?? [] as $placeholder) {
                        if (! in_array($placeholder, self::ALLOWED_PLACEHOLDERS, true)) {
                            $validator->errors()->add(
                                $field,
                                "Unsupported placeholder '{{{$placeholder}}}'. Allowed: lead_name, first_name, company, form_link."
                            );
                        }
                    }
                }
            },
        ];
    }
}
