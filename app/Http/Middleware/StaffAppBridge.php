<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\ViewErrorBag;
use Symfony\Component\HttpFoundation\Response;

/**
 * Xodimlar mini app'i (/staff) uchun "Inertia ko'prigi".
 *
 * `X-Staff-App: 1` sarlavhali so'rovlarda mavjud web kontrollerlar
 * o'zgarishsiz ishlaydi, faqat javob SPA uchun qulay JSON ko'rinishiga keladi:
 * - GET sahifalar → Inertia page JSON ({component, props, url});
 * - redirect → {redirect, flash, errors} (errors bo'lsa 422);
 * - validatsiya xatosi → 422 {errors: {field: "birinchi xabar"}}.
 * Shu tufayli biznes mantiq, ruxsatlar, obuna va o'quv sikli sayt bilan bitta joyda qoladi.
 */
class StaffAppBridge
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->header('X-Staff-App') !== '1') {
            return $next($request);
        }

        $request->headers->set('X-Inertia', 'true');
        $request->headers->set('X-Inertia-Version', (string) app(HandleInertiaRequests::class)->version($request));
        $request->headers->set('Accept', 'application/json');
        $request->headers->set('X-Requested-With', 'XMLHttpRequest');

        $response = $next($request);

        if ($response instanceof RedirectResponse) {
            return $this->fromRedirect($request, $response);
        }

        if ($response instanceof JsonResponse && $response->getStatusCode() === 422) {
            $data = $response->getData(true);
            if (isset($data['errors']) && is_array($data['errors'])) {
                $data['errors'] = $this->firstMessages($data['errors']);
                $response->setData($data);
            }
        }

        return $response;
    }

    private function fromRedirect(Request $request, RedirectResponse $response): JsonResponse
    {
        $session = $request->hasSession() ? $request->session() : null;

        $errors = [];
        $bag = $session?->pull('errors');
        if ($bag instanceof ViewErrorBag) {
            $errors = $this->firstMessages($bag->getBag('default')->messages());
        }

        $flash = [
            'success' => $session?->pull('success'),
            'error' => $session?->pull('error'),
        ];
        $session?->forget('_old_input');

        $target = $response->getTargetUrl();
        $path = parse_url($target, PHP_URL_PATH) ?: '/';
        $query = parse_url($target, PHP_URL_QUERY);

        return new JsonResponse([
            'redirect' => $path . ($query ? "?{$query}" : ''),
            'flash' => $flash,
            'errors' => (object) $errors,
        ], $errors ? 422 : 200);
    }

    /**
     * @param  array<string, array<int, string>|string>  $errors
     * @return array<string, string>
     */
    private function firstMessages(array $errors): array
    {
        return collect($errors)->map(fn ($m) => is_array($m) ? (string) ($m[0] ?? '') : (string) $m)->all();
    }
}
