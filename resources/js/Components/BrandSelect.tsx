import axios from 'axios';
import { useState } from 'react';
import { Button, Input, Select } from '@/Components/ui';

/** Brend tanlash + joyida yangi brend qo'shish (brands.store JSON qaytaradi). */
export default function BrandSelect({ value, onChange, brands }: { value: number | null; onChange: (id: number | null) => void; brands: { id: number; name: string }[] }) {
    const [list, setList] = useState(brands);
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const add = async () => {
        if (!name.trim()) return;
        setBusy(true);
        setError('');
        try {
            const { data } = await axios.post<{ id: number; name: string }>(route('brands.store'), { name: name.trim() });
            setList((current) => (current.some((b) => b.id === data.id) ? current : [...current, data].sort((a, b) => a.name.localeCompare(b.name))));
            onChange(data.id);
            setName('');
            setAdding(false);
        } catch {
            setError("Brend qo'shishda xatolik yuz berdi");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <Select value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
                <option value="">Tanlanmagan</option>
                {list.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                        {brand.name}
                    </option>
                ))}
            </Select>
            {adding ? (
                <div className="mt-2 flex gap-2">
                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Brend nomi"
                        autoFocus
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                add();
                            }
                        }}
                        className="h-9"
                    />
                    <Button size="sm" variant="dark" onClick={add} loading={busy} className="h-9">
                        Qo'shish
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAdding(false)} className="h-9">
                        Bekor
                    </Button>
                </div>
            ) : (
                <button type="button" onClick={() => setAdding(true)} className="mt-1 text-xs font-semibold text-amber-600 hover:underline">
                    + Yangi brend qo'shish
                </button>
            )}
            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </div>
    );
}
