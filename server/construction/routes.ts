/**
 * construction/routes.ts — the few SmartProp-side endpoints around the engine:
 *
 *   GET  /api/construction-access            what the signed-in person may do in Construction (drives the menu)
 *   GET  /api/construction-invite/:token     public: what an invitation is for
 *   POST /api/construction-invite/accept     public: set a password and join (creates a Construction-only login)
 *   GET  /api/platform/construction/organizations     platform admin: Construction state of every organisation
 *   PUT  /api/platform/construction/organizations/:id platform admin: switch Construction on or off for an organisation
 */
import { Router } from "express";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "../db";
import { organizations, users } from "@shared/schema";
import { authenticateJWT } from "../middleware/auth";
import { completeInvitation, describeInvitation, findOpenInvitation, ASSIGNABLE_ROLES, engineSchema } from "@constructwise/engine";
import { constructionState, forgetMembership, membershipFor, setConstruction } from "./access";

const BCRYPT_ROUNDS = 12;

// ── Access probe ────────────────────────────────────────────────────────────────
export const accessRouter = Router();
accessRouter.get("/", authenticateJWT as any, async (req: any, res) => {
  const u = req.user;
  const state = await constructionState(u.organizationId);
  if (!state.enabled) return res.json({ enabled: false, reason: state.reason, hasAccess: false, constructionOnly: u.role === "construction_only" });
  const m = await membershipFor(u.id, u.organizationId, u.role);
  const hasAccess = !!m.role && m.active && m.organizationId === u.organizationId;
  let jobTitle: string | null = null, companyName: string | null = null;
  if (hasAccess) {
    const [row] = await db.select({ jobTitle: engineSchema.members.jobTitle, companyName: engineSchema.members.companyName }).from(engineSchema.members).where(eq(engineSchema.members.userId, u.id)).limit(1);
    jobTitle = row?.jobTitle ?? null; companyName = row?.companyName ?? null;
  }
  res.json({ enabled: true, hasAccess, role: hasAccess ? m.role : null, jobTitle, companyName, constructionOnly: u.role === "construction_only" });
});

// ── Invitations (public) ────────────────────────────────────────────────────────
const inviteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
  skip: () => process.env.NODE_ENV === "test",
});

export const inviteRouter = Router();
inviteRouter.use(inviteLimiter);

inviteRouter.get("/:token", async (req, res) => {
  const inv = await findOpenInvitation(req.params.token);
  if (!inv) return res.status(404).json({ message: "This invitation is no longer valid. Ask for a new one." });
  res.json(await describeInvitation(inv));
});

const acceptSchema = z.object({
  token: z.string().min(10),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  password: z.string().min(8).refine((p) => /[A-Z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p), { message: "Password must contain an uppercase letter, a number and a special character" }),
  phone: z.string().trim().max(30).optional(),
  companyName: z.string().trim().max(150).optional(),
});

inviteRouter.post("/accept", async (req, res) => {
  const parsed = acceptSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message ?? "Check the details and try again." });
  const b = parsed.data;
  try {
    const inv = await findOpenInvitation(b.token);
    if (!inv) return res.status(404).json({ message: "This invitation is no longer valid. Ask for a new one." });
    if (!ASSIGNABLE_ROLES.includes(inv.role as any)) return res.status(400).json({ message: "Invalid invitation." });
    if (!(await constructionState(inv.organizationId)).enabled) return res.status(403).json({ message: "Construction is not available for this organisation right now." });

    const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, inv.email.toLowerCase())).limit(1);
    if (exists) return res.status(409).json({ message: "An account with this email already exists. Sign in, and ask the organisation's administrator to give you Construction access." });

    const passwordHash = await bcrypt.hash(b.password, BCRYPT_ROUNDS);
    await db.transaction(async (tx) => {
      const [u] = await tx.insert(users).values({
        organizationId: inv.organizationId, email: inv.email.toLowerCase(), firstName: b.firstName, lastName: b.lastName,
        phoneNumber: b.phone ?? null, passwordHash,
        // A person who only works in Construction: no property-management role at all.
        role: "construction_only",
        // The link is a secret an administrator handed to this person; SmartProp's own invitations treat it the same way.
        emailVerified: true,
        invitedBy: inv.invitedBy, invitedAt: new Date(),
      } as any).returning({ id: users.id });
      await completeInvitation(tx as any, inv, u.id, { companyName: b.companyName });
    });
    res.status(201).json({ success: true, email: inv.email });
  } catch (e) {
    console.error("[construction] accept invite failed", e);
    res.status(500).json({ message: "Could not accept the invitation. Please try again." });
  }
});

