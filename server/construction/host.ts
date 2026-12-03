/**
 * construction/host.ts — SmartProp as the host of the ConstructWise engine.
 *
 * The engine knows nothing about SmartProp. This file answers its questions: who is calling (SmartProp's own sign-in, plus the
 * person's Construction membership), where files go, how an invitation email is sent, how a live update reaches a screen.
 */
import type { Request, Response, NextFunction } from "express";
import type { EngineHost } from "@constructwise/engine";
import { authenticateJWT, forgetUserActiveState } from "../middleware/auth";
import { emitToUser } from "../ws";
import { escapeHtml, isEmailConfigured, sendPlainEmail } from "../lib/email";
import { constructionState, forgetMembership, membershipFor } from "./access";
import { smartpropFileStore } from "./files";
import { smartpropHandover } from "./handover";

const appUrl = () => (process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

/**
 * Runs for every request that reaches the engine (the engine calls it once per route group, so it must give the same answer each
 * time). SmartProp's own checks run first — valid token, account still active — then Construction's: switched on for this
 * organisation, and the person has a Construction role. The role on req.user becomes the CONSTRUCTION role.
 */
async function authenticate(req: Request, res: Response, next: NextFunction) {
  await new Promise<void>((resolve) => authenticateJWT(req, res, () => resolve()));
  if (res.headersSent) return;
  const u = req.user as any;
  if (!u) return; // authenticateJWT answered already
  if (u.role === "platform_admin") return res.status(403).json({ message: "Open an organisation's account to use Construction." });
  const state = await constructionState(u.organizationId);
  if (!state.enabled) {
    if (state.reason === "subscription") return res.status(402).json({ message: "Your subscription is inactive. Please update your billing details to continue.", code: "SUBSCRIPTION_INACTIVE" });
    return res.status(404).json({ message: "Construction is not switched on for your organisation.", code: "CONSTRUCTION_OFF" });
  }
  const m = await membershipFor(u.id, u.organizationId, u.role);
  if (!m.role || !m.active || m.organizationId !== u.organizationId) {
    return res.status(403).json({ message: "Your account does not have access to Construction. Ask an administrator to add you." });
  }
  req.user = { ...u, role: m.role, smartpropRole: u.role } as any;
  next();
}

export const smartpropHost: EngineHost = {
  name: "smartprop",
  authenticate,
  files: smartpropFileStore,

  async sendInviteEmail(to, o) {
    if (!isEmailConfigured()) return { sent: false };
    try {
      await sendPlainEmail({
        to,
        subject: `${o.inviter} invited you to ${o.orgName} on SmartProp Construction`,
        html: `<div style="font-family:Arial,sans-serif;line-height:1.6;max-width:560px;margin:0 auto">
          <h2 style="color:#047857">You have been invited</h2>
          <p><strong>${escapeHtml(o.inviter)}</strong> invited you to follow and take part in construction work at <strong>${escapeHtml(o.orgName)}</strong>, as <strong>${escapeHtml(o.role)}</strong>.</p>
          <p style="text-align:center;margin:28px 0"><a href="${o.link}" style="display:inline-block;padding:14px 32px;background:#059669;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold">Set up my account</a></p>
          <p style="color:#6b7280;font-size:13px">This invitation expires in 7 days. If the button does not work, copy this link into your browser:<br>${escapeHtml(o.link)}</p></div>`,
        text: `${o.inviter} invited you to ${o.orgName} as ${o.role}. Set up your account: ${o.link} (valid for 7 days)`,
      });
      return { sent: true };
    } catch { return { sent: false }; }
  },

  originOf: (req) => process.env.APP_URL ? appUrl() : `${req.protocol}://${req.get("host")}`,
  inviteUrl: (_req, token) => `${appUrl()}/construction/accept/${token}`,

  onAccessChanged(userId) { forgetMembership(userId); forgetUserActiveState(userId); },

  /** Only a signal travels; screens re-read through the permission-checked endpoints. No audience = no message. */
  publish(channel, _event, audience) {
    if (!audience?.length) return;
    for (const id of new Set(audience)) emitToUser(id, "construction:changed", { channel });
  },

  capabilities: {
    orgNameReadOnly: true,        // the company's name belongs to the SmartProp account
    emailsGloballyUnique: true,   // SmartProp logs in by email alone, so an address belongs to one organisation
    handover: smartpropHandover,  // a finished building becomes a managed property, units included
  },
};
