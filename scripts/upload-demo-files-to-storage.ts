#!/usr/bin/env tsx
/**
 * scripts/upload-demo-files-to-storage.ts — copies the Construction demo's files (photos, PDFs) from your computer's
 * demo-uploads folder into the object storage (S3 / Cloudflare R2) your live site uses, so they open there too.
 *
 * Files are stored under the same keys the app uses: construction/<companyId>/<projectId>/<random>.<ext>. Nothing else in
 * the bucket is touched, and nothing is deleted. Files already in the bucket are skipped, so it is safe to run again.
 *
 * By default it only LISTS what it would upload. Add --upload to really do it:
 *
 *   npx tsx scripts/upload-demo-files-to-storage.ts                    (list only)
 *   npx tsx scripts/upload-demo-files-to-storage.ts --upload           (upload)
 *   npx tsx scripts/upload-demo-files-to-storage.ts ./some-folder      (use a different folder than ./demo-uploads)
 *
 * Storage settings (S3_* / AWS_* variables) are read from .env, exactly as the app reads them. Do not blank them for this.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env") });

const args = process.argv.slice(2);
const doUpload = args.includes("--upload");
const dir = path.resolve(args.find((a) => !a.startsWith("--")) ?? process.env.CONSTRUCTION_UPLOAD_DIR ?? "demo-uploads");

const cfg = {
  accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "",
  bucket: process.env.S3_BUCKET || process.env.AWS_S3_BUCKET || "",
  region: process.env.S3_REGION || process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT || "",
};
if (!(cfg.accessKeyId && cfg.secretAccessKey && cfg.bucket)) {
  console.error("No storage is configured in .env (S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY / S3_BUCKET). Nothing to upload to.");
  process.exit(1);
}
if (!fs.existsSync(dir)) { console.error(`Folder not found: ${dir}`); process.exit(1); }

// Only files named the way the app names them: <digits>/<digits>/<uuid>.<ext>
const KEY = /^\d+\/\d+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/;
const files: { key: string; full: string; size: number }[] = [];
const skipped: string[] = [];
(function walk(d: string) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, e.name);
    if (e.isDirectory()) { walk(full); continue; }
    const key = path.relative(dir, full).split(path.sep).join("/");
    if (KEY.test(key)) files.push({ key, full, size: fs.statSync(full).size });
    else skipped.push(key);
  }
})(dir);

const total = files.reduce((n, f) => n + f.size, 0);
const host = cfg.endpoint ? new URL(cfg.endpoint).host : "(AWS S3)";
console.log(`\nFolder     : ${dir}`);
console.log(`Storage    : bucket "${cfg.bucket}" at ${host}`);
console.log(`Files      : ${files.length} (${(total / 1024).toFixed(1)} KB in total)`);
if (skipped.length) console.log(`Ignored    : ${skipped.length} file(s) that are not named like Construction files, e.g. ${skipped[0]}`);
if (!files.length) { console.log("\nNothing to upload.\n"); process.exit(0); }
if (!doUpload) {
  console.log("\nThese would be stored as:");
  for (const f of files.slice(0, 5)) console.log(`  construction/${f.key}   (${f.size} B)`);
  if (files.length > 5) console.log(`  … and ${files.length - 5} more`);
  console.log("\nNothing was uploaded. Run again with --upload to upload them.\n");
  process.exit(0);
}

const sdk = await import("@aws-sdk/client-s3");
const client = new sdk.S3Client({
  region: cfg.region,
  credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  ...(cfg.endpoint ? { endpoint: cfg.endpoint } : {}),
  ...(process.env.S3_FORCE_PATH_STYLE === "1" ? { forcePathStyle: true } : {}), // only for testing against a local stand-in
});
const exists = async (Key: string) => {
  try { await client.send(new sdk.HeadObjectCommand({ Bucket: cfg.bucket, Key })); return true; }
  catch (e: any) { if (e?.$metadata?.httpStatusCode === 404 || e?.name === "NotFound") return false; throw e; }
};

let uploaded = 0, already = 0, failed = 0;
console.log("\nUploading…");
for (const f of files) {
  const Key = `construction/${f.key}`;
  try {
    if (await exists(Key)) { already++; continue; }
    await client.send(new sdk.PutObjectCommand({ Bucket: cfg.bucket, Key, Body: fs.readFileSync(f.full) }));
    if (!(await exists(Key))) throw new Error("uploaded but not found afterwards");
    uploaded++;
  } catch (e: any) {
    failed++; console.log(`  FAILED  ${Key}: ${e?.message ?? e}`);
  }
}
console.log(`\nDone. Uploaded ${uploaded}, already there ${already}, failed ${failed}.\n`);
process.exit(failed ? 1 : 0);