// ── Platform admin ──────────────────────────────────────────────────────────────
export const platformConstructionRouter = Router();
platformConstructionRouter.get("/organizations", async (_req, res) => {
  const orgs = await db.select({ id: organizations.id, name: organizations.name, plan: organizations.subscriptionPlan, features: organizations.features, isActive: organizations.isActive }).from(organizations).orderBy(organizations.name);
  const profiles = new Map((await db.select().from(engineSchema.orgProfiles)).map((p) => [p.organizationId, p]));
  const people = new Map((await db.select({ organizationId: engineSchema.members.organizationId, n: sql<number>`count(*)::int` }).from(engineSchema.members).where(eq(engineSchema.members.isActive, true)).groupBy(engineSchema.members.organizationId)).map((r) => [r.organizationId, r.n]));
  const projects = new Map((await db.select({ organizationId: engineSchema.projects.organizationId, n: sql<number>`count(*)::int` }).from(engineSchema.projects).groupBy(engineSchema.projects.organizationId)).map((r) => [r.organizationId, r.n]));
  const out = [];
  for (const o of orgs) {
    const explicit = (o.features as any)?.construction;
    const st = await constructionState(o.id);
    out.push({
      id: o.id, name: o.name, plan: o.plan, isActive: o.isActive,
      switch: typeof explicit === "boolean" ? explicit : null, // null = follows the plan
      enabled: st.enabled, reason: st.enabled ? null : st.reason,
      orgType: profiles.get(o.id)?.orgType ?? null, people: people.get(o.id) ?? 0, projects: projects.get(o.id) ?? 0,
    });
  }
  res.json(out);
});

platformConstructionRouter.put("/organizations/:id", async (req, res) => {
  const id = Number(req.params.id);
  const body = z.object({ enabled: z.boolean(), orgType: z.enum(["contractor", "developer"]).optional() }).safeParse(req.body);
  if (!Number.isInteger(id) || id < 1 || !body.success) return res.status(400).json({ message: "Send { enabled: true | false }." });
  const state = await setConstruction(id, body.data.enabled, body.data.orgType);
  if (!state) return res.status(404).json({ message: "Organisation not found." });
  // People's cached access is short-lived (30 s), so a switch-off reaches everyone within that window; clear this instance's now.
  const ppl = await db.select({ userId: engineSchema.members.userId }).from(engineSchema.members).where(eq(engineSchema.members.organizationId, id));
  ppl.forEach((p) => forgetMembership(p.userId));
  res.json({ id, enabled: state.enabled, switch: body.data.enabled });
});

/**
 * Express 4 ignores the promise an async handler returns, so a rejected query (for example a table that does not exist yet)
 * leaves the request hanging forever instead of answering with an error. Wrap every handler so a rejection goes to next(err).
 */
function hardenAsync(router: any): void {
  for (const layer of router.stack ?? []) {
    const targets = layer.route ? layer.route.stack : [layer];
    for (const l of targets) {
      const fn = l.handle;
      if (typeof fn !== "function" || fn.length >= 4 || fn.__hardened || fn.stack) continue;
      const wrapped: any = function (this: unknown, req: any, res: any, next: any) {
        try { const out = fn.call(this, req, res, next); if (out && typeof out.then === "function") out.then(undefined, next); }
        catch (e) { next(e); }
      };
      wrapped.__hardened = true;
      l.handle = wrapped;
    }
  }
}

[accessRouter, inviteRouter, platformConstructionRouter].forEach(hardenAsync);
