<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSettingsRequest;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class SettingController extends Controller
{
    private const ALLOWLIST = [
        'notification_email',
        'form_url',
        'wise_link',
        'smtp_from_address',
    ];

    public function index(): JsonResponse
    {
        Gate::authorize('viewAny', Setting::class);

        $rows = Setting::query()
            ->whereIn('key', self::ALLOWLIST)
            ->get()
            ->keyBy('key');

        $settings = [];
        foreach (self::ALLOWLIST as $key) {
            $settings[$key] = $rows->get($key)?->value;
        }

        return response()->json(['settings' => $settings]);
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        Gate::authorize('update', Setting::class);

        $validated = $request->validated();

        foreach (self::ALLOWLIST as $key) {
            if (array_key_exists($key, $validated)) {
                Setting::query()->updateOrCreate(
                    ['key' => $key],
                    ['value' => $validated[$key]]
                );
            }
        }

        return $this->index();
    }
}
