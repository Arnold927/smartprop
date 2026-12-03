/**
 * Construction (ConstructWise engine) inside SmartProp: the add-on switch, access, isolation and the outside-client login.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import supertest from "supertest";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { users, organizations, properties, units, maintenanceRequests } from "@shared/schema";
import { engineSchema } from "@constructwise/engine";
import { getApp, setupTestData, cleanupTestData, authedGet, authedPost, authedPut, authedPatch, TEST_PASSWORD, type TestContext } from "./helpers";
import { getUsage } from "../services/plans";
import { forgetConstructionState } from "../construction/access";

let app: any;
let A: TestContext, B: TestContext;
let platformToken: string;
const platformId = randomUUID();
const platformEmail = `platform-${platformId.slice(0, 8)}@smartprop-test.local`;
const cleanupOrgs: number[] = [];

const login = async (email: string) => (await supertest(app).post("/api/auth/login").send({ email, password: TEST_PASSWORD })).body.accessToken as string;
const emailOf = async (id: string) => (await db.select({ e: users.email }).from(users).where(eq(users.id, id)))[0].e;

beforeAll(async () => {
  app = await getApp();
  A = await setupTestData();
  B = await setupTestData();
  cleanupOrgs.push(A.orgId, B.orgId);
  await db.insert(users).values({
    id: platformId, email: platformEmail, passwordHash: await bcrypt.hash(TEST_PASSWORD, 10),
    firstName: "Plat", lastName: "Form", role: "platform_admin", organizationId: null, emailVerified: true,
  } as any);
  platformToken = await login(platformEmail);
});

afterAll(async () => {
  const orgs = cleanupOrgs;
  const ids = (await db.select({ id: users.id }).from(users).where(inArray(users.organizationId, orgs))).map((r) => r.id);
  // Construction rows first (they reference users and organisations)
  const E = engineSchema as any;
  for (const t of [E.snags, E.projectUnits, E.attachments, E.documentVersions, E.documents, E.files, E.invitations, E.projectMembers, E.auditLogs, E.notifications, E.projects, E.members, E.orgProfiles].filter(Boolean)) {
    const col = t.organizationId ?? t.userId;
    if (col) await db.delete(t).where(inArray(col, t.organizationId ? orgs : ids)).catch(() => {});
  }
  await db.delete(users).where(eq(users.id, platformId)).catch(() => {});
  await cleanupTestData(A).catch(() => {});
  await cleanupTestData(B).catch(() => {});
});

describe("Construction is an add-on that is off by default", () => {
  it("is not reachable until a platform admin switches it on", async () => {
    const r = await authedGet(app, "/api/construction/projects", A.adminToken);
    expect(r.status).toBe(404);
    expect(r.body.code).toBe("CONSTRUCTION_OFF");
    const probe = await authedGet(app, "/api/construction-access", A.adminToken);
    expect(probe.body).toMatchObject({ enabled: false, hasAccess: false });
  });

  it("only a platform admin can switch it on", async () => {
    const r = await authedPut(app, `/api/platform/construction/organizations/${A.orgId}`, A.adminToken, { enabled: true });
    expect(r.status).toBe(403);
    const ok = await authedPut(app, `/api/platform/construction/organizations/${A.orgId}`, platformToken, { enabled: true, orgType: "developer" });
    expect(ok.status).toBe(200);
    expect(ok.body.enabled).toBe(true);
    await authedPut(app, `/api/platform/construction/organizations/${B.orgId}`, platformToken, { enabled: true });
    const list = await authedGet(app, "/api/platform/construction/organizations", platformToken);
    expect(list.body.find((o: any) => o.id === A.orgId)).toMatchObject({ enabled: true, switch: true, orgType: "developer" });
  });
});

describe("once switched on", () => {
  it("a SmartProp admin becomes a Construction admin on first use, and the company name stays SmartProp's", async () => {
    const probe = await authedGet(app, "/api/construction-access", A.adminToken);
    expect(probe.body).toMatchObject({ enabled: true, hasAccess: true, role: "admin" });
    const org = await authedGet(app, "/api/construction/organization", A.adminToken);
    expect(org.status).toBe(200);
    expect(org.body.nameEditable).toBe(false);
    expect(org.body.orgType).toBe("developer");
    const rename = await supertest(app).patch("/api/construction/organization").set("Authorization", `Bearer ${A.adminToken}`).send({ name: "Hijack Ltd" });
    expect(rename.status).toBe(403);
  });

  it("a tenant (or any SmartProp role without a Construction role) cannot get in", async () => {
    const r = await authedGet(app, "/api/construction/projects", A.tenantToken);
    expect(r.status).toBe(403);
  });

  it("projects are private to the organisation", async () => {
    const p = await authedPost(app, "/api/construction/projects", A.adminToken, { name: "Riverside Apartments", projectType: "residential", startDate: "2026-01-05", endDate: "2027-01-05" });
    expect(p.status).toBe(201);
    const mine = await authedGet(app, "/api/construction/projects", A.adminToken);
    expect(JSON.stringify(mine.body)).toContain("Riverside");
    const theirs = await authedGet(app, "/api/construction/projects", B.adminToken);
    expect(theirs.status).toBe(200);
    expect(JSON.stringify(theirs.body)).not.toContain("Riverside");
    const peek = await authedGet(app, `/api/construction/projects/${p.body.id}`, B.adminToken);
    expect([403, 404]).toContain(peek.status);
  });
});

describe("outside clients get a Construction-only login", () => {
  let projectId: number;
  let clientToken: string;
  let clientId: string;

  it("an invitation carries SmartProp's own link and can be accepted without signing in", async () => {
    projectId = (await authedGet(app, "/api/construction/projects", A.adminToken)).body.find((p: any) => p.name === "Riverside Apartments").id;
    const email = `client-${randomUUID().slice(0, 8)}@smartprop-test.local`;
    const inv = await authedPost(app, "/api/construction/team/invite", A.adminToken, { email, role: "client", projectId });
    expect(inv.status).toBe(201);
    expect(inv.body.inviteUrl).toMatch(/\/construction\/accept\/[\w-]+$/);
    const token = inv.body.inviteUrl.split("/").pop();
    const what = await supertest(app).get(`/api/construction-invite/${token}`);
    expect(what.status).toBe(200);
    expect(what.body).toMatchObject({ email, role: "client", projectName: "Riverside Apartments" });
    const weak = await supertest(app).post("/api/construction-invite/accept").send({ token, firstName: "Cleo", lastName: "Client", password: "weak" });
    expect(weak.status).toBe(400);
    const ok = await supertest(app).post("/api/construction-invite/accept").send({ token, firstName: "Cleo", lastName: "Client", password: TEST_PASSWORD });
    expect(ok.status).toBe(201);
    const again = await supertest(app).post("/api/construction-invite/accept").send({ token, firstName: "Cleo", lastName: "Client", password: TEST_PASSWORD });
    expect(again.status).toBe(404); // the link works once
    const [u] = await db.select().from(users).where(eq(users.email, email));
    expect(u.role).toBe("construction_only");
    clientId = u.id;
    clientToken = await login(email);
    expect(clientToken).toBeTruthy();
  });

  it("sees their project in Construction and nothing else in it", async () => {
    const list = await authedGet(app, "/api/construction/projects", clientToken);
    expect(list.status).toBe(200);
    expect(JSON.stringify(list.body)).toContain("Riverside");
    const team = await authedGet(app, "/api/construction/team", clientToken);
    expect(team.status).toBe(403);
    const budget = await authedGet(app, `/api/construction/projects/${projectId}/budget`, clientToken);
    expect([403, 404]).toContain(budget.status);
  });

  it("reaches nothing in property management", async () => {
    for (const path of ["/api/properties", "/api/tenants", "/api/dashboard", "/api/users", "/api/organizations", "/api/maintenance-requests", "/api/reports", "/api/rent-payments", "/api/invoices", "/api/leases", "/api/work-orders", "/api/messages", "/api/documents", "/api/notifications", "/api/construction-updates", "/api/search"]) {
      const r = await authedGet(app, path, clientToken);
      expect(r.status, path).toBe(403);
    }
  });

  it("does not use up one of the organisation's user seats", async () => {
    const before = (await getUsage(A.orgId)).users;
    const [seatless] = await db.select({ role: users.role }).from(users).where(eq(users.id, clientId));
    expect(seatless.role).toBe("construction_only");
    // Admin + (tenant is excluded by the existing rule) = 1; the Construction-only client adds none.
    expect(before).toBe(1);
  });

  it("an admin can switch a person's Construction access off, and it applies at once", async () => {
    const team = await authedGet(app, "/api/construction/team", A.adminToken);
    const row = team.body.find((t: any) => (t.id ?? t.userId) === clientId);
    expect(row).toBeTruthy();
    const off = await authedPatch(app, `/api/construction/team/${clientId}`, A.adminToken, { isActive: false });
    expect(off.status).toBe(200);
    const r = await authedGet(app, "/api/construction/projects", clientToken);
    expect(r.status).toBe(403);
  });
});

describe("switching off", () => {
  it("closes Construction for the whole organisation, and leaves its data in place", async () => {
    const off = await authedPut(app, `/api/platform/construction/organizations/${A.orgId}`, platformToken, { enabled: false });
    expect(off.body.enabled).toBe(false);
    const r = await authedGet(app, "/api/construction/projects", A.adminToken);
    expect(r.status).toBe(404);
    await authedPut(app, `/api/platform/construction/organizations/${A.orgId}`, platformToken, { enabled: true });
    const back = await authedGet(app, "/api/construction/projects", A.adminToken);
    expect(back.status).toBe(200);
    expect(JSON.stringify(back.body)).toContain("Riverside");
  });

  it("an expired SmartProp subscription pauses Construction too", async () => {
    await db.update(organizations).set({ subscriptionStatus: "expired" } as any).where(eq(organizations.id, A.orgId));
    forgetConstructionState(A.orgId);
    const r = await authedGet(app, "/api/construction/projects", A.adminToken);
    expect(r.status).toBe(402);
    await db.update(organizations).set({ subscriptionStatus: "active" } as any).where(eq(organizations.id, A.orgId));
    forgetConstructionState(A.orgId);
  });

  it("a platform admin cannot enter Construction without an organisation", async () => {
    const r = await authedGet(app, "/api/construction/projects", platformToken);
    expect(r.status).toBe(403);
  });
});

describe("handing a finished building over to property management", () => {
  let projectId: number;
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const asAdmin = (m: "get" | "post" | "put" | "patch", path: string, body?: any) =>
    (supertest(app) as any)[m](path).set("Authorization", `Bearer ${A.adminToken}`).send(body);

  beforeAll(async () => {
    const p = await authedPost(app, "/api/construction/projects", A.adminToken, { name: "Kileleshwa Heights", projectType: "residential", siteAddress: "Othaya Road, Kileleshwa" });
    expect(p.status).toBe(201);
    projectId = p.body.id;
  });

  it("is refused until practical completion is recorded and units are listed", async () => {
    const early = await asAdmin("post", `/api/construction/projects/${projectId}/handover`, {});
    expect(early.status).toBe(422);
    expect((await asAdmin("put", `/api/construction/projects/${projectId}/practical-completion`, { practicalCompletionDate: yesterday })).status).toBe(200);
    const noUnits = await asAdmin("post", `/api/construction/projects/${projectId}/handover`, {});
    expect(noUnits.status).toBe(422);
    expect(noUnits.body.message).toMatch(/units/i);
  });

  it("explains which units still need a rent, and changes nothing", async () => {
    expect((await asAdmin("post", `/api/construction/projects/${projectId}/units`, { label: "A101", unitType: "apartment", floor: "1", bedrooms: 2, sizeSqm: 80 })).status).toBe(201);
    const refused = await asAdmin("post", `/api/construction/projects/${projectId}/handover`, {});
    expect(refused.status).toBe(422);
    expect(refused.body.message).toMatch(/A101.*target rent|target rent.*A101/);
    expect((await db.select().from(properties).where(eq(properties.name, "Kileleshwa Heights"))).length).toBe(0);
    const state = (await asAdmin("get", `/api/construction/projects/${projectId}/units`)).body.handover;
    expect(state).toMatchObject({ done: false, available: true });
  });

  it("creates the property and its units in SmartProp, once, and locks the schedule", async () => {
    const list = (await asAdmin("get", `/api/construction/projects/${projectId}/units`)).body.units;
    await asAdmin("patch", `/api/construction/units/${list[0].id}`, { targetRent: 55000 });
    expect((await asAdmin("post", `/api/construction/projects/${projectId}/units/bulk`, { prefix: "S", floorFrom: 0, floorTo: 0, perFloor: 2, unitType: "shop", sizeSqm: 30, targetRent: 80000 })).status).toBe(201);

    const ok = await asAdmin("post", `/api/construction/projects/${projectId}/handover`, {});
    expect(ok.status).toBe(201);
    expect(ok.body.unitCount).toBe(3);
    const [prop] = await db.select().from(properties).where(eq(properties.id, ok.body.propertyId));
    expect(prop).toMatchObject({ name: "Kileleshwa Heights", address: "Othaya Road, Kileleshwa", organizationId: A.orgId, totalUnits: 3, propertyType: "mixed_use" });
    const made = await db.select().from(units).where(eq(units.propertyId, prop.id));
    const byNo = Object.fromEntries(made.map((u) => [u.unitNumber, u]));
    expect(byNo["A101"]).toMatchObject({ unitType: "apartment", bedrooms: 2, floor: "1", monthlyRent: "55000.00", sqft: Math.round(80 * 10.7639), organizationId: A.orgId });
    expect(byNo["S001"]).toMatchObject({ unitType: "retail", bedrooms: null, floor: "Ground", monthlyRent: "80000.00" });

    expect((await asAdmin("post", `/api/construction/projects/${projectId}/handover`, {})).status).toBe(409);
    expect((await asAdmin("post", `/api/construction/projects/${projectId}/units`, { label: "Z9", unitType: "other" })).status).toBe(409);
    expect((await db.select().from(properties).where(eq(properties.name, "Kileleshwa Heights"))).length).toBe(1);
    // The new property counts against the plan like any other.
    expect((await getUsage(A.orgId)).properties).toBeGreaterThanOrEqual(2);
  });

  it("brings the property's open maintenance requests back in as defects, once", async () => {
    const [prop] = await db.select().from(properties).where(eq(properties.name, "Kileleshwa Heights"));
    const [u] = await db.select().from(units).where(eq(units.propertyId, prop.id));
    const [req1] = await db.insert(maintenanceRequests).values({ ticketNumber: `T-${randomUUID().slice(0, 8)}`, tenantId: A.tenantId, unitId: u.id, title: "Leaking tap", description: "Kitchen tap drips", priority: "medium", status: "pending" } as any).returning();
    await db.insert(maintenanceRequests).values({ ticketNumber: `T-${randomUUID().slice(0, 8)}`, tenantId: A.tenantId, unitId: u.id, title: "Old fixed job", description: "Done", priority: "low", status: "completed" } as any);
    const first = await asAdmin("post", `/api/construction/projects/${projectId}/handover/defects`, {});
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ imported: 1, total: 1 }); // the completed one is not a defect to chase
    const again = await asAdmin("post", `/api/construction/projects/${projectId}/handover/defects`, {});
    expect(again.body).toMatchObject({ imported: 0, alreadyHad: 1 });
    const snags = (await asAdmin("get", `/api/construction/projects/${projectId}/snags`)).body;
    expect(snags).toHaveLength(1);
    expect(snags[0]).toMatchObject({ title: "Leaking tap", isDefect: true, location: `Unit ${u.unitNumber}` });
    await db.delete(maintenanceRequests).where(eq(maintenanceRequests.id, req1.id)).catch(() => {});
  });

  it("another organisation cannot touch this project's schedule or handover", async () => {
    expect([403, 404]).toContain((await authedGet(app, `/api/construction/projects/${projectId}/units`, B.adminToken)).status);
    expect([403, 404]).toContain((await authedPost(app, `/api/construction/projects/${projectId}/handover`, B.adminToken, {})).status);
  });
});

describe("A database failure answers with an error instead of hanging the request", () => {
  it("platform switch list returns 500 (not a hang) when the Construction tables are missing", async () => {
    const { sql } = await import("drizzle-orm");
    await db.execute(sql`ALTER TABLE cw_org_profiles RENAME TO cw_org_profiles_hidden`);
    try {
      const r = await authedGet(app, "/api/platform/construction/organizations", platformToken);
      expect(r.status).toBe(500);
    } finally {
      await db.execute(sql`ALTER TABLE cw_org_profiles_hidden RENAME TO cw_org_profiles`);
    }
  }, 10000);
});
