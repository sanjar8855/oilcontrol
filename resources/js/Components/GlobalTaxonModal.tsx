import { useForm } from '@inertiajs/react';
import { useEffect, type FormEvent } from 'react';
import { Button, Field, Input, Modal } from '@/Components/ui';

export type TaxonKind = 'category' | 'brand';
export interface Taxon {
    id: number;
    name: string;
    is_active?: boolean;
}

const LABEL: Record<TaxonKind, string> = { category: 'Kategoriya', brand: 'Brend' };

/** Global kategoriya yoki brendni yaratish / nomini o'zgartirish. `target` = 'new' — yangi. */
export default function GlobalTaxonModal({ kind, target, onClose }: { kind: TaxonKind; target: Taxon | 'new' | null; onClose: () => void }) {
    const form = useForm({ name: '' });

    useEffect(() => {
        if (target === null) return;
        form.clearErrors();
        form.setData('name', target === 'new' ? '' : target.name);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        if (target && target !== 'new') {
            form.put(kind === 'brand' ? route('brands.update', target.id) : route('global-categories.update', target.id), options);
        } else {
            form.post(kind === 'brand' ? route('brands.store') : route('global-categories.store'), options);
        }
    };

    return (
        <Modal
            open={target !== null}
            onClose={onClose}
            title={target === 'new' ? `Yangi ${LABEL[kind].toLowerCase()}` : `${LABEL[kind]}ni tahrirlash`}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Bekor qilish
                    </Button>
                    <Button type="submit" form="global-taxon-form" loading={form.processing}>
                        Saqlash
                    </Button>
                </>
            }
        >
            <form id="global-taxon-form" onSubmit={submit} className="space-y-4">
                <Field label="Nomi" error={form.errors.name} required>
                    <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} autoFocus required />
                </Field>
            </form>
        </Modal>
    );
}

/** O'chirish: mahsuloti bo'lsa serverga yubormasdan ogohlantiradi. */
export function deleteTaxon(kind: TaxonKind, item: Taxon, productsCount: number, confirmDelete: (url: string, msg: string) => void) {
    if (productsCount > 0) {
        window.alert(`«${item.name}» ichida ${productsCount} ta mahsulot bor. Avval ularni belgilab, boshqa ${LABEL[kind].toLowerCase()}ga o'tkazing.`);
        return;
    }
    confirmDelete(kind === 'brand' ? route('brands.destroy', item.id) : route('global-categories.destroy', item.id), `«${item.name}» ${LABEL[kind].toLowerCase()}ini o'chirmoqchimisiz?`);
}
