<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreActivityRequest;
use App\Http\Resources\ActivityResource;
use App\Models\Activity;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ActivityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Activity::query()->with(['lead:id,name,company', 'user:id,name']);

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('body', $op, "%{$search}%")
                    ->orWhereHas('lead', fn ($lq) => $lq->where('name', $op, "%{$search}%")->orWhere('company', $op, "%{$search}%"));
            });
        }

        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        if ($leadId = $request->query('lead_id')) {
            $query->where('lead_id', (int) $leadId);
        }

        if ($dateFrom = $request->query('date_from')) {
            $query->whereDate('created_at', '>=', $dateFrom);
        }

        if ($dateTo = $request->query('date_to')) {
            $query->whereDate('created_at', '<=', $dateTo);
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);

        return ActivityResource::collection($query->latest()->paginate($perPage));
    }

    public function forLead(Lead $lead): AnonymousResourceCollection
    {
        $activities = $lead->activities()
            ->with('user:id,name')
            ->latest()
            ->paginate(25);

        return ActivityResource::collection($activities);
    }

    public function store(StoreActivityRequest $request, ?Lead $lead = null): JsonResponse
    {
        $targetLead = $lead ?? Lead::query()->findOrFail($request->integer('lead_id'));

        $activity = Activity::query()->create([
            'lead_id' => $targetLead->id,
            'user_id' => $request->user()->id,
            'type' => $request->input('type'),
            'body' => $request->string('body')->toString(),
            'next_action' => $targetLead->next_action,
            'next_action_due_at' => $targetLead->next_action_due_at,
            'is_overdue_snapshot' => $targetLead->next_action_due_at?->isPast() ?? false,
            'meta' => $request->input('meta'),
        ]);

        $activity->load(['lead:id,name,company', 'user:id,name']);

        return (new ActivityResource($activity))
            ->response()
            ->setStatusCode(201);
    }
}
