<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ActivityType;
use App\Enums\ReplyChannel;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReplyRequest;
use App\Http\Requests\UpdateReplyRequest;
use App\Http\Resources\ReplyResource;
use App\Models\Activity;
use App\Models\Lead;
use App\Models\Reply;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ReplyController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Reply::query()->with(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('subject', $op, "%{$search}%")
                    ->orWhereHas('lead', fn ($lq) => $lq->where('name', $op, "%{$search}%")->orWhere('company', $op, "%{$search}%"));
            });
        }

        if ($channel = $request->query('channel')) {
            $query->where('channel', $channel);
        }

        if ($classification = $request->query('classification')) {
            $query->where('classification', $classification);
        }

        if ($ack = $request->query('acknowledged')) {
            if ($ack === 'unacknowledged') {
                $query->whereNull('acknowledged_at');
            } elseif ($ack === 'acknowledged') {
                $query->whereNotNull('acknowledged_at');
            }
        }

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        $replies = $query
            ->orderByRaw('acknowledged_at IS NOT NULL ASC')
            ->orderByDesc('received_at')
            ->paginate($perPage);

        return ReplyResource::collection($replies);
    }

    public function store(StoreReplyRequest $request): JsonResponse
    {
        $reply = DB::transaction(function () use ($request): Reply {
            $lead = Lead::query()->findOrFail($request->integer('lead_id'));

            $reply = Reply::query()->create([
                'lead_id' => $lead->id,
                'campaign_id' => $lead->campaign_id,
                'channel' => $request->input('channel', ReplyChannel::Email->value),
                'subject' => $request->input('subject'),
                'body' => $request->input('body'),
                'classification' => $request->input('classification'),
                'received_at' => $request->input('received_at', now()),
            ]);

            Activity::query()->create([
                'lead_id' => $lead->id,
                'user_id' => $request->user()->id,
                'type' => ActivityType::System,
                'body' => "Reply logged ({$reply->classification->value}).",
                'next_action' => $lead->next_action,
                'next_action_due_at' => $lead->next_action_due_at,
                'is_overdue_snapshot' => $lead->next_action_due_at?->isPast() ?? false,
                'meta' => [
                    'event' => 'reply_logged',
                    'reply_id' => $reply->id,
                ],
            ]);

            return $reply;
        });

        $reply->load(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        return (new ReplyResource($reply))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Reply $reply): ReplyResource
    {
        $reply->load(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        return new ReplyResource($reply);
    }

    public function update(UpdateReplyRequest $request, Reply $reply): ReplyResource
    {
        $reply->update($request->validated());
        $reply->load(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        return new ReplyResource($reply);
    }

    public function acknowledge(Request $request, Reply $reply): ReplyResource
    {
        if ($reply->acknowledged_at === null) {
            $reply->update([
                'acknowledged_by' => $request->user()->id,
                'acknowledged_at' => now(),
            ]);
        }

        $reply->load(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        return new ReplyResource($reply);
    }

    public function action(Request $request, Reply $reply): ReplyResource
    {
        $updates = [];
        if ($reply->acknowledged_at === null) {
            $updates['acknowledged_by'] = $request->user()->id;
            $updates['acknowledged_at'] = now();
        }
        if ($reply->first_action_at === null) {
            $updates['first_action_at'] = now();
        }

        if ($updates !== []) {
            $reply->update($updates);
        }

        $reply->load(['lead:id,name,company,email', 'campaign:id,name', 'acknowledgedBy:id,name']);

        return new ReplyResource($reply);
    }
}
