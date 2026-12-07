<?php

return [
    'auth' => [
        // Temporary operational escape hatch for environments without outbound
        // mail. Product access never depends on this flag; it only controls the
        // persisted email verification timestamp.
        'auto_verify_email' => (bool) env('AUTO_VERIFY_EMAIL', false),
    ],
    'ai' => [
        'provider' => env('SAHKAR_AI_PROVIDER', 'deepseek'),
        'model' => env('SAHKAR_AI_MODEL', 'deepseek-v4-flash'),
    ],
    // Durable disk for stored files. The variable keeps its historical name
    // so existing deployments need no change.
    'storage_disk' => env('REGULATORY_STORAGE_DISK', 'local'),
    'tiers' => [
        'free' => ['monthly_price' => 0],
        'tier_1' => ['monthly_price' => 99900],
        'tier_2' => ['monthly_price' => 149900],
        'tier_3' => ['monthly_price' => 249900],
    ],
    'realtime' => [
        // Sent to authenticated Inertia clients at request time. Keeping these
        // values out of the Vite build makes one immutable image deployable to
        // every environment without rebuilding its frontend assets.
        'key' => env('REVERB_PUBLIC_APP_KEY', env('REVERB_APP_KEY')),
        'host' => env('REVERB_PUBLIC_HOST', env('REVERB_HOST')),
        'port' => (int) env('REVERB_PUBLIC_PORT', env('REVERB_PORT', 443)),
        'scheme' => env('REVERB_PUBLIC_SCHEME', env('REVERB_SCHEME', 'https')),
    ],
    'razorpay' => [
        'key_id' => env('RAZORPAY_KEY_ID'),
        'key_secret' => env('RAZORPAY_KEY_SECRET'),
        'webhook_secret' => env('RAZORPAY_WEBHOOK_SECRET'),
        'base_url' => env('RAZORPAY_BASE_URL', 'https://api.razorpay.com/v1'),
        'plans' => [
            'tier_1' => env('RAZORPAY_TIER_1_PLAN_ID'),
            'tier_2' => env('RAZORPAY_TIER_2_PLAN_ID'),
            'tier_3' => env('RAZORPAY_TIER_3_PLAN_ID'),
        ],
        'organization_billing' => [
            'enabled' => (bool) env('ORGANIZATION_BILLING_ENABLED', true),
            'razorpay_enabled' => (bool) env('ORGANIZATION_BILLING_RAZORPAY_ENABLED', false),
            'min_seats' => 2,
            'max_seats' => 25,
            'discounts' => [
                ['min' => 2, 'max' => 5, 'basis_points' => 500, 'offer_id' => env('RAZORPAY_ORG_OFFER_5_ID')],
                ['min' => 6, 'max' => 10, 'basis_points' => 1000, 'offer_id' => env('RAZORPAY_ORG_OFFER_10_ID')],
                ['min' => 11, 'max' => 15, 'basis_points' => 1500, 'offer_id' => env('RAZORPAY_ORG_OFFER_15_ID')],
                ['min' => 16, 'max' => 20, 'basis_points' => 2000, 'offer_id' => env('RAZORPAY_ORG_OFFER_20_ID')],
                ['min' => 21, 'max' => 25, 'basis_points' => 2500, 'offer_id' => env('RAZORPAY_ORG_OFFER_25_ID')],
            ],
        ],
    ],
];
