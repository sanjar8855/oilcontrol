<?php

namespace App\Services;

use App\Models\Client;
use App\Models\ClientCashbackTransaction;
use App\Models\Payment;
use App\Models\ServiceLog;

/**
 * Mijoz cashback'i: haqiqatan pul bilan to'langan summadan kompaniya foizicha yig'iladi,
 * "cashback" usulidagi to'lov esa balansdan ayiriladi. Balans (clients.cashback_balance)
 * har doim client_cashback_transactions yig'indisiga teng bo'lib turadi.
 */
class CashbackService
{
    public const METHOD = 'cashback';

    /** To'lov qo'shilgandan keyin: kirim yoki chiqim yozadi. Yozilgan yozuvni qaytaradi. */
    public function recordForPayment(ServiceLog $serviceLog, Payment $payment): ?ClientCashbackTransaction
    {
        $client = $serviceLog->vehicle->client;

        if ($payment->payment_method === self::METHOD) {
            return $this->write($client, $serviceLog, $payment, ClientCashbackTransaction::SPEND, -(float) $payment->amount, "Servis #{$serviceLog->id} uchun to'lov");
        }

        // Chegirma sifatida olingan servisda cashback yig'ilmaydi
        if ($serviceLog->earns_cashback === false) {
            return null;
        }

        $percent = (float) ($client->workshop?->cashback_percent ?? 0);
        $earned = round((float) $payment->amount * $percent / 100, $serviceLog->currency === 'USD' ? 2 : 0);

        if ($earned <= 0) {
            return null;
        }

        return $this->write($client, $serviceLog, $payment, ClientCashbackTransaction::EARN, $earned, "Servis #{$serviceLog->id} — {$this->formatPercent($percent)}%");
    }

    /** To'lov o'chirilishidan oldin: unga bog'langan kirim/chiqimni bekor qiladi. */
    public function revertForPayment(Payment $payment): void
    {
        $this->revert(ClientCashbackTransaction::where('payment_id', $payment->id)->get());
    }

    /** Servis o'chirilishidan oldin: undagi barcha kirim/chiqimni bekor qiladi. */
    public function revertForServiceLog(ServiceLog $serviceLog): void
    {
        $this->revert(ClientCashbackTransaction::where('service_log_id', $serviceLog->id)->get());
    }

    /** Shu servisda yig'ilgan cashback (kvitansiya uchun). */
    public function earnedForServiceLog(ServiceLog $serviceLog): float
    {
        return (float) ClientCashbackTransaction::where('service_log_id', $serviceLog->id)
            ->where('type', ClientCashbackTransaction::EARN)
            ->sum('amount');
    }

    private function write(Client $client, ServiceLog $serviceLog, Payment $payment, string $type, float $amount, string $notes): ClientCashbackTransaction
    {
        $transaction = ClientCashbackTransaction::create([
            'workshop_id' => $client->workshop_id,
            'client_id' => $client->id,
            'service_log_id' => $serviceLog->id,
            'payment_id' => $payment->id,
            'type' => $type,
            'amount' => $amount,
            'notes' => $notes,
        ]);

        Client::whereKey($client->id)->increment('cashback_balance', $amount);
        $client->cashback_balance = (float) $client->cashback_balance + $amount;

        return $transaction;
    }

    private function revert($transactions): void
    {
        foreach ($transactions as $transaction) {
            Client::whereKey($transaction->client_id)->decrement('cashback_balance', (float) $transaction->amount);
            $transaction->delete();
        }
    }

    private function formatPercent(float $percent): string
    {
        return rtrim(rtrim(number_format($percent, 2, '.', ''), '0'), '.');
    }
}
