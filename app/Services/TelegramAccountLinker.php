<?php

namespace App\Services;

use App\Models\User;

/**
 * Telegram akkauntni userga bog'laydi (xodimlar mini app'i orqali kirish/ro'yxatdan o'tish).
 * Bitta Telegram — bitta user. Yangi Telegram eskisining o'rnini egallaydi va
 * eski chat'ga ogohlantirish yuboriladi (xabarnomalar endi yangi chat'ga boradi).
 */
class TelegramAccountLinker
{
    public function __construct(private UserTelegramBotService $bot)
    {
    }

    public function link(User $user, string $telegramId): void
    {
        User::where('telegram_chat_id', $telegramId)
            ->whereKeyNot($user->id)
            ->update(['telegram_chat_id' => null, 'telegram_verified_at' => null, 'telegram_app_active' => false]);

        $previousChatId = $user->telegram_chat_id;

        $user->forceFill([
            'telegram_chat_id' => $telegramId,
            'telegram_verified_at' => $user->telegram_verified_at ?? now(),
            'telegram_app_active' => true,
        ])->save();

        if ($previousChatId && $previousChatId !== $telegramId) {
            $this->bot->sendMessage(
                $previousChatId,
                "⚠️ Akkauntingizga boshqa Telegram'dan kirildi. Endi xabarnomalar o'sha akkauntga yuboriladi.\n\nAgar bu siz bo'lmasangiz, darhol parolingizni o'zgartiring."
            );
        }
    }
}
