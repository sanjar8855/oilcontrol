<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Telefon brauzeridan (Safari/Chrome) login, ro'yxatdan o'tish yoki bosh sahifa
 * ochilsa — saytning o'rniga mobil ilova (/staff) ochiladi. Ilova PWA sifatida
 * ekranga qo'shilishi mumkin.
 *
 * "Saytning to'liq versiyasi" (/staff/desktop) tanlansa, `desktop_site` cookie
 * qo'yiladi va sayt ochilaveradi; /staff qayta ochilganda cookie o'chiriladi.
 */
class RedirectMobileToStaffApp
{
    public const DESKTOP_COOKIE = 'desktop_site';

    private const ROUTES = ['login', 'register', 'dashboard'];

    public function handle(Request $request, Closure $next): Response
    {
        if (
            $request->isMethod('GET')
            && $request->routeIs(self::ROUTES)
            && !$request->header('X-Inertia')
            && $request->header('X-Staff-App') !== '1'
            && !$request->cookie(self::DESKTOP_COOKIE)
            && self::isPhone((string) $request->userAgent())
        ) {
            return redirect('/staff');
        }

        return $next($request);
    }

    /** iPhone/iPod va Android telefonlar (planshetlar emas). */
    public static function isPhone(string $userAgent): bool
    {
        return (bool) preg_match('/iPhone|iPod|Android.+Mobile/i', $userAgent);
    }
}
