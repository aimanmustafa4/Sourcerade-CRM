<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\Reply;
use App\Models\Setting;
use App\Models\Template;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

#[Group('pgsql')]
class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        $_ENV['DB_CONNECTION'] = 'pgsql_testing';
        $_SERVER['DB_CONNECTION'] = 'pgsql_testing';
        unset($_ENV['DB_DATABASE'], $_SERVER['DB_DATABASE']);

        parent::setUp();
    }

    public function test_seeder_creates_sourcerade_data_in_local_or_testing_environment(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseMissing('users', [
            'email' => 'admin@thinkcode.dev',
        ]);

        $this->assertDatabaseHas('users', [
            'email' => 'shahzad@sourcerade.test',
            'role' => 'admin',
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('users', [
            'email' => 'aiman@sourcerade.test',
            'role' => 'operator',
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('campaigns', [
            'name' => 'Campaign 3A',
            'source' => 'ManyReach',
            'external_ref' => '130095',
        ]);

        $this->assertSame(4, Setting::query()->count());
        $this->assertSame(15, Lead::withTrashed()->count());
        $this->assertSame(6, Reply::query()->count());
        $this->assertSame(4, FormSubmission::query()->count());
        $this->assertSame(12, Template::query()->count());
        $this->assertSame(1, Campaign::query()->count());
    }

    public function test_seeder_runs_only_settings_in_production_environment(): void
    {
        $this->app->detectEnvironment(fn () => 'production');

        $this->seed(DatabaseSeeder::class);

        $this->assertSame(4, Setting::query()->count());
        $this->assertSame(0, User::query()->count());
        $this->assertSame(0, Campaign::query()->count());
        $this->assertSame(0, Lead::withTrashed()->count());

        // Idempotent when run twice; does not overwrite existing values
        Setting::query()->where('key', 'wise_link')->update(['value' => 'https://wise.com/pay/example']);
        $this->seed(DatabaseSeeder::class);

        $this->assertSame('https://wise.com/pay/example', Setting::query()->find('wise_link')?->value);
    }
}
