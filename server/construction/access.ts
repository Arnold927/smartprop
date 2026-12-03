/**
 * construction/access.ts — who may use Construction inside SmartProp.
 *
 * Construction (the ConstructWise engine) is an add-on that is OFF by default. It is available to an organisation when
 *   1. a platform admin switched it on for that organisation (organizations.features.construction = true), or
 *   2. the organisation's plan carries the flag (subscription_plans.feature_flags.construction = true);
 * an explicit `false` on the organisation always wins, so a platform admin can switch it off even on a plan that includes it.
 * It also needs the organisation's SmartProp subscription to be usable (active or in trial).
 *
 * A person works in Construction when they have an active row in cw_members (their CONSTRUCTION role, separate from their
 * SmartProp role). SmartProp admins and managers get one automatically the first time they open Construction.
 */
import { eq } from "drizzle-orm";
import { db } from "../db";
import { organizations, users } from "@shared/schema";
import { engineSchema } from "@constructwise/engine";
import { getEntitlements } from "../services/plans";

const { members, orgProfiles } = engineSchema;

export type ConstructionState =
  | { enabled: true }
  | { enabled: false; reason: "off" | "subscription" | "no_organisation" };

const TTL_MS = 30_000;
const stateCache = new Map<number, { s: ConstructionState; at: number }>();

export function forgetConstructionState(orgId?: number) {
  if (orgId === undefined) stateCache.clear(); else stateCache.delete(orgId);
}

/** Is Construction switched on (and payable-for) for this organisation right now? */
export async function constructionState(orgId: number | null | undefined): Promise<ConstructionState> {
  if (!orgId) return { enabled: false, reason: "no_organisation" };
  const hit = stateCache.get(orgId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.s;
  const [org] = await db.select({ features: organizations.features, isActive: organizations.isActive }).from(organizations).where(eq(organizations.id, orgId)).limit(1);
  let s: ConstructionState;
  if (!org || org.isActive === false) s = { enabled: false, reason: "no_organisation" };
  else {
    const explicit = (org.features as Record<string, unknown> | null)?.construction;
    const ent = await getEntitlements(orgId);
    const viaPlan = ent?.featureFlags?.construction === true;
    const on = typeof explicit === "boolean" ? explicit : viaPlan;
    s = !on ? { enabled: false, reason: "off" } : ent && !ent.usable ? { enabled: false, reason: "subscription" } : { enabled: true };
  }
  if (stateCache.size > 2_000) stateCache.clear();
  stateCache.set(orgId, { s, at: Date.now() });
  return s;
}

/** SmartProp roles that are given a Construction role automatically on first use (everyone else is granted by an admin). */
const AUTO_ROLE: Record<string, string> = { admin: "admin", manager: "project_manager" };

export interface Membership { role: string | null; active: boolean; organizationId: number | null }

const memberCache = new Map<string, { m: Membership; at: number }>();
export function forgetMembership(userId: string) { memberCache.delete(userId); }

/**
 * The person's Construction membership (role null = none). `smartpropRole` decides whether one is created on the spot:
 * a SmartProp admin or manager with no row yet becomes a Construction admin / project manager. A person who HAS a row that an
 * admin switched off stays out — the automatic step never undoes a deliberate decision.
 */
export async function membershipFor(userId: string, orgId: number, smartpropRole: string): Promise<Membership> {
  const hit = memberCache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.m;
  const [row] = await db.select({ role: members.role, isActive: members.isActive, organizationId: members.organizationId, userActive: users.isActive })
    .from(members).innerJoin(users, eq(users.id, members.userId)).where(eq(members.userId, userId)).limit(1);
  let m: Membership;
  if (row) {
    m = { role: row.role, active: row.isActive && row.userActive !== false, organizationId: row.organizationId };
  } else if (AUTO_ROLE[smartpropRole]) {
    const role = AUTO_ROLE[smartpropRole];
    await db.insert(members).values({ userId, organizationId: orgId, role }).onConflictDoNothing();
    m = { role, active: true, organizationId: orgId };
  } else {
    m = { role: null, active: false, organizationId: null };
  }
  if (memberCache.size > 5_000) memberCache.clear();
  memberCache.set(userId, { m, at: Date.now() });
  return m;
}

/** Switch Construction on or off for an organisation (platform admin). Switching on also creates its Construction profile. */
export async function setConstruction(orgId: number, enabled: boolean, orgType?: "contractor" | "developer") {
  const [org] = await db.select({ features: organizations.features }).from(organizations).where(eq(organizations.id, orgId)).limit(1);
  if (!org) return null;
  const features = { ...((org.features as Record<string, unknown>) ?? {}), construction: enabled };
  await db.update(organizations).set({ features, updatedAt: new Date() }).where(eq(organizations.id, orgId));
  if (enabled) {
    await db.insert(orgProfiles).values({ organizationId: orgId, orgType: orgType ?? "developer" })
      .onConflictDoUpdate({ target: orgProfiles.organizationId, set: orgType ? { orgType, updatedAt: new Date() } : { updatedAt: new Date() } });
  }
  forgetConstructionState(orgId);
  return constructionState(orgId);
}

export { members as constructionMembers, orgProfiles as constructionOrgProfiles };
