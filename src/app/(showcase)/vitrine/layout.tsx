import {localClinicalLab} from "@/lib/r03-lab";
import {unitCivilDay} from "@/features/vitrine-premium/lib/gestational-dating";
import {redirect} from "next/navigation";
import type { Metadata } from "next";
import { requireCommercialPageSession, readWorkspaceSnapshot } from "@/server/demo/commercial-page-session";
import { showcasePersistenceEnabled } from "@/server/demo/showcase-state";
import PremiumShell from "@/features/vitrine-premium/components/layout/DashboardShell";
export const metadata: Metadata = { title: "Vitrine demonstrativa · PAP Saúde", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function Layout({ children }: {
    children: React.ReactNode;
}) {
    const actor = await requireCommercialPageSession({workspace:true});
    if (actor.mfaRequired) redirect("/primeiros-passos");
    if (!showcasePersistenceEnabled()) redirect("/comercial");
    const snapshot = await readWorkspaceSnapshot(actor.userId);
    return <>
      {actor.multipleUnits && <a className="fixed bottom-3 left-3 z-50 rounded-xl bg-slate-900 px-4 py-2 text-sm text-white focus-visible:ring-2" href="/selecionar-ubs">Trocar UBS · {actor.unit?.name}</a>}
      <PremiumShell key={snapshot.generation} courses={localClinicalLab()} initialDay={unitCivilDay()} snapshot={snapshot}>{children}</PremiumShell></>;
}
