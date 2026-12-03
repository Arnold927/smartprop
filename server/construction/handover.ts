/**
 * construction/handover.ts — what "hand the finished building over to property management" means in SmartProp.
 *
 * The construction engine holds the unit schedule and decides WHEN a project may be handed over (practical completion recorded, units
 * entered, admin only, once). This file is the SmartProp half: it creates the property and its units in one transaction, applying the
 * same rules as the normal "add a property" flow (active subscription, property and unit limits, no duplicate name), and reads the
 * property's open maintenance requests back so they can become defects.
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import type { HandoverCapability } from "@constructwise/engine";
import { db } from "../db";
import { properties, units, users, maintenanceRequests } from "@shared/schema";
import { checkCanAdd } from "../services/plans";

/** An error the engine may show to the person as written: it carries an HTTP status and a message fit for a screen. */
class HandoverError extends Error {
  constructor(public status: number, public publicMessage: string) { super(publicMessage); }
}

// Construction's unit types → SmartProp's.
const UNIT_TYPE: Record<string, "apartment" | "house" | "office" | "retail" | "warehouse" | "other"> = {
  apartment: "apartment", bedsitter: "apartment", studio: "apartment", maisonette: "house", townhouse: "house",
  shop: "retail", office: "office", warehouse: "warehouse", other: "other",
};
const RESIDENTIAL = new Set(["apartment", "house"]);
const SQM_TO_SQFT = 10.7639;
const MAX_RENT = 99_999_999; // units.monthly_rent is numeric(10,2)

export const smartpropHandover: HandoverCapability = {
  async createProperty({ organizationId, userId, name, address, propertyType, units: schedule }) {
    if (!schedule.length) throw new HandoverError(422, "There are no units to hand over.");
    if (!address || !address.trim()) throw new HandoverError(422, "Give the property an address before handing it over.");

    // Property management needs a rent for every unit; say which ones are missing so they can be filled in the schedule.
    const noRent = schedule.filter((u) => u.targetRent == null);
    if (noRent.length) {
      const shown = noRent.slice(0, 6).map((u) => u.label).join(", ");
      throw new HandoverError(422, `${noRent.length} unit${noRent.length === 1 ? " has" : "s have"} no target rent (${shown}${noRent.length > 6 ? "…" : ""}). Set a target rent on each in the unit schedule, then hand over.`);
    }
    const tooBig = schedule.find((u) => (u.targetRent ?? 0) > MAX_RENT);
    if (tooBig) throw new HandoverError(422, `The target rent of ${tooBig.label} is larger than property management can store. Check the figure.`);
    const longFloor = schedule.find((u) => (u.floor ?? "").length > 20);
    if (longFloor) throw new HandoverError(422, `The floor of ${longFloor.label} is too long for property management (20 characters at most).`);

    // The same plan checks as adding a property by hand: an active subscription, room for one more property and for all these units.
    const propertyRoom = await checkCanAdd(organizationId, "maxProperties", 1);
    if (!propertyRoom.ok) throw new HandoverError(propertyRoom.status, propertyRoom.body.message);
    const unitRoom = await checkCanAdd(organizationId, "maxUnits", schedule.length);
    if (!unitRoom.ok) throw new HandoverError(unitRoom.status, unitRoom.body.message);

    const mapped = schedule.map((u) => ({ ...u, smart: UNIT_TYPE[u.unitType] ?? "other" }));
    const hasRes = mapped.some((u) => RESIDENTIAL.has(u.smart)), hasCom = mapped.some((u) => !RESIDENTIAL.has(u.smart));
    // A building that mixes homes and shops is "mixed use" in SmartProp; otherwise follow the project's own type.
    const kind = hasRes && hasCom ? "mixed_use" : hasCom ? "commercial" : propertyType === "commercial" && !hasRes ? "commercial" : "residential";

    // A landlord creating a property owns it, like everywhere else in SmartProp.
    const [me] = await db.select({ role: users.role }).from(users).where(and(eq(users.id, userId), eq(users.organizationId, organizationId))).limit(1);
    if (!me) throw new HandoverError(403, "Your account is not part of this organisation.");

    const [dup] = await db.select({ id: properties.id }).from(properties)
      .where(and(eq(properties.organizationId, organizationId), sql`lower(${properties.name}) = lower(${name})`)).limit(1);
    if (dup) throw new HandoverError(409, `A property called “${name}” already exists in your organisation. Give this one a different name.`);

    const created = await db.transaction(async (tx) => {
      const [p] = await tx.insert(properties).values({
        organizationId, name, address: address.trim(), propertyType: kind, totalUnits: schedule.length,
        ownerId: me.role === "landlord" ? userId : null,
      } as any).returning({ id: properties.id });
      const rows = mapped.map((u) => ({
        organizationId, propertyId: p.id, unitNumber: u.label, floor: u.floor, unitType: u.smart,
        bedrooms: RESIDENTIAL.has(u.smart) ? u.bedrooms : null,
        sqft: u.sizeSqm != null ? Math.round(u.sizeSqm * SQM_TO_SQFT) : null,
        rentBasis: "fixed" as const, monthlyRent: String(u.targetRent), currency: "KES", isOccupied: false,
      }));
      for (let i = 0; i < rows.length; i += 200) await tx.insert(units).values(rows.slice(i, i + 200) as any);
      return p;
    });
    return { propertyId: created.id, unitCount: schedule.length };
  },

  async listMaintenance(organizationId, propertyId) {
    const rows = await db.select({
      id: maintenanceRequests.id, title: maintenanceRequests.title, description: maintenanceRequests.description,
      status: maintenanceRequests.status, createdAt: maintenanceRequests.createdAt, unitNumber: units.unitNumber,
    }).from(maintenanceRequests)
      .innerJoin(units, eq(units.id, maintenanceRequests.unitId))
      .where(and(eq(units.propertyId, propertyId), eq(units.organizationId, organizationId),
        inArray(maintenanceRequests.status, ["pending", "pending_approval", "assigned", "in_progress"])));
    return rows.map((r) => ({
      id: r.id, title: r.title, description: r.description ?? null, location: `Unit ${r.unitNumber}`,
      status: r.status ?? "pending", createdAt: (r.createdAt ?? new Date()).toISOString(),
    }));
  },
};
