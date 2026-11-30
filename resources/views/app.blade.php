<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'OilControl') }}</title>
        <meta name="description" content="OilControl — moy almashtirish moyxonalari uchun 300 000 so'mdan to'liq boshqaruv tizimi: ombor, FIFO, mijozlar, Telegram eslatma va hisobotlar." />
        <link rel="canonical" href="{{ url()->current() }}" />

        <meta property="og:site_name" content="OilControl" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="OilControl - Moy Almashtirish Tizimi" />
        <meta property="og:description" content="Moyxonangiz uchun 300 000 so'mdan to'liq boshqaruv tizimi: ombor, FIFO, mijozlar, Telegram eslatma va hisobotlar." />
        <meta property="og:url" content="{{ url()->current() }}" />
        <meta property="og:locale" content="uz_UZ" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="OilControl - Moy Almashtirish Tizimi" />
        <meta name="twitter:description" content="Moyxonangiz uchun 300 000 so'mdan to'liq boshqaruv tizimi: ombor, FIFO, mijozlar, Telegram eslatma va hisobotlar." />

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">

        {{-- Mavzuni sahifa chizilishidan oldin qo'llaymiz — aks holda qorong'i rejimda oq "miltillash" bo'ladi --}}
        <script>
            try {
                var theme = localStorage.getItem('oilcontrol-theme');
                if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                }
            } catch (e) {}
        </script>

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
