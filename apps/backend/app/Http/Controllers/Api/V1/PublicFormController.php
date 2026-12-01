<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ActivityType;
use App\Enums\DepositStatus;
use App\Enums\LeadStage;
use App\Http\Controllers\Controller;
use App\Http\Requests\SubmitPublicFormRequest;
use App\Http\Resources\FormSubmissionResource;
use App\Models\Activity;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PublicFormController extends Controller
{
    public function show(string $token): JsonResponse
    {
        $lead = Lead::query()
            ->where('personal_form_token', $token)
            ->firstOrFail();

        $wiseLink = Setting::query()->find('wise_link')?->value;

        return response()->json([
            'lead' => [
                'name' => $lead->name,
                'company' => $lead->company,
                'email' => $lead->email,
            ],
            'wise_link' => $wiseLink,
        ]);
    }

    public function submit(SubmitPublicFormRequest $request, string $token): JsonResponse
    {
        $lead = Lead::query()
            ->where('personal_form_token', $token)
            ->firstOrFail();

        $submission = DB::transaction(function () use ($request, $lead): FormSubmission {
            $submission = FormSubmission::query()->create([
                'lead_id' => $lead->id,
                'campaign_id' => $lead->campaign_id,
                'email' => strtolower($request->string('email')->toString()),
                'role' => $request->string('role')->toString(),
                'headcount' => $request->integer('headcount'),
                'location' => $request->string('location')->toString(),
                'start_date' => $request->input('start_date'),
                'shift' => $request->input('shift'),
                'pay_band' => $request->input('pay_band'),
                'must_haves' => $request->input('must_haves', []),
                'whatsapp' => $request->input('whatsapp'),
                'whatsapp_consent' => $request->boolean('whatsapp_consent', false),
                'deposit_status' => DepositStatus::NotRequested->value,
                'deposit_amount' => null,
                'cvs_required' => 10,
                'cvs_sourced' => 0,
                'cvs_delivered' => 0,
                'submitted_at' => now(),
            ]);

            $oldStage = $lead->stage;
            $nextAction = $lead->next_action ?: 'Confirm role fillability and request deposit';
            $nextDueAt = $lead->next_action_due_at ?: now()->addDay();

            $lead->update([
                'stage' => LeadStage::FormFilled->value,
                'next_action' => $nextAction,
                'next_action_due_at' => $nextDueAt,
            ]);

            Activity::query()->create([
                'lead_id' => $lead->id,
                'user_id' => null,
                'type' => ActivityType::System,
                'body' => "Public form submitted for {$submission->role} ({$submission->location}). Lead moved from {$oldStage->label()} to Form filled.",
                'next_action' => $nextAction,
                'next_action_due_at' => $nextDueAt,
                'is_overdue_snapshot' => false,
                'meta' => [
                    'event' => 'form_submitted',
                    'submission_id' => $submission->id,
                ],
            ]);

            return $submission;
        });

        return (new FormSubmissionResource($submission))
            ->response()
            ->setStatusCode(201);
    }
}
