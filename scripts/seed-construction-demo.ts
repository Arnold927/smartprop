/**
 * seed-construction-demo.ts — loads a demo contractor into SmartProp with Construction switched on, so every part of the add-on
 * can be shown (and the handover to property management tried) with realistic data:
 *
 *   Karen Villas — Block A          under construction, mid-programme, open issues in every area (6 maisonettes + clubhouse planned)
 *   Westlands Office Annex          still tendering
 *   Kileleshwa Heights              FINISHED: 28 units (apartments, penthouses, shops), ready to hand over
 *   Upperhill Commercial Centre     FINISHED: 26 units (shops, offices, restaurant, parking), ready to hand over
 *
 * Everything is created through SmartProp's own API (Construction under /api/construction), as the people who would do it.
 *
 * It talks to a RUNNING SmartProp server over HTTP (SEED_BASE_URL, default http://localhost:5055), and writes the first
 * organisation and its staff straight into the database that server uses, so DATABASE_URL must be the same database:
 *
 *   DATABASE_URL=postgresql://…/a_local_or_staging_db  SEED_BASE_URL=http://localhost:5055  npx tsx scripts/seed-construction-demo.ts
 *
 * SAFETY: refuses to run against anything but a local database unless SEED_ALLOW_REMOTE=1 is set. A Neon address is refused
 * unless SEED_ALLOW_NEON=1 is also set, and then it prints which database it is about to fill and waits 10 seconds so you can
 * stop it (Ctrl+C). Only ever point it at a Neon BRANCH made for the demo, never at your production database: it adds a demo
 * company, about a dozen demo users, and four projects with their data.
 * Needs the dev tool `supertest` (npm install --no-save supertest) and the Construction migrations applied.
 * Safe to re-run: if the demo company already exists it stops.
 */
const url = process.env.DATABASE_URL ?? "";
const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
if (!url) { console.error("Set DATABASE_URL to a local or staging database first."); process.exit(1); }
const isNeon = /neon\.tech/.test(url);
if (isNeon && process.env.SEED_ALLOW_NEON !== "1") {
  console.error("Refusing to seed a Neon database.\nIf this is a Neon BRANCH you made just for the demo, run again with SEED_ALLOW_NEON=1. Never use your production database.");
  process.exit(1);
}
if (!local && !isNeon && process.env.SEED_ALLOW_REMOTE !== "1") { console.error("DATABASE_URL is not local. Set SEED_ALLOW_REMOTE=1 if you really mean to seed it."); process.exit(1); }

const PASSWORD = "Sitework1!";
const DOMAIN = "mwamba-demo.example";
const API = "/api/construction";

