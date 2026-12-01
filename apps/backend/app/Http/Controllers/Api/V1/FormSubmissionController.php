<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateFormSubmissionRequest;
use App\Http\Resources\FormSubmissionResource;
use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class FormSubmissionController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = FormSubmission::query()->with(['lead:id,name,company', 'campaign:id,name']);

        if ($search = trim((string) $request->query('q', ''))) {
            $op = $query->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($search, $op): void {
                $q->where('role', $op, "%{$search}%")
                    ->orWhere('location', $op, "%{$search}%")
                    ->orWhere('email', $op, "%{$search}%");
            });
        }

        if ($depositStatus = $request->query('deposit_status')) {
            $query->where('deposit_status', $depositStatus);
        }

        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        return FormSubmissionResource::collection($query->orderByDesc('submitted_at')->paginate($perPage));
    }

    public function show(FormSubmission $formSubmission): FormSubmissionResource
    {
        $formSubmission->load(['lead:id,name,company', 'campaign:id,name']);

        return new FormSubmissionResource($formSubmission);
    }

    public function update(UpdateFormSubmissionRequest $request, FormSubmission $formSubmission): FormSubmissionResource
    {
        $formSubmission->update($request->validated());
        $formSubmission->load(['lead:id,name,company', 'campaign:id,name']);

        return new FormSubmissionResource($formSubmission);
    }
}
