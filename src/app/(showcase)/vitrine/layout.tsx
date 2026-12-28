import {localClinicalLab} from "@/lib/r03-lab";
import {unitCivilDay} from "@/features/vitrine-premium/lib/gestational-dating";
import {redirect} from "next/navigation";
import type { Metadata } from "next";
import { requireCommercialPageSession } from "@/server/demo/commercial-page-session";
import { showcasePersistenceEnabled, showcaseState } from "@/server/demo/showcase-state";
import PremiumShell from "@/features/vitrine-premium/components/layout/DashboardShell";
export const metadata: Metadata = { title: "Vitrine demonstrativa · PAP Saúde", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function Layout({ children }: {
    children: React.ReactNode;
}) {
    const actor = await requireCommercialPageSession({workspace:true});
    if (actor.mfaRequired) redirect("/primeiros-passos");
    if (!showcasePersistenceEnabled()) redirect("/comercial");
    const snapshot = await showcaseState(actor.userId);
    return <PremiumShell courses={localClinicalLab()} initialDay={unitCivilDay()} snapshot={snapshot}>{children}</PremiumShell>;
}
