<?php

namespace Tests\Support;

trait SignsTelegramInitData
{
    /** Telegram WebApp initData'ni berilgan bot tokeni bilan imzolab qaytaradi. */
    protected function signedInitData(string $botToken, int $tgId, ?int $authDate = null): string
    {
        $pairs = [
            'auth_date' => (string) ($authDate ?? time()),
            'query_id' => 'AAH-test',
            'user' => json_encode(['id' => $tgId, 'first_name' => 'Test', 'username' => 'tester']),
        ];
        ksort($pairs);
        $check = collect($pairs)->map(fn ($v, $k) => "{$k}={$v}")->implode("\n");
        $secret = hash_hmac('sha256', $botToken, 'WebAppData', true);
        $pairs['hash'] = hash_hmac('sha256', $check, $secret);

        return http_build_query($pairs);
    }
}
