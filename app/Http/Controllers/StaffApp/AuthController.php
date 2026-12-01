<?php

namespace App\Http\Controllers\StaffApp;

use App\Actions\RegisterWorkshopOwner;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\TelegramAccountLinker;
use App\Support\StaffSessionPayload;
use App\Support\TelegramInitData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules;

/**
 * Xodimlar mini app'i (/staff) uchun kirish: Telegram initData (users bot) + web sessiya.
 */
class AuthController extends Controller
{
    public function __construct(private TelegramAccountLinker $linker)
    {
    }

    /** Ilova har ochilganda: bog'langan va aktiv bo'lsa avtomatik kiritadi. */
    public function telegram(Request $request): JsonResponse
    {
        $tg = $this->telegramUser($request);
        if (!$tg) {
            return $this->invalidSignature();
        }

        $user = User::where('telegram_chat_id', $tg['id'])->where('telegram_app_active', true)->first();

        if (!$user || $user->isSuperAdmin()) {
            $this->endSession($request);

            return response()->json(['authenticated' => false]);
        }

        if (Auth::id() !== $user->id) {
            $this->endSession($request);
            Auth::login($user, true);
            $request->session()->regenerate();
        }

        return response()->json(StaffSessionPayload::for($user));
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $tg = $this->telegramUser($request);
        if (!$tg) {
            return $this->invalidSignature();
        }

        $request->authenticate();
        $user = $request->user();

        if ($user->isSuperAdmin()) {
            $this->endSession($request);

            return response()->json(['reason' => 'superadmin', 'message' => 'Superadmin funksiyalari faqat saytda.'], 403);
        }

        Auth::login($user, true);
        $request->session()->regenerate();
        $this->linker->link($user, $tg['id']);

        return response()->json(StaffSessionPayload::for($user->fresh()));
    }

    public function register(Request $request, RegisterWorkshopOwner $registerWorkshopOwner): JsonResponse
    {
        $tg = $this->telegramUser($request);
        if (!$tg) {
            return $this->invalidSignature();
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:20|unique:' . User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = $registerWorkshopOwner->handle($request->name, $request->phone, $request->password);
        $this->linker->link($user, $tg['id']);

        $this->endSession($request);
        Auth::login($user, true);
        $request->session()->regenerate();

        return response()->json(StaffSessionPayload::for($user->fresh()));
    }

    /** Faqat ilovadan chiqaradi — telegram_chat_id (xabarnoma kanali) saqlanadi. */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->forceFill(['telegram_app_active' => false])->save();
        $this->endSession($request);

        return response()->json(['ok' => true]);
    }

    /** @return array{id: string, first_name: ?string, username: ?string}|null */
    private function telegramUser(Request $request): ?array
    {
        $initData = $request->input('initData');

        return is_string($initData)
            ? TelegramInitData::verify($initData, config('services.telegram.users_bot_token'))
            : null;
    }

    private function invalidSignature(): JsonResponse
    {
        return response()->json(['message' => 'Telegram imzosi noto\'g\'ri yoki muddati o\'tgan'], 401);
    }

    private function endSession(Request $request): void
    {
        if (Auth::check()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
    }
}
