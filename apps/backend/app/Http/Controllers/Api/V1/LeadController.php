<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ActivityType;
use App\Enums\LeadStage;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreLeadRequest;
use App\Http\Requests\UpdateLeadRequest;
use App\Http\Resources\LeadResource;
use App\Models\Activity;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class LeadController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Lead::query()->with(['campaign:id,name', 'owner:id,name,email']);

        if ($request->query('trashed') === 'only') {
            $query->onlyTrashed();
        } elseif ($request->query('trashed') === 'with') {
            $query->withTrashed();
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('name', $op, "%{$search}%")
                    ->orWhere('company', $op, "%{$search}%")
                    ->orWhere('email', $op, "%{$search}%");
            });
        }

        if ($stage = $request->query('stage')) {
            $query->where('stage', $stage);
        }

        if ($campaignId = $request->query('campaign_id')) {
            $query->where('campaign_id', (int) $campaignId);
        }

        if ($ownerId = $request->query('owner_id')) {
            $query->where('owner_id', (int) $ownerId);
        }

        if ($request->boolean('overdue')) {
            $query->whereNotIn('stage', [LeadStage::Won->value, LeadStage::Lost->value, LeadStage::Nurture->value])
                ->whereNotNull('next_action_due_at')
                ->where('next_action_due_at', '<', now());
        }

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        return LeadResource::collection($query->latest()->paginate($perPage));
    }

    public function store(StoreLeadRequest $request): JsonResponse
    {
        $lead = DB::transaction(function () use ($request): Lead {
            $data = $request->validated();
            $data['stage'] = $data['stage'] ?? LeadStage::New->value;
            $data['tags'] = $data['tags'] ?? [];
            $data['do_not_contact'] = (bool) ($data['do_not_contact'] ?? false);

            $lead = Lead::query()->create($data);

            Activity::query()->create([
                'lead_id' => $lead->id,
                'user_id' => $request->user()->id,
                'type' => ActivityType::Note,
                'body' => 'Lead created in CRM.',
                'next_action' => $lead->next_action,
                'next_action_due_at' => $lead->next_action_due_at,
                'is_overdue_snapshot' => false,
            ]);

            return $lead;
        });

        $lead->load(['campaign:id,name', 'owner:id,name,email']);

        return (new LeadResource($lead))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Lead $lead): LeadResource
    {
        $lead->load([
            'campaign:id,name',
            'owner:id,name,email',
            'activities' => fn ($q) => $q->with('user:id,name')->latest(),
            'replies' => fn ($q) => $q->with('acknowledgedBy:id,name')->orderByDesc('received_at'),
            'formSubmissions' => fn ($q) => $q->orderByDesc('submitted_at'),
        ]);

        return new LeadResource($lead);
    }

    public function update(UpdateLeadRequest $request, Lead $lead): LeadResource
    {
        DB::transaction(function () use ($request, $lead): void {
            $oldStage = $lead->stage;
            $validated = $request->validated();
            $closeReason = $validated['close_reason'] ?? null;
            unset($validated['close_reason']);

            $lead->update($validated);
            $newStage = $lead->stage;

            if ($oldStage !== $newStage) {
                $body = "Stage moved from {$oldStage->label()} to {$newStage->label()}.";
                if ($closeReason) {
                    $body .= " Reason: {$closeReason}";
                }

                Activity::query()->create([
                    'lead_id' => $lead->id,
                    'user_id' => $request->user()->id,
                    'type' => ActivityType::StageChange,
                    'body' => $body,
                    'next_action' => $lead->next_action,
                    'next_action_due_at' => $lead->next_action_due_at,
                    'is_overdue_snapshot' => $lead->next_action_due_at?->isPast() ?? false,
                    'meta' => [
                        'from' => $oldStage->value,
                        'to' => $newStage->value,
                    ],
                ]);
            }
        });

        $lead->load(['campaign:id,name', 'owner:id,name,email']);

        return new LeadResource($lead);
    }

    public function destroy(Lead $lead): JsonResponse
    {
        $lead->delete();

        return response()->json(['message' => 'Lead archived.']);
    }

    public function restore(int $id): LeadResource
    {
        $lead = Lead::onlyTrashed()->findOrFail($id);
        $lead->restore();
        $lead->load(['campaign:id,name', 'owner:id,name,email']);

        return new LeadResource($lead);
    }
}
