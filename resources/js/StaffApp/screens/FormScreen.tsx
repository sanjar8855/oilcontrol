import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Fields, type FieldDef } from '../form';
import { useAction, useAfterSave, useForm, usePage, type FormApi } from '../lib/hooks';
import type { SendResult } from '../lib/http';
import { confirmAsk } from '../lib/telegram';
import { Button, Gate, IconButton, Screen } from '../ui';

interface Props<T extends Record<string, unknown>, P> {
    title: string;
    /** Forma uchun kerakli sahifa (masalan `*.create` / `*.edit`); null — yuklash shart emas. */
    load: string | null;
    loadParams?: Record<string, unknown>;
    initial: (props: P) => T;
    fields: (props: P, data: T) => FieldDef<T>[];
    method: 'post' | 'put' | 'patch';
    url: string;
    payload?: (data: T, props: P) => unknown;
    deleteUrl?: string;
    deleteMessage?: string;
    submitLabel?: string;
    extra?: (form: FormApi<T>, props: P) => ReactNode;
    onSaved?: (res: SendResult) => void;
}

/** Oddiy yaratish/tahrirlash ekrani: deklarativ maydonlar + saqlash (+ o'chirish). */
export default function FormScreen<T extends Record<string, unknown>, P = Record<string, unknown>>(props: Props<T, P>) {
    const state = usePage<P>(props.load ?? '', props.loadParams);
    const action = useAction();
    const remove = async () => {
        if (props.deleteUrl && (await confirmAsk(props.deleteMessage ?? "Haqiqatan ham o'chirmoqchimisiz?"))) await action('delete', props.deleteUrl);
    };

    return (
        <Screen
            title={props.title}
            action={
                props.deleteUrl ? (
                    <IconButton onClick={remove} label="O'chirish">
                        <Trash2 className="size-5 text-red-500" />
                    </IconButton>
                ) : undefined
            }
        >
            {props.load ? <Gate state={state}>{(p) => <Inner {...props} p={p} />}</Gate> : <Inner {...props} p={{} as P} />}
        </Screen>
    );
}

function Inner<T extends Record<string, unknown>, P>({ p, initial, fields, method, url, payload, extra, submitLabel, onSaved }: Props<T, P> & { p: P }) {
    const form = useForm<T>(initial(p));
    const after = useAfterSave();

    const save = async () => {
        const res = await form.submit(method, url, payload ? payload(form.data, p) : form.data);
        if (res?.ok) (onSaved ?? after)(res);
    };

    return (
        <>
            <Fields form={form} fields={fields(p, form.data)} />
            {extra?.(form, p)}
            <Button onClick={save} loading={form.processing}>
                {submitLabel ?? 'Saqlash'}
            </Button>
        </>
    );
}
