<?php

namespace App\Support;

/**
 * Telegram Mini App `initData` imzosini tekshiradi (rasmiy algoritm:
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).
 * Mijozlar mini app'i (asosiy bot) va xodimlar mini app'i (users bot) turli
 * tokenlar bilan chaqiradi.
 */
class TelegramInitData
{
    public const MAX_AGE_SECONDS = 86400;

    /**
     * @return array{id: string, first_name: ?string, username: ?string}|null
     */
    public static function verify(string $initData, ?string $botToken, int $maxAge = self::MAX_AGE_SECONDS): ?array
    {
        if (!$botToken || $initData === '') {
            return null;
        }

        parse_str($initData, $pairs);

        $hash = $pairs['hash'] ?? null;
        if (!is_string($hash) || $hash === '') {
            return null;
        }
        unset($pairs['hash']);

        $authDate = (int) ($pairs['auth_date'] ?? 0);
        if ($authDate <= 0 || (time() - $authDate) > $maxAge) {
            return null;
        }

        ksort($pairs);
        $dataCheckString = collect($pairs)
            ->map(fn ($value, $key) => "{$key}={$value}")
            ->implode("\n");

        $secretKey = hash_hmac('sha256', $botToken, 'WebAppData', true);
        $computedHash = hash_hmac('sha256', $dataCheckString, $secretKey);

        if (!hash_equals($computedHash, $hash)) {
            return null;
        }

        $user = json_decode($pairs['user'] ?? '', true);
        if (!is_array($user) || empty($user['id'])) {
            return null;
        }

        return [
            'id' => (string) $user['id'],
            'first_name' => $user['first_name'] ?? null,
            'username' => $user['username'] ?? null,
        ];
    }
}
