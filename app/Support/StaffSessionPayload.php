<?php

namespace App\Support;

use App\Models\User;

/** Xodimlar mini app'iga kirgandan keyin qaytariladigan sessiya ma'lumoti. */
class StaffSessionPayload
{
    public static function for(User $user): array
    {
        $workshop = $user->currentWorkshop();
        // Superadmin: ustaxonani sessiyadagi active_workshop_id orqali tanlaydi (saytdagi /workshops/switch).
        $admin = $user->isSuperAdmin();

        return [
            'authenticated' => true,
            'admin' => $admin,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'phone' => $user->phone,
                'role' => $user->role,
            ],
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'workshop' => $workshop?->only(['id', 'name']),
            'branch' => $user->branch?->only(['id', 'name']),
            'subscription' => $workshop ? [
                'active' => $workshop->isSubscriptionActive(),
                'onTrial' => $workshop->isOnTrial(),
                'daysRemaining' => $workshop->daysUntilExpiry(),
                'plan' => $workshop->subscription_plan,
            ] : null,
            'onboarding_step' => !$admin && $workshop?->isOnboarding() ? $workshop->onboarding_step : null,
            'locale' => app()->getLocale(),
            'translations' => trans('app'),
        ];
    }
}
