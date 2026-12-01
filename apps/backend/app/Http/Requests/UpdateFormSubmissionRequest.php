<?php

namespace App\Http\Requests;

use App\Enums\DepositStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateFormSubmissionRequest extends FormRequest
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
            'deposit_status' => ['sometimes', Rule::enum(DepositStatus::class)],
            'deposit_amount' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'cvs_required' => ['sometimes', 'integer', 'min:0'],
            'cvs_sourced' => ['sometimes', 'integer', 'min:0'],
            'cvs_delivered' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $submission = $this->route('form_submission');
                $status = (string) ($this->input('deposit_status') ?? $submission->deposit_status->value);
                $amount = $this->has('deposit_amount')
                    ? $this->input('deposit_amount')
                    : $submission->deposit_amount;

                if ($status !== DepositStatus::NotRequested->value && ($amount === null || $amount === '')) {
                    $validator->errors()->add('deposit_amount', 'Deposit amount is required when deposit status is requested or paid.');
                }
            },
        ];
    }
}
