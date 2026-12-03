/**
 * active-projects.ts — the unfinished side of the demo company: Karen Villas (under construction, mid-programme, with open
 * issues in every area) and Westlands Office Annex (still tendering). Same API-only approach and same `api` prefix as
 * completed-projects.ts, so it loads into the standalone app and into SmartProp alike.
 */
import type { DemoDeps, DemoWho } from "./completed-projects";

export async function seedActiveProjects(d: DemoDeps & { client: DemoWho }) {
  const { api, call, day, sitePng, samplePdf, step, client } = d;
  const { admin, pm, qs, engineer, architect, worker, sub } = d.people;
  const A = call(admin), PM = call(pm), QS = call(qs), ENG = call(engineer), WK = call(worker), CL = call(client), SUBC = call(sub), ARC = call(architect);
  type Who = DemoWho;
  // ── Project 1: Karen Villas, well under way ───────────────────────────────────
  step("Project 1 — Karen Villas Block A (residential, under construction)");
  const p1 = await PM.post(`${api}/projects`, {
    name: "Karen Villas — Block A", projectType: "residential", county: "Nairobi", siteAddress: "Ndege Road, Karen", clientName: "Mwangi Family", clientUserId: client.id,
    contractValue: 48_000_000, budget: 41_000_000, plannedStart: day(-150), plannedEnd: day(190), projectManagerId: pm.id, priority: "high",
    description: "Six 4-bedroom maisonettes on a gated plot, with a shared clubhouse. Reinforced concrete frame with masonry infill.",
  });
  const P = p1.id as number;
  for (const u of [engineer, qs, architect, worker, sub, client]) await PM.post(`${api}/projects/${P}/members`, { userId: u.id });
  await PM.patch(`${api}/projects/${P}`, { status: "active", actualStart: day(-146) });
  step("Karen Villas unit schedule (planned: six maisonettes and the clubhouse)");
  await A.post(`${api}/projects/${P}/units/bulk`, { prefix: "V", floorFrom: 1, floorTo: 1, perFloor: 6, unitType: "maisonette", bedrooms: 4, sizeSqm: 230, targetRent: 185_000 });
  await A.post(`${api}/projects/${P}/units`, { label: "Clubhouse", unitType: "other", floor: "Ground", sizeSqm: 310, targetRent: 120_000 });

  step("Programme: phases, tasks and dependencies");
  const phases = (await PM.get(`${api}/projects/${P}/phases`)).phases as any[];
  const ph = (i: number) => phases[Math.min(i, phases.length - 1)].id as number;
  type T = { name: string; phase: number; s: number; e: number; status: string; progress: number; who?: Who; deps?: number[]; milestone?: boolean; priority?: string };
  const plan: T[] = [
    { name: "Site clearance and hoarding", phase: 0, s: -146, e: -136, status: "done", progress: 100, who: worker },
    { name: "Mobilise plant and site office", phase: 0, s: -140, e: -132, status: "done", progress: 100, who: worker, deps: [0] },
    { name: "Setting out and benchmark survey", phase: 1, s: -130, e: -124, status: "done", progress: 100, who: engineer, deps: [1] },
    { name: "Bulk excavation", phase: 1, s: -123, e: -105, status: "done", progress: 100, who: worker, deps: [2] },
    { name: "Foundation footings and strip", phase: 1, s: -104, e: -80, status: "done", progress: 100, who: engineer, deps: [3] },
    { name: "Foundations complete — NCA inspection", phase: 1, s: -78, e: -78, status: "done", progress: 100, who: pm, deps: [4], milestone: true },
    { name: "Ground floor columns and walls", phase: 2, s: -76, e: -50, status: "done", progress: 100, who: worker, deps: [5] },
    { name: "First floor slab — formwork and rebar", phase: 2, s: -48, e: -22, status: "done", progress: 100, who: engineer, deps: [6], priority: "high" },
    { name: "First floor slab — concrete pour", phase: 2, s: -20, e: -12, status: "in_review", progress: 90, who: engineer, deps: [7], priority: "urgent" },
    { name: "First floor blockwork", phase: 2, s: -14, e: 12, status: "in_progress", progress: 45, who: worker, deps: [8] },
    { name: "Roof structure and trusses", phase: 3, s: 8, e: 40, status: "todo", progress: 0, who: engineer, deps: [9] },
    { name: "Roof covering and watertight", phase: 3, s: 42, e: 62, status: "todo", progress: 0, who: engineer, deps: [10] },
    { name: "Electrical first-fix (conduits)", phase: 4, s: -6, e: 24, status: "in_progress", progress: 30, who: sub, deps: [8] },
    { name: "Plumbing first-fix", phase: 4, s: 14, e: 40, status: "todo", progress: 0, who: worker, deps: [9] },
    { name: "Plastering and screeding", phase: 5, s: 64, e: 100, status: "todo", progress: 0, who: worker, deps: [11, 12, 13] },
    { name: "Tiling, joinery and painting", phase: 5, s: 101, e: 168, status: "todo", progress: 0, who: worker, deps: [14] },
    { name: "External works and landscaping", phase: 6, s: 110, e: 176, status: "todo", progress: 0, who: worker, deps: [14] },
    { name: "Snagging and defects walk-through", phase: 7, s: 177, e: 184, status: "todo", progress: 0, who: engineer, deps: [15, 16] },
    { name: "Practical completion handover", phase: 7, s: 190, e: 190, status: "todo", progress: 0, who: pm, deps: [17], milestone: true },
  ];
  const tid: number[] = [];
  for (const t of plan) {
    const r = await PM.post(`${api}/projects/${P}/tasks`, {
      name: t.name, phaseId: ph(t.phase), plannedStart: day(t.s), plannedEnd: day(t.e), status: t.status, progress: t.progress, assigneeId: t.who?.id ?? null,
      isMilestone: !!t.milestone, priority: t.priority ?? "medium", estimatedHours: Math.max(8, (t.e - t.s) * 8),
      ...(t.status !== "todo" ? { actualStart: day(Math.min(t.s, 0)) } : {}), ...(t.status === "done" ? { actualEnd: day(t.e) } : {}),
    });
    tid.push(r.id);
  }
  for (let i = 0; i < plan.length; i++) for (const d of plan[i].deps ?? []) await PM.post(`${api}/tasks/${tid[i]}/dependencies`, { predecessorId: tid[d] });
  await WK.post(`${api}/tasks/${tid[9]}/comments`, { body: "Blockwork is at the east gable. Waiting on 200 more blocks, Devki delivery promised Thursday." });
  await ENG.post(`${api}/tasks/${tid[8]}/comments`, { body: "Pour finished at 4pm. Cubes taken for 7 and 28 day tests." });

  step("Risk register");
  for (const r of [
    { title: "Steel price increase before slab 2 order", category: "cost", likelihood: 4, impact: 4, status: "mitigating", mitigation: "Lock price with Devki for the second-floor reinforcement; place the order this month.", description: "Reinforcement prices have moved twice this quarter." },
    { title: "Long rains delay roof and external works", category: "weather", likelihood: 3, impact: 3, status: "open", mitigation: "Bring roof structure forward; keep tarpaulins and dewatering pump on site.", description: "Roof structure is programmed to start as the October–December rains build." },
    { title: "Scaffold collapse during slab pour", category: "safety", likelihood: 2, impact: 5, status: "open", mitigation: "Third-party scaffold inspection before every pour; daily tag check by the foreman.", description: "Working at height on the first floor slab edge." },
    { title: "Late electrical shop drawings", category: "schedule", likelihood: 3, impact: 2, status: "closed", mitigation: "Drawings received and signed off.", description: "Held up electrical first-fix by a week." },
  ]) await PM.post(`${api}/projects/${P}/risks`, { ...r, ownerId: pm.id });

  step("Suppliers");
  const sup = async (name: string, category: string, kraPin: string, terms: number, phone: string) =>
    (await QS.post(`${api}/suppliers`, { name, category, kraPin, paymentTermsDays: terms, phone, email: `accounts@${name.toLowerCase().replace(/[^a-z]+/g, "")}.example` })).id as number;
  const sCement = await sup("Bamburi Cement Dealers", "materials", "P051111111A", 30, "0711 222 333");
  const sSteel = await sup("Devki Steel Stockists", "materials", "P052222222B", 30, "0722 333 444");
  const sPlant = await sup("Nairobi Plant & Scaffold Hire", "plant", "P053333333C", 14, "0733 444 555");

  step("Bill of quantities and budget");
  await QS.post(`${api}/projects/${P}/boq/bulk`, { items: [
    { section: "Bill 1 – Preliminaries", itemNo: "1.1", description: "Site establishment, hoarding and site office", unit: "sum", quantity: 1, rate: 2_400_000 },
    { section: "Bill 1 – Preliminaries", itemNo: "1.2", description: "Insurances, NCA levy and statutory fees", unit: "sum", quantity: 1, rate: 1_100_000 },
    { section: "Bill 2 – Substructure", itemNo: "2.1", description: "Excavate to reduce levels and trenches", unit: "m3", quantity: 1800, rate: 950 },
    { section: "Bill 2 – Substructure", itemNo: "2.2", description: "Hardcore filling, compacted in layers", unit: "m3", quantity: 600, rate: 2400 },
    { section: "Bill 2 – Substructure", itemNo: "2.3", description: "Reinforced concrete C25 in foundations", unit: "m3", quantity: 420, rate: 16_500 },
    { section: "Bill 2 – Substructure", itemNo: "2.4", description: "High yield reinforcement to foundations", unit: "kg", quantity: 38_000, rate: 165 },
    { section: "Bill 3 – Superstructure", itemNo: "3.1", description: "Walling in 200mm machine-cut blocks", unit: "m2", quantity: 2600, rate: 2100 },
    { section: "Bill 3 – Superstructure", itemNo: "3.2", description: "Reinforced concrete C25 in suspended slabs", unit: "m3", quantity: 380, rate: 17_000 },
    { section: "Bill 3 – Superstructure", itemNo: "3.3", description: "High yield reinforcement to slabs and columns", unit: "kg", quantity: 42_000, rate: 165 },
    { section: "Bill 3 – Superstructure", itemNo: "3.4", description: "Roof structure and box-profile covering", unit: "m2", quantity: 780, rate: 6800 },
    { section: "Bill 4 – Services", itemNo: "4.1", description: "Plumbing and drainage installation", unit: "sum", quantity: 1, rate: 2_350_000 },
    { section: "Bill 4 – Services", itemNo: "4.2", description: "Electrical installation", unit: "sum", quantity: 1, rate: 1_646_000 },
  ] });
  await QS.put(`${api}/projects/${P}/budget`, { lines: [
    { category: "materials", amount: 24_500_000 }, { category: "labour", amount: 6_000_000 }, { category: "subcontractors", amount: 4_200_000 }, { category: "plant", amount: 2_100_000 },
    { category: "preliminaries", amount: 1_800_000 }, { category: "professional_fees", amount: 900_000 }, { category: "permits_levies", amount: 500_000 }, { category: "contingency", amount: 1_000_000 },
  ] });
  const boq = (await QS.get(`${api}/projects/${P}/boq`)).items as any[];
  const item = (no: string) => boq.find((i) => i.itemNo === no);

  step("Purchase orders, deliveries and invoices (maker/checker followed)");
  const makePo = async (supplierId: number, title: string, category: string, items: any[], approve = true) => {
    const po = await QS.post(`${api}/projects/${P}/purchase-orders`, { supplierId, title, category, orderDate: day(-40), expectedDate: day(-30), items });
    await QS.post(`${api}/purchase-orders/${po.id}/submit`);
    if (approve) await PM.post(`${api}/purchase-orders/${po.id}/approve`);
    return po.id as number;
  };
  const poCement = await makePo(sCement, "Cement and sand — slab 1", "materials", [
    { description: "Bamburi Nguvu 42.5N cement", unit: "bag", quantity: 1500, unitPrice: 780 }, { description: "Washed river sand", unit: "trip", quantity: 20, unitPrice: 18_000 }]);
  const poSteel = await makePo(sSteel, "Reinforcement steel — first floor slab", "materials", [
    { description: "Y12 deformed bars", unit: "kg", quantity: 9000, unitPrice: 158 }, { description: "Y16 deformed bars", unit: "kg", quantity: 6000, unitPrice: 158 }, { description: "Binding wire", unit: "kg", quantity: 200, unitPrice: 210 }]);
  await makePo(sPlant, "Slab scaffolding hire — 8 weeks", "plant", [{ description: "Scaffold system, per week", unit: "week", quantity: 8, unitPrice: 85_000 }], false); // left awaiting approval
  const cementPo = await QS.get(`${api}/purchase-orders/${poCement}`);
  await WK.post(`${api}/purchase-orders/${poCement}/receive`, { items: cementPo.items.map((i: any) => ({ poItemId: i.id, quantity: i.quantity })) });
  const steelPo = await QS.get(`${api}/purchase-orders/${poSteel}`);
  await WK.post(`${api}/purchase-orders/${poSteel}/receive`, { items: steelPo.items.filter((i: any) => i.description.startsWith("Y12") || i.description.startsWith("Binding")).map((i: any) => ({ poItemId: i.id, quantity: i.quantity })) });

  const inv1 = await QS.post(`${api}/projects/${P}/invoices`, { supplierId: sCement, poId: poCement, invoiceNo: "BCD-20931", invoiceDate: day(-36), dueDate: day(-6), amount: 1_700_000, vatAmount: 234_483, category: "materials", description: "Cement and sand, delivery notes 4417–4429" });
  await PM.post(`${api}/invoices/${inv1.id}/status`, { status: "approved" });
  const inv2 = await QS.post(`${api}/projects/${P}/invoices`, { supplierId: sSteel, poId: poSteel, invoiceNo: "DSS-8812", invoiceDate: day(-30), dueDate: day(-12), amount: 1_650_000, vatAmount: 227_586, category: "materials", description: "Y12 bars and binding wire as delivered" });
  await PM.post(`${api}/invoices/${inv2.id}/status`, { status: "approved" }); // approved, unpaid and overdue — shows in the alerts
  await QS.post(`${api}/projects/${P}/invoices`, { supplierId: sPlant, invoiceNo: "NPS-3304", invoiceDate: day(-3), dueDate: day(11), amount: 232_000, vatAmount: 32_000, category: "plant", description: "Mobile concrete pump, one pour" }); // still pending approval

  step("Payments in and out");
  await QS.post(`${api}/projects/${P}/payments`, { direction: "out", invoiceId: inv1.id, amount: 1_700_000, method: "bank", reference: "RTGS-0418772", paidOn: day(-8) });
  await QS.post(`${api}/projects/${P}/payments`, { direction: "out", payee: "Casual labour — week 48 payroll", category: "labour", amount: 186_000, method: "mpesa", reference: "SLK7A9B2CD", paidOn: day(-2), notes: "Paid by M-Pesa bulk to 31 workers" });
  await QS.post(`${api}/projects/${P}/payments`, { direction: "out", payee: "Fuel for site generator", category: "plant", amount: 18_500, method: "cash", paidOn: day(-1) });

  step("Valuation 1 certified, valuation 2 in progress");
  const c1 = await QS.post(`${api}/projects/${P}/certificates`, { periodEnd: day(-45) });
  await QS.put(`${api}/certificates/${c1.id}/lines`, { lines: [
    { boqItemId: item("1.1").id, cumulativeQty: 1 }, { boqItemId: item("1.2").id, cumulativeQty: 1 }, { boqItemId: item("2.1").id, cumulativeQty: 1800 },
    { boqItemId: item("2.2").id, cumulativeQty: 600 }, { boqItemId: item("2.3").id, cumulativeQty: 420 }, { boqItemId: item("2.4").id, cumulativeQty: 38_000 }] });
  await QS.post(`${api}/certificates/${c1.id}/submit`);
  await PM.post(`${api}/certificates/${c1.id}/certify`);
  await QS.post(`${api}/projects/${P}/payments`, { direction: "in", certificateId: c1.id, amount: 15_000_000, method: "bank", reference: "KCB-IN-558120", paidOn: day(-30), payee: "Mwangi Family" });
  const c2 = await QS.post(`${api}/projects/${P}/certificates`, { periodEnd: day(-1), materialsOnSite: 1_250_000 });
  await QS.put(`${api}/certificates/${c2.id}/lines`, { lines: [
    { boqItemId: item("3.1").id, cumulativeQty: 1100 }, { boqItemId: item("3.2").id, cumulativeQty: 190 }, { boqItemId: item("3.3").id, cumulativeQty: 21_000 }, { boqItemId: item("4.2").id, cumulativeQty: 0.2 }] });

  step("Variations");
  const v1 = await QS.post(`${api}/projects/${P}/variations`, { title: "Additional retaining wall at rear boundary", description: "Instructed by the architect after the soil report: 24m of retaining wall, 2.4m high.", amount: 1_850_000, daysExtension: 14 });
  await PM.post(`${api}/variations/${v1.id}/decide`, { decision: "approved" });
  const v2 = await QS.post(`${api}/projects/${P}/variations`, { title: "Upgrade kitchen worktops to granite", description: "Client request, all six units.", amount: 640_000, daysExtension: 0 });
  await QS.post(`${api}/variations/${v2.id}/send-to-client`); // waiting for the client's decision in the portal

  step("Daily logs, deliveries, inspections and snags");
  const logs = [
    { off: -9, weather: "sunny", summary: "Slab 1 formwork complete on gridlines A–D. Rebar delivery received and offloaded.", labour: [["mason", 8], ["carpenter", 14], ["steel_fixer", 12], ["labourer", 20]] },
    { off: -8, weather: "cloudy", summary: "Rebar fixing on gridlines A–D. Cover blocks checked by the engineer.", labour: [["steel_fixer", 16], ["carpenter", 6], ["labourer", 18]] },
    { off: -7, weather: "light_rain", workHoursLost: 3, summary: "Rain stopped work from 1pm. Rebar covered with tarpaulins.", issues: "Three hours lost to rain; dewatering pump used on east trench.", labour: [["steel_fixer", 16], ["labourer", 12]] },
    { off: -6, weather: "sunny", summary: "Rebar inspection by the engineer — two bars to be lapped longer at grid C3. Corrected the same day.", labour: [["steel_fixer", 16], ["supervisor", 2], ["labourer", 15]] },
    { off: -5, weather: "sunny", summary: "Concrete pour for slab 1, 112 m³ placed. Cubes taken.", safetyNotes: "Toolbox talk on working at height and pump hose handling.", toolboxTalk: true, labour: [["concrete_hand", 24], ["mason", 6], ["supervisor", 2]] },
    { off: -4, weather: "sunny", summary: "Curing slab with water and hessian. Started setting out for first floor blockwork.", labour: [["mason", 10], ["labourer", 14]] },
    { off: -3, weather: "cloudy", summary: "Blockwork started at the east gable. Electrical conduits being chased in by Kimani Electricals.", labour: [["mason", 14], ["electrician", 4], ["labourer", 16]] },
    { off: -2, weather: "windy", summary: "Blockwork to 1.2m on blocks A–C. Block supply running low.", issues: "Waiting on 200 more blocks.", labour: [["mason", 14], ["electrician", 4], ["labourer", 14]] },
    { off: -1, weather: "sunny", summary: "Blockwork to 1.8m. Delivery of Y12 bars signed for.", incidents: 0, labour: [["mason", 16], ["electrician", 4], ["labourer", 12]] },
    { off: 0, weather: "sunny", summary: "Blockwork continuing on the east and north elevations.", labour: [["mason", 16], ["labourer", 12]] },
  ] as any[];
  const logIds: number[] = [];
  for (const l of logs) {
    const r = await WK.post(`${api}/projects/${P}/daily-logs`, {
      logDate: day(l.off), weather: l.weather, workHoursLost: l.workHoursLost ?? 0, summary: l.summary, issues: l.issues, safetyNotes: l.safetyNotes, toolboxTalk: !!l.toolboxTalk, incidents: l.incidents ?? 0,
      labour: l.labour.map(([trade, headcount]: [string, number]) => ({ trade, headcount, hours: 8 })), equipment: [{ name: "Tower crane", quantity: 1, hours: 8, status: "working" }, { name: "Concrete mixer", quantity: 2, hours: 6, status: l.off === -7 ? "idle" : "working" }],
    });
    logIds.push(r.id);
    if ([-9, -6, -3].includes(l.off)) await WK.upload(`${api}/projects/${P}/attachments`, { entityType: "daily_log", entityId: String(r.id), caption: l.summary.split(".")[0] }, { buffer: sitePng(1 + (logIds.length % 3)), name: `site-${logIds.length}.png` });
    if (l.off < 0) await WK.post(`${api}/daily-logs/${r.id}/submit`);
    if (l.off < -3) await PM.post(`${api}/daily-logs/${r.id}/review`);
  }
  for (const i of [4, 6, 8]) await PM.upload(`${api}/projects/${P}/attachments`, { entityType: "daily_log", entityId: String(logIds[i]), shareWithClient: "true", caption: ["Slab pour in progress", "Blockwork at the east gable", "First floor blockwork rising"][[4, 6, 8].indexOf(i)] }, { buffer: sitePng(2 + [4, 6, 8].indexOf(i)), name: `progress-${i}.png` });

  await WK.post(`${api}/projects/${P}/deliveries`, { deliveryDate: day(-9), supplierName: "Devki Steel Stockists", item: "Y12 deformed bars", quantity: 5000, unit: "kg", deliveryNoteNo: "DN-22841", condition: "ok" });
  await WK.post(`${api}/projects/${P}/deliveries`, { deliveryDate: day(-5), supplierName: "Bamburi Cement Dealers", item: "Cement 42.5N", quantity: 400, unit: "bag", deliveryNoteNo: "DN-4429", condition: "short", notes: "Ordered 450 bags. 50 bags short, supplier to deliver tomorrow." });
  await WK.post(`${api}/projects/${P}/deliveries`, { deliveryDate: day(-1), supplierName: "Mlolongo Quarries", item: "Machine-cut blocks 200mm", quantity: 1200, unit: "pc", deliveryNoteNo: "MQ-7710", condition: "damaged", notes: "About 40 blocks cracked on offloading." });

  await PM.post(`${api}/projects/${P}/inspections`, { inspectionType: "nca", title: "Foundation inspection", inspector: "NCA site inspector", referenceNo: "NCA/INS/2290", scheduledDate: day(-80), completedDate: day(-78), status: "passed", findings: "Foundation depth and reinforcement as per drawings." });
  await ENG.post(`${api}/projects/${P}/inspections`, { inspectionType: "structural", title: "Slab 1 reinforcement check", scheduledDate: day(-6), completedDate: day(-6), status: "passed_with_conditions", findings: "Lap lengths at C3 to be extended before pour. Done and re-checked." }).catch(() => PM.post(`${api}/projects/${P}/inspections`, { inspectionType: "structural", title: "Slab 1 reinforcement check", scheduledDate: day(-6), completedDate: day(-6), status: "passed_with_conditions", findings: "Lap lengths at C3 to be extended before pour. Done and re-checked." }));
  await PM.post(`${api}/projects/${P}/inspections`, { inspectionType: "osh", title: "OSH work-place registration inspection", inspector: "DOSHS Nairobi", scheduledDate: day(5), status: "scheduled" });
  await PM.post(`${api}/projects/${P}/inspections`, { inspectionType: "county", title: "County building inspection — superstructure", scheduledDate: day(-10), completedDate: day(-10), status: "failed", findings: "Hoarding signage and site safety notice missing. Re-inspection required." });

  const snag = (who: ReturnType<typeof call>, b: any) => who.post(`${api}/projects/${P}/snags`, b);
  const s1 = await snag(ENG, { title: "Honeycombing at column C3, ground floor", severity: "major", location: "Ground floor, gridline C3", description: "Visible voids at the base of the column. Needs cutting back and repair mortar.", assigneeId: worker.id, dueDate: day(4) });
  await snag(ENG, { title: "Conduit not secured at stair core", severity: "minor", location: "Stair core, first floor", assigneeId: sub.id, dueDate: day(7) });
  await snag(PM, { title: "No guard rail on slab edge, east side", severity: "critical", location: "First floor slab, east edge", description: "Safety issue: edge protection missing where blockwork has not yet started.", assigneeId: worker.id, dueDate: day(-1) });
  const s4 = await snag(ARC, { title: "Window opening 40mm too narrow, bedroom 2", severity: "major", location: "Unit 3, bedroom 2", assigneeId: worker.id, dueDate: day(10) });
  const s5 = await snag(ENG, { title: "Hoarding paint peeling", severity: "minor", location: "Gate side", status: "closed" });
  await WK.patch(`${api}/snags/${s1.id}`, { status: "in_progress" });
  await WK.patch(`${api}/snags/${s4.id}`, { status: "ready_for_check" });
  await PM.patch(`${api}/snags/${s5.id}`, { status: "closed" });

  step("Documents (one approved and shared with the client)");
  const doc = async (who: ReturnType<typeof call>, title: string, category: string, reference: string, description: string) =>
    (await who.upload(`${api}/projects/${P}/documents`, { title, category, reference, description }, { buffer: samplePdf(title), name: `${reference || title}.pdf`.replace(/\s+/g, "-") })).id as number;
  const dPlan = await doc(ARC, "Architectural drawings — ground floor plan", "drawing", "A-101", "Issued for construction, revision C.");
  const dStruct = await doc(ENG, "Structural design report", "report", "S-REP-01", "Foundation and slab design calculations.");
  const dPermit = await doc(PM, "County building permit", "permit", "NCC/BP/2026/0418", "Approved building plans and permit.");
  const dContract = await doc(PM, "Main contract agreement", "contract", "CW-KV-001", "Signed contract, JBC conditions.");
  await ARC.patch(`${api}/documents/${dPlan}`, { status: "for_review" });
  await PM.patch(`${api}/documents/${dPermit}`, { status: "for_review" });
  await PM.patch(`${api}/documents/${dPlan}`, { status: "approved" });
  await A.patch(`${api}/documents/${dPermit}`, { status: "approved" });
  await PM.patch(`${api}/documents/${dPlan}`, { visibility: "client" });
  await PM.patch(`${api}/documents/${dPermit}`, { visibility: "client" });
  await ENG.patch(`${api}/documents/${dStruct}`, { status: "for_review" });
  void dContract;

  step("Messages");
  await WK.post(`${api}/projects/${P}/messages`, { channel: "team", body: "Blocks running low on site. Need 200 more by Thursday or the mason gang stands idle." });
  await PM.post(`${api}/projects/${P}/messages`, { channel: "team", body: "Noted. I've asked the supplier to deliver Wednesday afternoon. Peter, please sign off the scaffold tags before the next pour." });
  await ENG.post(`${api}/projects/${P}/messages`, { channel: "team", body: "Scaffold tags checked today, all green. Cubes from the last pour go for 7-day testing on Friday." });
  await CL.post(`${api}/projects/${P}/messages`, { channel: "client", body: "Good morning. Could we see photos of the first floor once the slab is done? Also, when do you expect the roof to start?" });
  await PM.post(`${api}/projects/${P}/messages`, { channel: "client", body: "Good morning Mr Mwangi. The slab was poured last week and I've shared the photos in your Progress tab. Roof structure starts in about three weeks." });

  // ── Project 2: an office annex still being planned ───────────────────────────
  step("Project 2 — Westlands Office Annex (commercial, planning)");
  const p2 = await PM.post(`${api}/projects`, { name: "Westlands Office Annex", projectType: "commercial", county: "Nairobi", siteAddress: "Waiyaki Way, Westlands", clientName: "Savannah Holdings", contractValue: 220_000_000, budget: 188_000_000, plannedStart: day(35), plannedEnd: day(520), projectManagerId: pm.id, priority: "medium", description: "Five-storey office annex with two basement parking levels." });
  for (const u of [engineer, qs, architect]) await PM.post(`${api}/projects/${p2.id}/members`, { userId: u.id });
  await PM.patch(`${api}/projects/${p2.id}`, { status: "tendering" });
  await PM.post(`${api}/projects/${p2.id}/risks`, { title: "Basement dewatering — high water table", category: "environmental", likelihood: 4, impact: 4, status: "open", mitigation: "Commission a hydrogeological report before pricing the basement.", ownerId: pm.id });
  const p2phases = (await PM.get(`${api}/projects/${p2.id}/phases`)).phases as any[];
  await PM.post(`${api}/projects/${p2.id}/tasks`, { name: "Submit building plans to the county", phaseId: p2phases[0]?.id, plannedStart: day(5), plannedEnd: day(20), assigneeId: architect.id, priority: "high" });
  await PM.post(`${api}/projects/${p2.id}/tasks`, { name: "Geotechnical investigation", phaseId: p2phases[0]?.id, plannedStart: day(10), plannedEnd: day(30), assigneeId: engineer.id });
  return { karen: P, westlands: p2.id as number };
}
