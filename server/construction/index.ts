/**
 * construction/index.ts — plugs the ConstructWise engine into SmartProp. Called once from routes/index.ts.
 *
 * The engine is installed as a pinned package (vendor/constructwise-engine-<version>.tgz), runs on SmartProp's own database
 * connection and is reached at /api/construction. Its tables (cw_*) come from migrations/constructwise_engine_*.sql.
 */
import type { Express } from "express";
import { createEngineRouter, setEngineDb, setHost } from "@constructwise/engine";
import { db } from "../db";
import { authenticateJWT } from "../middleware/auth";
import { roleGuard } from "../middleware/requireRole";
import { smartpropHost } from "./host";
import { accessRouter, inviteRouter } from "./routes";

let ready = false;

export function registerConstruction(app: Express): void {
  if (!ready) {
    setEngineDb(db);
    setHost(smartpropHost);
    ready = true;
  }
  // Public: the accept-invitation page needs these before anyone has signed in.
  app.use("/api/construction-invite", inviteRouter);
  // Any signed-in person may ask what they can do in Construction (the answer may be "nothing").
  app.use("/api/construction-access", accessRouter);
  // The engine's Settings screen changes a password at /auth/change-password; inside SmartProp that is SmartProp's own endpoint
  // (same body, same password rules, same "sign in again everywhere" effect).
  app.post("/api/construction/auth/change-password", (req, res, next) => { req.url = "/api/auth/change-password"; (app as any).handle(req, res, next); });
  // The engine itself. SmartProp's sign-in and role policy run first (fail-closed, see ROUTE_POLICY); the engine's host then adds
  // the organisation switch and the person's Construction role.
  app.use("/api/construction", authenticateJWT as any, roleGuard("/api/construction") as any, createEngineRouter());
}
