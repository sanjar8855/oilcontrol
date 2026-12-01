<?php

namespace App\Console\Commands;

use App\Services\UserTelegramBotService;
use Illuminate\Console\Command;

class SetUsersBotMenuButton extends Command
{
    protected $signature = 'telegram:users-menu-button';

    protected $description = "Users bot menyu tugmasini xodimlar mini app'iga (/staff) yo'naltirish";

    public function handle(UserTelegramBotService $telegram): int
    {
        $result = $telegram->setMenuButton(route('staff'));

        $this->info(json_encode($result));

        return ($result['ok'] ?? false) ? self::SUCCESS : self::FAILURE;
    }
}
