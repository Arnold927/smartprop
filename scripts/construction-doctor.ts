#!/usr/bin/env tsx
/**
 * scripts/construction-doctor.ts — find out why switching Construction on fails.
 *
 * Uses the same DATABASE_URL the server uses (.env, unless one is already set in your shell), prints which database that is
 * (host and name only, never the password), checks the Construction tables, then tries the exact "switch on" insert inside a
 * transaction that is ALWAYS rolled back, and prints the database's real error. It changes nothing.
 *
 * Usage:  npx tsx scripts/construction-doctor.ts [organizationId]      (default 7)
 */
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env") });
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is not set"); process.exit(1); }
const u = new URL(url);
console.log(`Database : ${u.host}${u.pathname}`);

let pool: any;
if (u.host.includes("neon.tech")) {
  const { Pool, neonConfig } = await import("@neondatabase/serverless");
  const ws = (await import("ws")).default;
  neonConfig.webSocketConstructor = ws as any;
  pool = new Pool({ connectionString: url, max: 1 });
} else {
  const pg = await import("pg");
  pool = new (pg as any).default.Pool({ connectionString: url, max: 1 });
}
const q = async (text: string, params: any[] = []) => (await pool.query(text, params)).rows;
const orgId = Number(process.argv[2] ?? 7);

try {
  const [{ t }] = await q("select to_regclass('public.cw_org_profiles')::text as t");
  console.log(`cw_org_profiles table : ${t ?? "MISSING"}`);
  const cw = await q("select count(*)::int as n from information_schema.tables where table_schema='public' and table_name like 'cw\\_%'");
  console.log(`cw_* tables           : ${cw[0].n} (expected 37)`);
  const rec = await q("select filename from schema_migrations where filename like 'constructwise%' order by filename").catch(() => []);
  console.log(`migrations recorded   : ${rec.map((r: any) => r.filename).join(", ") || "none"}`);
  const org = await q("select id, name, features from organizations where id = $1", [orgId]);
  console.log(`organisation ${orgId}       : ${org[0] ? `${org[0].name}  features=${JSON.stringify(org[0].features)}` : "NOT FOUND"}`);

  await pool.query("BEGIN");
  try {
    await pool.query(
      `insert into cw_org_profiles (organization_id, org_type) values ($1, 'developer')
       on conflict (organization_id) do update set org_type = 'developer', updated_at = now()`, [orgId]);
    console.log("test insert           : OK (rolled back, nothing saved)");
  } catch (e: any) {
    console.log("test insert           : FAILED");
    console.log(`  message    : ${e.message}`);
    for (const k of ["code", "detail", "constraint", "table", "column"]) if (e[k]) console.log(`  ${k.padEnd(10)} : ${e[k]}`);
  } finally {
    await pool.query("ROLLBACK").catch(() => {});
  }
} catch (e: any) {
  console.log(`Check failed: ${e.message}`);
} finally {
  await pool.end();
}
