<?php

use App\Http\Controllers\Api\V1\ActivityController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CampaignController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DemoController;
use App\Http\Controllers\Api\V1\FormSubmissionController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\LeadController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PublicFormController;
use App\Http\Controllers\Api\V1\ReplyController;
use App\Http\Controllers\Api\V1\SettingController;
use App\Http\Controllers\Api\V1\TemplateController;
use App\Http\Controllers\Api\V1\TokenController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Middleware\EnsureUserIsActive;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Sourcerade CRM
|--------------------------------------------------------------------------
|
| Versioned under /api/v1. Sanctum handles both SPA cookie session authentication
| and Bearer personal access token authentication.
|
*/

Route::prefix('v1')->group(function () {
    // ── Public System Health ───────────────────────────────────────────────
    Route::get('/health', [HealthController::class, 'ready']);
    Route::get('/health/live', [HealthController::class, 'live']);
    Route::get('/health/ready', [HealthController::class, 'ready']);

    // ── Public Authentication (SPA Cookie Flow) ────────────────────────────
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('/register', [AuthController::class, 'register']);
    });

    // ── Public Lead Application Form ───────────────────────────────────────
    Route::get('/public/form/{token}', [PublicFormController::class, 'show']);
    Route::post('/public/form/{token}', [PublicFormController::class, 'submit']);

    // ── Personal Access Token Issuance Contract ───────────────────────────
    Route::post('/tokens', [TokenController::class, 'store'])->middleware('throttle:tokens');

    // ── Authenticated Routes (Sanctum SPA cookie or Bearer Token) ─────────
    Route::middleware('auth:sanctum')->group(function () {
        Route::prefix('auth')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });

        // Personal Access Token Management
        Route::prefix('tokens')->group(function () {
            Route::get('/', [TokenController::class, 'index']);
            Route::delete('/current', [TokenController::class, 'destroyCurrent']);
            Route::delete('/{id}', [TokenController::class, 'destroy']);
        });

        // Demo protected resources (preserved)
        Route::get('/tasks', [DemoController::class, 'tasks']);
        Route::post('/queue-test', [DemoController::class, 'dispatchJob']);
        Route::get('/admin-check', [DemoController::class, 'adminOnly']);

        // ── Sourcerade CRM Routes (Active Users Only) ─────────────────────
        Route::middleware(EnsureUserIsActive::class)->group(function () {
            Route::get('/dashboard', [DashboardController::class, 'index']);
            Route::get('/users', [UserController::class, 'index']);

            Route::get('/profile', [ProfileController::class, 'show']);
            Route::patch('/profile', [ProfileController::class, 'update']);
            Route::patch('/profile/password', [ProfileController::class, 'updatePassword']);

            Route::apiResource('campaigns', CampaignController::class);

            Route::apiResource('leads', LeadController::class);
            Route::post('/leads/{id}/restore', [LeadController::class, 'restore']);
            Route::get('/leads/{lead}/activities', [ActivityController::class, 'forLead']);
            Route::post('/leads/{lead}/activities', [ActivityController::class, 'store']);

            Route::get('/activities', [ActivityController::class, 'index']);
            Route::post('/activities', [ActivityController::class, 'store']);

            Route::get('/replies', [ReplyController::class, 'index']);
            Route::post('/replies', [ReplyController::class, 'store']);
            Route::get('/replies/{reply}', [ReplyController::class, 'show']);
            Route::patch('/replies/{reply}', [ReplyController::class, 'update']);
            Route::post('/replies/{reply}/acknowledge', [ReplyController::class, 'acknowledge']);
            Route::post('/replies/{reply}/action', [ReplyController::class, 'action']);

            Route::get('/form-submissions', [FormSubmissionController::class, 'index']);
            Route::get('/form-submissions/{form_submission}', [FormSubmissionController::class, 'show']);
            Route::patch('/form-submissions/{form_submission}', [FormSubmissionController::class, 'update']);

            Route::apiResource('templates', TemplateController::class);
            Route::get('/templates/{template}/render/{lead}', [TemplateController::class, 'render']);

            Route::get('/settings', [SettingController::class, 'index']);
            Route::patch('/settings', [SettingController::class, 'update']);
        });
    });
});

// Legacy / unversioned fallback
Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});