async function main() {
  if (isNeon) {
    const u = new URL(url);
    console.log(`\nAbout to add the Construction demo to the Neon database ${u.host}${u.pathname}`);
    console.log("It must be a branch made for the demo, not production. Press Ctrl+C within 10 seconds to stop.\n");
    await new Promise((r) => setTimeout(r, 10_000));
  }
  process.env.QUIET_HTTP_LOG = "1";
  const { default: supertest } = await import("supertest");
  const bcrypt = (await import("bcrypt")).default;
  const { randomUUID } = await import("crypto");
  const { eq, sql } = await import("drizzle-orm");
  const { db } = await import("../server/db");
  const { users, organizations } = await import("../shared/schema");
  const { day, makeCall, makeStep, sitePng, samplePdf } = await import("../server/construction/demo/kit");
  const { seedActiveProjects } = await import("../server/construction/demo/active-projects");
  const { seedCompletedProjects } = await import("../server/construction/demo/completed-projects");

  const app = process.env.SEED_BASE_URL ?? "http://localhost:5055"; // supertest accepts a base URL as well as an app
  const probe = await supertest(app).get("/api/auth/me").catch(() => null);
  if (!probe) { console.error(`No SmartProp server answering at ${app}. Start it first (npm run dev:server) against the same database.`); process.exit(1); }
  const call = makeCall(() => app);
  const step = makeStep();
  const login = async (email: string) => {
    const r = await supertest(app).post("/api/auth/login").send({ email, password: PASSWORD });
    if (r.status !== 200 || !r.body.accessToken) throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`);
    return { token: r.body.accessToken as string, id: r.body.user?.id as string };
  };

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, `admin@${DOMAIN}`)).limit(1);
  if (existing.length) { console.log(`\nThe demo company already exists (admin@${DOMAIN}). Nothing to do.\n`); process.exit(0); }

  console.log("\nSeeding the Construction demo into SmartProp…\n");
  step("Mwamba Developments Ltd is created in SmartProp, with Construction switched on");
  const slug = `mwamba-builders-${randomUUID().slice(0, 6)}`;
  const [org] = await db.insert(organizations).values({
    name: "Mwamba Developments Ltd", slug, isActive: true, features: { construction: true },
    limitOverrides: { maxProperties: 50, maxUnits: 2000, maxUsers: 100 },
  } as any).returning({ id: organizations.id });
  // The organisation type is chosen when Construction is switched on (a platform admin does this in the app): a developer is the
  // type that gets the unit schedule and the handover to property management.
  await db.execute(sql`insert into cw_org_profiles (organization_id, org_type) values (${org.id}, 'developer') on conflict (organization_id) do update set org_type = 'developer'`);
  const hash = await bcrypt.hash(PASSWORD, 10);
  const staff: { key: string; role: string; first: string; last: string; construction: string | null }[] = [
    { key: "admin", role: "admin", first: "Amina", last: "Otieno", construction: null },
    { key: "pm", role: "manager", first: "Brian", last: "Kamau", construction: null },
    { key: "qs", role: "staff", first: "Grace", last: "Wanjiru", construction: "quantity_surveyor" },
    { key: "engineer", role: "staff", first: "Peter", last: "Njoroge", construction: "engineer" },
    { key: "architect", role: "staff", first: "Lucy", last: "Achieng", construction: "architect" },
    { key: "worker", role: "staff", first: "Samuel", last: "Odhiambo", construction: "field_worker" },
  ];
  for (const s of staff) {
    await db.insert(users).values({ id: randomUUID(), email: `${s.key}@${DOMAIN}`, passwordHash: hash, firstName: s.first, lastName: s.last, role: s.role, organizationId: org.id, emailVerified: true } as any);
  }
  const who: Record<string, any> = {};
  for (const s of staff) { const l = await login(`${s.key}@${DOMAIN}`); who[s.key] = { token: l.token, id: l.id, email: `${s.key}@${DOMAIN}`, role: s.role, name: `${s.first} ${s.last}` }; }
  const A = call(who.admin);
  // The first time an admin or manager opens Construction they become a Construction admin / project manager.
  await A.get(`${API}/organization`);
  await call(who.pm).get(`${API}/projects`);
  await A.patch(`${API}/organization`, { ncaRegistrationNo: "NCA/2/0418", ncaCategory: "NCA 3", kraPin: "P051234567K", county: "Nairobi", phone: "+254 722 000 111" });

  step("Staff are given their Construction roles; the sub-contractor and three clients are invited and accept");
  for (const s of staff) if (s.construction) await A.post(`${API}/team/invite`, { email: `${s.key}@${DOMAIN}`, role: s.construction });
  const outsider = async (key: string, role: string, first: string, last: string, extra: Record<string, string> = {}) => {
    const email = `${key}@${DOMAIN}`;
    const inv = await A.post(`${API}/team/invite`, { email, role });
    const token = String(inv.inviteUrl).split("/").pop();
    const acc = await supertest(app).post("/api/construction-invite/accept").send({ token, firstName: first, lastName: last, password: PASSWORD, ...extra });
    if (acc.status !== 201) throw new Error(`accept ${key}: ${acc.status} ${JSON.stringify(acc.body).slice(0, 200)}`);
    const l = await login(email);
    return { token: l.token, id: l.id, email, role, name: `${first} ${last}` };
  };
  const sub = await outsider("sub", "subcontractor", "Daniel", "Kimani", { companyName: "Kimani Electricals" });
  const client = await outsider("client", "client", "James", "Mwangi");
  const clientA = await outsider("client.kileleshwa", "client", "Esther", "Wambui");
  const clientB = await outsider("client.upperhill", "client", "Kevin", "Mutua");

  const people = { admin: who.admin, pm: who.pm, qs: who.qs, engineer: who.engineer, architect: who.architect, worker: who.worker, sub };
  const deps = { api: API, call, day, sitePng, samplePdf, step, people, clients: { a: clientA, b: clientB } };
  const active = await seedActiveProjects({ ...deps, client });
  const finished = await seedCompletedProjects(deps);

  console.log(`
Done. Sign in to SmartProp with any of these (password for all: ${PASSWORD}) and open Construction:

  admin@${DOMAIN}      Amina Otieno    SmartProp admin  → Construction admin (can hand projects over)
  pm@${DOMAIN}         Brian Kamau     SmartProp manager → project manager
  qs@ engineer@ architect@ worker@${DOMAIN}   staff with Construction roles
  sub@${DOMAIN}        Daniel Kimani   sub-contractor (Construction-only login)
  client@ client.kileleshwa@ client.upperhill@${DOMAIN}   clients (Construction-only login)

Projects: Karen Villas #${active.karen} (building), Westlands Office Annex #${active.westlands} (tendering),
          Kileleshwa Heights #${finished.a} and Upperhill Commercial Centre #${finished.b} (finished — hand them over from the Units tab).
`);
  process.exit(0);
}
main().catch((e) => { console.error("\nSeed failed:", e instanceof Error ? e.message : e); process.exit(1); });
