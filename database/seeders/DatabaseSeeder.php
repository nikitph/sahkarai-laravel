<?php

namespace Database\Seeders;

use App\Enums\SubscriptionStatus;
use App\Enums\Tier;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->firstOrCreate(['email' => 'demo@example.com'], [
            'name' => 'Demo Member', 'password' => 'password', 'email_verified_at' => now(),
        ]);
        $user->update(['tier' => Tier::Tier2]);
        $user->subscription()->updateOrCreate([], [
            'tier' => Tier::Tier2, 'status' => SubscriptionStatus::Active,
            'current_period_start' => now()->startOfMonth(), 'current_period_end' => now()->addMonth()->startOfMonth(),
        ]);

        $admin = User::query()->firstOrCreate(['email' => 'admin@example.com'], [
            'name' => 'SahkarAI Operations', 'password' => 'password', 'email_verified_at' => now(),
        ]);
        $admin->update(['role' => UserRole::SaasAdmin]);
        $admin->subscription()->firstOrCreate([], ['tier' => Tier::Free, 'status' => SubscriptionStatus::Free]);
    }
}
