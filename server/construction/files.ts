/**
 * construction/files.ts — where Construction keeps uploaded files inside SmartProp.
 *
 * Uses the same object storage as the rest of SmartProp when it is configured (S3_* / AWS_* variables, incl. Cloudflare R2),
 * otherwise a private folder on disk. Either way the files are NOT in the public /uploads folder: every download goes through
 * the engine's permission check.
 */
import { promises as fs, createReadStream } from "fs";
import path from "path";
import { randomUUID, createHash } from "crypto";
import { Readable } from "stream";
import type { FileStore } from "@constructwise/engine";

const cfg = () => ({
  accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "",
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "",
  bucket: process.env.S3_BUCKET || process.env.AWS_S3_BUCKET || "",
  region: process.env.S3_REGION || process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.S3_ENDPOINT || "",
});
const cloud = () => { const c = cfg(); return !!(c.accessKeyId && c.secretAccessKey && c.bucket); };

const extOf = (name: string) => (name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

let s3: any = null;
async function client() {
  if (s3) return s3;
  const sdk = await import("@aws-sdk/client-s3");
  const c = cfg();
  s3 = { sdk, c: new sdk.S3Client({ region: c.region, credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey }, ...(c.endpoint ? { endpoint: c.endpoint } : {}) }) };
  return s3;
}

const diskRoot = () => path.resolve(process.env.CONSTRUCTION_UPLOAD_DIR || path.join(process.cwd(), "private-uploads", "construction"));
const diskPath = (key: string) => {
  const full = path.resolve(diskRoot(), key);
  if (!full.startsWith(diskRoot() + path.sep)) throw new Error("bad storage key");
  return full;
};

export const smartpropFileStore: FileStore = {
  async save(orgId, projectId, name, buf) {
    const key = `${orgId}/${projectId}/${randomUUID()}.${extOf(name)}`;
    const sha256 = createHash("sha256").update(buf).digest("hex");
    if (cloud()) {
      const { sdk, c } = await client();
      await c.send(new sdk.PutObjectCommand({ Bucket: cfg().bucket, Key: `construction/${key}`, Body: buf }));
    } else {
      const full = diskPath(key);
      await fs.mkdir(path.dirname(full), { recursive: true });
      await fs.writeFile(full, buf, { flag: "wx" });
    }
    return { key, sha256 };
  },
  open(key) {
    if (!cloud()) return createReadStream(diskPath(key));
    // The engine wants a stream straight away; the object is fetched when the first byte is asked for.
    const out = new Readable({ read() {} });
    client().then(async ({ sdk, c }) => {
      const r = await c.send(new sdk.GetObjectCommand({ Bucket: cfg().bucket, Key: `construction/${key}` }));
      (r.Body as Readable).on("data", (d: Buffer) => out.push(d)).on("end", () => out.push(null)).on("error", (e: Error) => out.destroy(e));
    }).catch((e) => out.destroy(e));
    return out;
  },
  async remove(key) {
    if (cloud()) {
      const { sdk, c } = await client();
      await c.send(new sdk.DeleteObjectCommand({ Bucket: cfg().bucket, Key: `construction/${key}` }));
    } else {
      await fs.rm(diskPath(key), { force: true });
    }
  },
};
