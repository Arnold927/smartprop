/**
 * pages/construction/index.tsx — Construction inside SmartProp (the ConstructWise screens).
 *
 * Mounted at /construction/*. The engine's screens run in SmartProp's own router (base "/construction"), with SmartProp's theme:
 * they read the same colour tokens as every other SmartProp page. The engine keeps its own data cache, so nothing here touches
 * SmartProp's queries.
 */
import { useEffect, useMemo } from "react";
import { Link, Router } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HardHat, Lock, LogOut } from "lucide-react";
import { ConstructionApp, NotificationsBell, resetConstructionCache, type ConstructionSession } from "@constructwise/engine/client";
import "@constructwise/engine/client/style.css";
import { apiRequest } from "@/lib/queryClient";
import { useAuth, useLogout } from "@/hooks/useAuth";
import { installConstructionHost } from "@/construction/host";
import { useConstructionAccess } from "@/construction/useConstructionAccess";

installConstructionHost();

function Notice({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-sm text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto"><Icon className="h-6 w-6 text-muted-foreground" /></div>
        <p className="text-lg font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

export default function ConstructionPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const access = useConstructionAccess(!!user);
  const ready = !!access.data?.enabled && access.data.hasAccess;
  const org = useQuery<any>({
    queryKey: ["/api/construction/organization"],
    queryFn: async () => (await apiRequest("/api/construction/organization")).json(),
    enabled: ready, staleTime: 5 * 60_000, retry: false,
  });

  // Leaving the page (or signing out) drops what the engine cached, so the next person on this browser starts clean.
  useEffect(() => () => resetConstructionCache(), [user?.id]);

  const session = useMemo<ConstructionSession | null>(() => {
    if (!user || !ready || !org.data) return null;
    return {
      user: {
        id: user.id, email: user.email, firstName: user.firstName ?? null, lastName: user.lastName ?? null,
        role: access.data!.role as string, organizationId: user.organizationId ?? null,
        phoneNumber: (user as any).phoneNumber ?? null, jobTitle: access.data!.jobTitle ?? null, companyName: access.data!.companyName ?? null,
        emailVerifiedAt: new Date().toISOString(), // SmartProp only lets verified people sign in
      },
      org: { id: org.data.id, name: org.data.name, slug: org.data.slug, orgType: org.data.orgType, ncaRegistrationNo: org.data.ncaRegistrationNo, ncaCategory: org.data.ncaCategory, kraPin: org.data.kraPin, county: org.data.county, phone: org.data.phone },
      reload: async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["/api/auth/user"] }), qc.invalidateQueries({ queryKey: ["/api/construction-access"] }), qc.invalidateQueries({ queryKey: ["/api/construction/organization"] })]); },
    };
  }, [user, ready, org.data, access.data, qc]);

  if (access.isLoading || (ready && org.isLoading)) {
    return <div className="min-h-[50vh] flex items-center justify-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" /></div>;
  }
  if (access.isError) return <Notice icon={HardHat} title="Can't reach Construction right now">Check your connection and try again in a moment.</Notice>;
  if (!access.data?.enabled) {
    return access.data?.reason === "subscription"
      ? <Notice icon={Lock} title="Construction is paused">Your SmartProp subscription is inactive. Update your billing details to continue.</Notice>
      : <Notice icon={Lock} title="Construction isn't switched on">Construction is an add-on for building and developing projects. Ask the SmartProp team to switch it on for your organisation.</Notice>;
  }
  if (!access.data.hasAccess) return <Notice icon={Lock} title="You don't have Construction access yet">Ask an administrator in your organisation to add you to Construction.</Notice>;
  if (!session) return <Notice icon={HardHat} title="Couldn't open Construction">Reload the page, or try again shortly.</Notice>;

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link href="/construction" className="flex items-center gap-2 font-semibold text-foreground"><HardHat className="h-5 w-5 text-primary" />Construction</Link>
        <NotificationsBell session={session} />
      </div>
      <Router base="/construction"><ConstructionApp session={session} /></Router>
    </div>
  );
}

/** A small sign-out for people whose whole SmartProp login is Construction (they have no sidebar to hold it). */
export function ConstructionSignOut() {
  const logout = useLogout();
  return <button onClick={() => logout()} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground min-h-10 px-2"><LogOut className="h-4 w-4" />Sign out</button>;
}
