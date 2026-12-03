/**
 * kit.ts — small helpers shared by the demo seeds (standalone `npm run seed` and the SmartProp construction demo seed):
 * date offsets, generated site photos and sample PDFs, and a tiny API caller that checks every response.
 * Nothing here depends on the engine or on a host, so the same file is used in both.
 */
import zlib from "node:zlib";
import supertest from "supertest";

export type Who = { token: string; id: string; email: string; role: string; name: string };

export const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

/**
 * Calls the API as a given person; any unexpected status stops the seed with a readable message.
 * A host may rate-limit (SmartProp allows 300 calls a minute per person); on a 429 the call waits for the window to reopen and tries again.
 */
export const makeCall = (getApp: () => any) => (who: Who) => {
  const app = getApp();
  const check = async (build: () => supertest.Test, expect: number[], what: string) => {
    for (let attempt = 0; ; attempt++) {
      const res = await build().set("Authorization", `Bearer ${who.token}`);
      if (res.status === 429 && attempt < 8) {
        const wait = Math.min(70, Number(res.headers["retry-after"]) || 20);
        await new Promise((r) => setTimeout(r, wait * 1000));
        continue;
      }
      if (!expect.includes(res.status)) throw new Error(`${what}: ${res.status} ${JSON.stringify(res.body).slice(0, 300)}`);
      return res.body;
    }
  };
  return {
    get: (u: string) => check(() => supertest(app).get(u), [200], `GET ${u}`),
    post: (u: string, b: unknown = {}, what = `POST ${u}`, expect = [200, 201]) => check(() => supertest(app).post(u).send(b as object), expect, what),
    put: (u: string, b: unknown = {}) => check(() => supertest(app).put(u).send(b as object), [200], `PUT ${u}`),
    patch: (u: string, b: unknown = {}) => check(() => supertest(app).patch(u).send(b as object), [200], `PATCH ${u}`),
    upload: (u: string, fields: Record<string, string>, file: { buffer: Buffer; name: string }) => check(() => {
      let r = supertest(app).post(u);
      for (const [k, v] of Object.entries(fields)) r = r.field(k, v);
      return r.attach("file", file.buffer, file.name);
    }, [201], `UPLOAD ${u}`),
  };
};

export const makeStep = () => { let n = 0; return (msg: string) => console.log(`  ${String(++n).padStart(2, " ")}. ${msg}`); };

// ── generated images (so photo galleries show something real, not a 1-pixel dot) ─────────────────

const crcTable = (() => { const t: number[] = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf: Buffer) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
/** A simple illustrated "site" scene: sky gradient, ground, and a building frame of the given storeys. */
export function sitePng(storeys: number, w = 480, h = 320): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      let r: number, g: number, b: number;
      const groundY = Math.floor(h * 0.78);
      if (y >= groundY) { r = 156 - (y - groundY); g = 120 - (y - groundY); b = 78; }
      else { const t = y / groundY; r = 120 + 90 * t; g = 170 + 55 * t; b = 225 - 20 * t; }
      const bx0 = Math.floor(w * 0.3), bx1 = Math.floor(w * 0.72), floorH = 40, top = groundY - storeys * floorH;
      if (x >= bx0 && x <= bx1 && y >= top && y < groundY) {
        const fy = (groundY - y) % floorH, fx = (x - bx0) % 52;
        const frame = fy < 5 || fx < 5 || x > bx1 - 5;
        [r, g, b] = frame ? [178, 178, 172] : [205 - (y % 7), 205, 200];
      }
      if (x > w * 0.78 && x < w * 0.8 && y > h * 0.12 && y < groundY) [r, g, b] = [240, 160, 40]; // crane mast
      if (y > h * 0.12 && y < h * 0.14 && x > w * 0.55 && x < w * 0.95) [r, g, b] = [240, 160, 40]; // crane jib
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

/** A small but valid single-page PDF that carries some text, so "Open" shows a real document. */
export function samplePdf(title: string): Buffer {
  const esc = (s: string) => s.replace(/[()\\]/g, "\\$&");
  const stream = `BT /F1 20 Tf 60 740 Td (${esc(title)}) Tj 0 -30 Td /F1 11 Tf (Sample document generated by the ConstructWise demo seed.) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n"; const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
