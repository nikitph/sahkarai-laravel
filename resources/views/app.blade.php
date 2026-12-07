<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="description" content="The intelligence layer for India&#039;s credit cooperatives, simplifying compliance, taxation, cybersecurity and capacity-building.">

        <meta property="og:type" content="website">
        <meta property="og:site_name" content="SahkarAI">
        <meta property="og:title" content="SahkarAI — The intelligence layer for credit cooperatives">
        <meta property="og:description" content="The intelligence layer for India&#039;s credit cooperatives, simplifying compliance, taxation, cybersecurity and capacity-building.">
        <meta property="og:url" content="{{ url()->current() }}">
        <meta property="og:image" content="{{ url('/social-preview.png') }}">
        <meta property="og:image:type" content="image/png">
        <meta property="og:image:width" content="1200">
        <meta property="og:image:height" content="630">
        <meta property="og:image:alt" content="SahkarAI">

        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="SahkarAI — The intelligence layer for credit cooperatives">
        <meta name="twitter:description" content="The intelligence layer for India&#039;s credit cooperatives, simplifying compliance, taxation, cybersecurity and capacity-building.">
        <meta name="twitter:image" content="{{ url('/social-preview.png') }}">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'SahkarAI') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
