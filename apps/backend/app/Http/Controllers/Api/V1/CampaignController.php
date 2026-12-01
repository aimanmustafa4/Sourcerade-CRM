<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\CampaignStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCampaignRequest;
use App\Http\Requests\UpdateCampaignRequest;
use App\Http\Resources\CampaignResource;
use App\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class CampaignController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Campaign::class);

        $query = Campaign::query()
            ->with('creator:id,name')
            ->withCount('leads');

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('name', $op, "%{$search}%")
                    ->orWhere('source', $op, "%{$search}%")
                    ->orWhere('external_ref', $op, "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        return CampaignResource::collection($query->latest()->paginate($perPage));
    }

    public function store(StoreCampaignRequest $request): JsonResponse
    {
        Gate::authorize('create', Campaign::class);

        $campaign = Campaign::query()->create([
            'name' => $request->string('name')->toString(),
            'source' => $request->input('source'),
            'external_ref' => $request->input('external_ref'),
            'status' => $request->input('status', CampaignStatus::Active->value),
            'created_by' => $request->user()->id,
        ]);

        $campaign->load('creator:id,name')->loadCount('leads');

        return (new CampaignResource($campaign))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Campaign $campaign): CampaignResource
    {
        Gate::authorize('view', $campaign);

        $campaign->load('creator:id,name')->loadCount('leads');

        return new CampaignResource($campaign);
    }

    public function update(UpdateCampaignRequest $request, Campaign $campaign): CampaignResource
    {
        Gate::authorize('update', $campaign);

        $campaign->update($request->validated());
        $campaign->load('creator:id,name')->loadCount('leads');

        return new CampaignResource($campaign);
    }

    public function destroy(Campaign $campaign): JsonResponse
    {
        Gate::authorize('delete', $campaign);

        if ($campaign->leads()->withTrashed()->exists()) {
            return response()->json([
                'message' => 'Cannot delete a campaign that has leads.',
            ], 422);
        }

        $campaign->delete();

        return response()->json(['message' => 'Campaign deleted.']);
    }
}
