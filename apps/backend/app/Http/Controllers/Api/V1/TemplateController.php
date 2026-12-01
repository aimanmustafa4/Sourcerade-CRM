<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LeadStage;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTemplateRequest;
use App\Http\Requests\UpdateTemplateRequest;
use App\Http\Resources\TemplateResource;
use App\Models\Lead;
use App\Models\Setting;
use App\Models\Template;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TemplateController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Template::query()->with('creator:id,name');

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('name', $op, "%{$search}%")
                    ->orWhere('subject', $op, "%{$search}%");
            });
        }

        if ($stage = $request->query('stage')) {
            $query->where('stage', $stage);
        }

        if ($request->has('is_active') && $request->query('is_active') !== '') {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);

        return TemplateResource::collection($query->orderBy('stage')->orderBy('name')->paginate($perPage));
    }

    public function store(StoreTemplateRequest $request): JsonResponse
    {
        $template = Template::query()->create([
            'name' => $request->string('name')->toString(),
            'stage' => $request->input('stage'),
            'subject' => $request->string('subject')->toString(),
            'body' => $request->string('body')->toString(),
            'is_active' => $request->boolean('is_active', true),
            'created_by' => $request->user()->id,
        ]);

        $template->load('creator:id,name');

        return (new TemplateResource($template))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Template $template): TemplateResource
    {
        $template->load('creator:id,name');

        return new TemplateResource($template);
    }

    public function update(UpdateTemplateRequest $request, Template $template): TemplateResource
    {
        $template->update($request->validated());
        $template->load('creator:id,name');

        return new TemplateResource($template);
    }

    public function destroy(Template $template): JsonResponse
    {
        $template->delete();

        return response()->json(['message' => 'Template deleted.']);
    }

    public function render(Template $template, Lead $lead): JsonResponse
    {
        if ($lead->do_not_contact || $lead->stage === LeadStage::Lost) {
            return response()->json([
                'message' => 'Cannot render outreach template for a do-not-contact or Lost lead.',
            ], 422);
        }

        $formUrl = rtrim((string) (Setting::query()->find('form_url')?->value ?? ''), '/');
        $formLink = $formUrl !== '' ? "{$formUrl}/{$lead->personal_form_token}" : $lead->personal_form_token;

        $replacements = [
            '{{lead_name}}' => $lead->name,
            '{{first_name}}' => $lead->first_name ?: explode(' ', $lead->name)[0],
            '{{company}}' => $lead->company,
            '{{form_link}}' => $formLink,
        ];

        return response()->json([
            'subject' => strtr($template->subject, $replacements),
            'body' => strtr($template->body, $replacements),
        ]);
    }
}
