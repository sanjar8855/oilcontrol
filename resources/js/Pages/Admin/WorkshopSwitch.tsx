import { router } from '@inertiajs/react';
import { Building2, CheckCircle2, LogOut } from 'lucide-react';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/Components/ui';
import AppLayout from '@/Layouts/AppLayout';
import { PLAN_LABELS } from '@/lib/format';
import type { Workshop } from '@/types';

/** Superadmin: qaysi kompaniya nomidan ishlashni tanlash. */
export default function WorkshopSwitch({ workshops, activeWorkshopId }: { workshops: Workshop[]; activeWorkshopId: number | null }) {
    return (
        <AppLayout title="Kompaniyani tanlash">
            <PageHeader
                title="Kompaniyani tanlash"
                description="Tanlangan kompaniya ma'lumotlari bilan uning nomidan ishlaysiz"
                actions={
                    activeWorkshopId && (
                        <Button variant="secondary" icon={<LogOut className="size-4" />} onClick={() => router.post(route('workshops.switch.exit'))}>
                            Tanlovdan chiqish
                        </Button>
                    )
                }
            />
            {workshops.length === 0 ? (
                <Card>
                    <EmptyState icon={<Building2 className="size-6" />} title="Kompaniyalar yo'q" />
                </Card>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {workshops.map((workshop) => {
                        const active = workshop.id === activeWorkshopId;
                        return (
                            <button
                                key={workshop.id}
                                type="button"
                                onClick={() => router.post(route('workshops.switch', workshop.id))}
                                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${active ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/10' : 'border-slate-200 bg-white hover:border-amber-500 dark:border-slate-800 dark:bg-slate-900'}`}
                            >
                                <div>
                                    <div className="font-bold">{workshop.name}</div>
                                    <div className="mt-1 font-mono text-xs text-slate-500">{workshop.phone}</div>
                                    <Badge tone="violet" className="mt-2">
                                        {PLAN_LABELS[workshop.subscription_plan] ?? workshop.subscription_plan}
                                    </Badge>
                                </div>
                                {active && <CheckCircle2 className="size-5 text-violet-600" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </AppLayout>
    );
}
