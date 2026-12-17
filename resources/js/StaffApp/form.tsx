import type { ReactNode } from 'react';
import SearchSelect from '@/Components/SearchSelect';
import type { FormApi } from './lib/hooks';
import { Field, Input, Select, Textarea, Toggle } from './ui';

export type FieldType = 'text' | 'tel' | 'email' | 'password' | 'number' | 'date' | 'month' | 'textarea' | 'select' | 'toggle';

export interface FieldDef<T> {
    name: keyof T & string;
    label: ReactNode;
    type?: FieldType;
    options?: [string | number, string][];
    required?: boolean;
    hint?: ReactNode;
    placeholder?: string;
    /** Shart bajarilsagina ko'rsatiladi. */
    show?: (data: T) => boolean;
    /** Tanlov uchun bo'sh variant matni. */
    empty?: string;
    /** Berilsa — ro'yxatdan tanlash + "qo'lda yozish" varianti. */
    suggestions?: string[];
    /** select uchun: oddiy ro'yxat o'rniga yozib qidiriladigan tanlov (Select2). */
    searchable?: boolean;
    /** Yozilayotgan qiymatni o'zgartirish (masalan, davlat raqami — katta harf, probelsiz). */
    transform?: (value: string) => string;
}

/** Deklarativ forma maydonlari — oddiy CRUD formalari uchun. */
export function Fields<T extends Record<string, unknown>>({ form, fields }: { form: FormApi<T>; fields: FieldDef<T>[] }) {
    return (
        <div className="space-y-4 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800">
            {fields
                .filter((f) => !f.show || f.show(form.data))
                .map((f) => {
                    const value = form.data[f.name];
                    const error = form.errors[f.name];
                    const type = f.type ?? 'text';

                    if (type === 'toggle') {
                        return <Toggle key={f.name} label={f.label} hint={f.hint} checked={!!value} onChange={(v) => form.set(f.name, v as T[typeof f.name])} />;
                    }

                    const common = {
                        value: (value ?? '') as string,
                        invalid: !!error,
                        placeholder: f.placeholder,
                        onChange: (e: { target: { value: string } }) => form.set(f.name, (f.transform ? f.transform(e.target.value) : e.target.value) as T[typeof f.name]),
                    };

                    return (
                        <Field key={f.name} label={f.label} error={error} hint={f.hint} required={f.required}>
                            {type === 'textarea' ? (
                                <Textarea {...common} />
                            ) : type === 'select' && f.searchable ? (
                                <SearchSelect
                                    value={String(value ?? '')}
                                    options={(f.options ?? []).map(([v, l]) => ({ value: String(v), label: l }))}
                                    placeholder={f.empty ?? f.placeholder}
                                    allowCreate={false}
                                    invalid={!!error}
                                    onChange={(v) => form.set(f.name, v as T[typeof f.name])}
                                />
                            ) : type === 'select' ? (
                                <Select {...common}>
                                    {f.empty !== undefined && <option value="">{f.empty}</option>}
                                    {(f.options ?? []).map(([v, l]) => (
                                        <option key={v} value={v}>
                                            {l}
                                        </option>
                                    ))}
                                </Select>
                            ) : f.suggestions ? (
                                <SearchSelect
                                    value={(value ?? '') as string}
                                    options={f.suggestions}
                                    placeholder={f.placeholder}
                                    onChange={(v) => form.set(f.name, v as T[typeof f.name])}
                                />
                            ) : (
                                <Input
                                    {...common}
                                    type={type}
                                    inputMode={type === 'number' ? 'decimal' : type === 'tel' ? 'tel' : undefined}
                                    step={type === 'number' ? 'any' : undefined}
                                />
                            )}
                        </Field>
                    );
                })}
        </div>
    );
}

/** Raqamli maydonlarni songa, bo'sh satrlarni null'ga aylantiradi. */
export function clean<T extends Record<string, unknown>>(data: T, numeric: (keyof T)[] = []): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data)) {
        if (numeric.includes(k as keyof T)) out[k] = v === '' || v === null ? null : Number(v);
        else out[k] = v === '' ? null : v;
    }
    return out;
}

export const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
