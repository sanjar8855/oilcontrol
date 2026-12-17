<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        {{-- Build versiyasi: "Yangilash" bosilganda yangi deploy bo'lsa ilova to'liq qayta yuklanadi --}}
        <meta name="app-version" content="{{ \Illuminate\Support\Facades\Vite::manifestHash() }}">
        <title>OilControl</title>

        {{-- PWA: Safari'da "Ulashish → Ekranga qo'shish", Android'da "Ilovani o'rnatish" --}}
        <link rel="manifest" href="/manifest.webmanifest">
        <meta name="theme-color" content="#f59e0b">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="default">
        <meta name="apple-mobile-web-app-title" content="OilControl">
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">

        <script src="https://telegram.org/js/telegram-web-app.js"></script>

        @routes
        @viteReactRefresh
        @vite(['resources/js/staffapp.tsx'])
    </head>
    <body>
        <div id="staffapp"></div>
    </body>
</html>
