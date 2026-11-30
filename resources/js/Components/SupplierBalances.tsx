import { formatMoney } from '@/lib/format';

/** Ta'minotchi balansi valyutalar bo'yicha. Ijobiy summa = ustaxona ta'minotchiga qarzdor. */
export default function SupplierBalances({ balances }: { balances?: Record<string, number> }) {
    const entries = Object.entries(balances ?? {}).filter(([, amount]) => Math.abs(amount) > 0.01);
    if (entries.length === 0) return <span className="text-xs text-slate-400">Qarz yo'q</span>;
    return (
        <div className="space-y-0.5">
            {entries.map(([currency, amount]) => (
                <div key={currency} className={amount > 0 ? 'font-mono font-bold text-red-600' : 'font-mono font-bold text-emerald-600'}>
                    {formatMoney(amount, currency as 'UZS' | 'USD')}
                </div>
            ))}
        </div>
    );
}
