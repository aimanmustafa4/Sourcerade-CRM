<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CampaignStatus;
use App\Enums\LeadStage;
use App\Enums\ReplyClassification;
use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityResource;
use App\Http\Resources\LeadResource;
use App\Http\Resources\ReplyResource;
use App\Models\Activity;
use App\Models\Campaign;
use App\Models\Lead;
use App\Models\Reply;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $closedStages = [
            LeadStage::Won->value,
            LeadStage::Lost->value,
            LeadStage::Nurture->value,
        ];

        $totalLeads = Lead::query()->count();
        $activeLeads = Lead::query()->whereNotIn('stage', $closedStages)->count();
        $activeCampaigns = Campaign::query()->where('status', CampaignStatus::Active->value)->count();
        $pendingFollowUps = Lead::query()
            ->whereNotIn('stage', $closedStages)
            ->whereNotNull('next_action_due_at')
            ->where('next_action_due_at', '<=', now())
            ->count();
        $repliesReceived = Reply::query()->count();
        $unacknowledgedReplies = Reply::query()
            ->whereNull('acknowledged_at')
            ->whereNotIn('classification', [
                ReplyClassification::OutOfOffice->value,
                ReplyClassification::Bounce->value,
            ])
            ->count();
        $convertedLeads = Lead::query()->where('stage', LeadStage::Won->value)->count();

        $stageCounts = Lead::query()
            ->selectRaw('stage, count(*) as total')
            ->groupBy('stage')
            ->pluck('total', 'stage');

        $stageDistribution = array_map(
            fn (LeadStage $stage): array => [
                'stage' => $stage->value,
                'label' => $stage->label(),
                'position' => $stage->position(),
                'is_active' => $stage->isActive(),
                'count' => (int) ($stageCounts[$stage->value] ?? 0),
            ],
            LeadStage::cases()
        );

        $recentActivities = Activity::query()
            ->with(['lead:id,name,company', 'user:id,name'])
            ->latest()
            ->limit(8)
            ->get();

        $recentLeads = Lead::query()
            ->with(['campaign:id,name', 'owner:id,name,email'])
            ->latest()
            ->limit(5)
            ->get();

        $recentReplies = Reply::query()
            ->with(['lead:id,name,company,email', 'campaign:id,name'])
            ->orderByDesc('received_at')
            ->limit(5)
            ->get();

        $upcomingFollowUps = Lead::query()
            ->with(['campaign:id,name', 'owner:id,name,email'])
            ->whereNotIn('stage', $closedStages)
            ->whereNotNull('next_action_due_at')
            ->orderBy('next_action_due_at')
            ->limit(8)
            ->get();

        return response()->json([
            'kpis' => [
                'total_leads' => $totalLeads,
                'active_leads' => $activeLeads,
                'active_campaigns' => $activeCampaigns,
                'pending_follow_ups' => $pendingFollowUps,
                'replies_received' => $repliesReceived,
                'unacknowledged_replies' => $unacknowledgedReplies,
                'converted_leads' => $convertedLeads,
            ],
            'stage_distribution' => $stageDistribution,
            'recent_activities' => ActivityResource::collection($recentActivities),
            'recent_leads' => LeadResource::collection($recentLeads),
            'recent_replies' => ReplyResource::collection($recentReplies),
            'upcoming_follow_ups' => LeadResource::collection($upcomingFollowUps),
        ]);
    }
}
