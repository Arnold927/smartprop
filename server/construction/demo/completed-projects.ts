/**
 * completed-projects.ts — demo data for two FINISHED projects that are ready to be handed over to property management.
 *
 * Everything goes through the engine's real HTTP API, as the person who would really do it (same approach as server/seed.ts),
 * so the data is always something the application itself would accept. The module is host-neutral: pass `api` = "/api" for the
 * standalone app, or "/api/construction" inside SmartProp, and the same story is told in both.
 *
 *   A. Kileleshwa Heights   — residential block, 28 units, practical completion ~5 months ago, defects period nearly over,
 *                             every snag closed, practical-completion retention released.
 *   B. Upperhill Commercial Centre — shops, offices, a rooftop restaurant, parking and storage, 26 units, practical completion ~3 weeks ago,
 *                             a year of defects liability still running, one minor snag still open (handover is not blocked by it).
 */
export type DemoWho = { token: string; id: string; email: string; role: string; name: string };
export type DemoCall = {
  get: (u: string) => Promise<any>;
  post: (u: string, b?: unknown, what?: string, expect?: number[]) => Promise<any>;
  put: (u: string, b?: unknown) => Promise<any>;
  patch: (u: string, b?: unknown) => Promise<any>;
  upload: (u: string, fields: Record<string, string>, file: { buffer: Buffer; name: string }) => Promise<any>;
};
export type DemoDeps = {
  api: string;
  call: (who: DemoWho) => DemoCall;
  day: (offset: number) => string;
  sitePng: (storeys: number) => Buffer;
  samplePdf: (title: string) => Buffer;
  step: (msg: string) => void;
  people: { admin: DemoWho; pm: DemoWho; qs: DemoWho; engineer: DemoWho; architect: DemoWho; worker: DemoWho; sub: DemoWho };
  clients: { a: DemoWho; b: DemoWho };
};

type Task = { name: string; phase: number; s: number; e: number; who: "worker" | "engineer" | "sub" | "pm" | "architect"; deps?: number[]; milestone?: boolean; priority?: string };
type Boq = { section: string; itemNo: string; description: string; unit: string; quantity: number; rate: number };
type UnitBulk = { prefix: string; floorFrom: number; floorTo: number; perFloor: number; unitType: string; bedrooms?: number | null; sizeSqm: number; targetRent: number };
type UnitOne = { label: string; unitType: string; floor: string; bedrooms?: number | null; sizeSqm: number; targetRent: number };

interface Spec {
  key: "a" | "b";
  name: string; projectType: string; county: string; siteAddress: string; clientName: string; description: string;
  contractValue: number; budget: number;
  start: number; pc: number;                 // day offsets (negative = in the past)
  defectsMonths: number; pcSharePct: number;
  tasks: Task[]; boq: Boq[]; budgetLines: Record<string, number>;
  suppliers: { name: string; category: string; kraPin: string; terms: number; phone: string }[];
  risks: { title: string; category: string; likelihood: number; impact: number; mitigation: string; description: string }[];
  pos: { supplier: number; title: string; category: string; off: number; items: { description: string; unit: string; quantity: number; unitPrice: number }[] }[];
  valuations: number[];                      // cumulative fraction of the BOQ certified at each valuation (last must be 1)
  variations: { title: string; description: string; amount: number; days: number; decision: "approved" | "rejected" }[];
  inspections: { type: string; title: string; inspector: string; ref?: string; off: number; status: string; findings: string }[];
  snags: { title: string; severity: string; location: string; description?: string; status: string; by: "engineer" | "architect" | "pm" }[];
  docs: { by: "architect" | "engineer" | "pm"; title: string; category: string; reference: string; description: string; share?: boolean }[];
  messages: { by: "worker" | "pm" | "engineer" | "client"; channel: "team" | "client"; body: string }[];
  units: { bulk: UnitBulk[]; single: UnitOne[] };
  storeys: number;
  logSummaries: string[];
}

const SPEC_A: Spec = {
  key: "a", name: "Kileleshwa Heights", projectType: "residential", county: "Nairobi", siteAddress: "Othaya Road, Kileleshwa", clientName: "Wambui Properties Ltd",
  description: "Seven-storey residential block: 24 two-bedroom apartments, two 3-bedroom penthouse maisonettes and two ground-floor shops, with basement parking, a generator house and a rooftop terrace.",
  contractValue: 186_000_000, budget: 158_000_000, start: -430, pc: -150, defectsMonths: 6, pcSharePct: 50,
  storeys: 7,
  tasks: [
    { name: "Site clearance, hoarding and site office", phase: 0, s: -430, e: -416, who: "worker" },
    { name: "Setting out and benchmark survey", phase: 0, s: -418, e: -410, who: "engineer", deps: [0] },
    { name: "Basement excavation and shoring", phase: 1, s: -410, e: -370, who: "worker", deps: [1] },
    { name: "Raft foundation and basement walls", phase: 1, s: -370, e: -326, who: "engineer", deps: [2] },
    { name: "Foundations complete — NCA inspection", phase: 1, s: -324, e: -324, who: "pm", deps: [3], milestone: true },
    { name: "Frame: ground to third floor slabs", phase: 2, s: -322, e: -262, who: "engineer", deps: [4], priority: "high" },
    { name: "Frame: fourth to sixth floor slabs and roof slab", phase: 2, s: -262, e: -214, who: "engineer", deps: [5], priority: "high" },
    { name: "Blockwork and partitions", phase: 2, s: -250, e: -196, who: "worker", deps: [5] },
    { name: "Roof waterproofing and terrace screed", phase: 3, s: -212, e: -190, who: "worker", deps: [6] },
    { name: "Lifts, mechanical and fire installation", phase: 4, s: -230, e: -176, who: "sub", deps: [6] },
    { name: "Electrical and plumbing second-fix", phase: 4, s: -210, e: -172, who: "sub", deps: [7] },
    { name: "Plastering, screeding and tiling", phase: 5, s: -200, e: -168, who: "worker", deps: [7, 10] },
    { name: "Joinery, glazing and painting", phase: 5, s: -176, e: -156, who: "worker", deps: [11] },
    { name: "External works, parking and landscaping", phase: 6, s: -190, e: -156, who: "worker", deps: [8] },
    { name: "Snagging and defects walk-through", phase: 7, s: -158, e: -152, who: "engineer", deps: [12, 13] },
    { name: "Practical completion handover", phase: 7, s: -150, e: -150, who: "pm", deps: [14], milestone: true },
  ],
  boq: [
    { section: "Bill 1 – Preliminaries", itemNo: "1.1", description: "Site establishment, hoarding and site office", unit: "sum", quantity: 1, rate: 6_800_000 },
    { section: "Bill 1 – Preliminaries", itemNo: "1.2", description: "Insurances, NCA levy and statutory fees", unit: "sum", quantity: 1, rate: 3_200_000 },
    { section: "Bill 2 – Substructure", itemNo: "2.1", description: "Bulk excavation and disposal", unit: "m3", quantity: 5400, rate: 1100 },
    { section: "Bill 2 – Substructure", itemNo: "2.2", description: "Reinforced concrete C30 raft and basement walls", unit: "m3", quantity: 1150, rate: 18_500 },
    { section: "Bill 2 – Substructure", itemNo: "2.3", description: "High yield reinforcement to substructure", unit: "kg", quantity: 128_000, rate: 170 },
    { section: "Bill 3 – Superstructure", itemNo: "3.1", description: "Reinforced concrete C30 in columns, beams and slabs", unit: "m3", quantity: 2150, rate: 19_000 },
    { section: "Bill 3 – Superstructure", itemNo: "3.2", description: "High yield reinforcement to superstructure", unit: "kg", quantity: 262_000, rate: 170 },
    { section: "Bill 3 – Superstructure", itemNo: "3.3", description: "Walling in 200mm machine-cut blocks", unit: "m2", quantity: 9800, rate: 2200 },
    { section: "Bill 4 – Finishes", itemNo: "4.1", description: "Plaster, screed and paint to apartments", unit: "m2", quantity: 18_500, rate: 1650 },
    { section: "Bill 4 – Finishes", itemNo: "4.2", description: "Floor and wall tiling", unit: "m2", quantity: 6200, rate: 3100 },
    { section: "Bill 4 – Finishes", itemNo: "4.3", description: "Joinery, doors and aluminium windows", unit: "sum", quantity: 1, rate: 21_400_000 },
    { section: "Bill 5 – Services", itemNo: "5.1", description: "Two passenger lifts, supplied and installed", unit: "sum", quantity: 1, rate: 12_800_000 },
    { section: "Bill 5 – Services", itemNo: "5.2", description: "Plumbing, drainage and fire-fighting installation", unit: "sum", quantity: 1, rate: 9_600_000 },
    { section: "Bill 5 – Services", itemNo: "5.3", description: "Electrical installation and standby generator", unit: "sum", quantity: 1, rate: 11_700_000 },
    { section: "Bill 6 – External works", itemNo: "6.1", description: "Parking, drainage, perimeter wall and landscaping", unit: "sum", quantity: 1, rate: 7_200_000 },
  ],
  budgetLines: { materials: 86_000_000, labour: 22_000_000, subcontractors: 24_000_000, plant: 6_500_000, preliminaries: 7_000_000, professional_fees: 4_800_000, permits_levies: 2_700_000, contingency: 5_000_000 },
  suppliers: [
    { name: "Bamburi Cement Dealers", category: "materials", kraPin: "P051111111A", terms: 30, phone: "0711 222 333" },
    { name: "Devki Steel Stockists", category: "materials", kraPin: "P052222222B", terms: 30, phone: "0722 333 444" },
    { name: "Nairobi Plant & Scaffold Hire", category: "plant", kraPin: "P053333333C", terms: 14, phone: "0733 444 555" },
    { name: "Otis Lifts East Africa", category: "subcontractors", kraPin: "P054444444D", terms: 45, phone: "0744 555 666" },
  ],
  risks: [
    { title: "Basement shoring failure in black-cotton soil", category: "safety", likelihood: 3, impact: 5, mitigation: "Engineer-designed soldier piles, daily inspection and a dewatering pump on standby.", description: "Collapse of the excavation walls during the rains." },
    { title: "Lift delivery delayed by import clearance", category: "supply", likelihood: 3, impact: 3, mitigation: "Order placed at contract signature; shipment tracked weekly.", description: "Lifts arrive late and hold up commissioning." },
    { title: "Steel price rise before upper slabs", category: "cost", likelihood: 4, impact: 3, mitigation: "Price locked with Devki for all remaining reinforcement.", description: "Reinforcement is the largest single material line." },
    { title: "Occupation certificate delayed by county", category: "legal", likelihood: 2, impact: 3, mitigation: "Pre-inspection with the county engineer two weeks before completion.", description: "Handover cannot proceed without the certificate." },
  ],
  pos: [
    { supplier: 0, title: "Cement and sand — raft and basement", category: "materials", off: -360, items: [{ description: "Bamburi Nguvu 42.5N cement", unit: "bag", quantity: 9000, unitPrice: 780 }, { description: "Washed river sand", unit: "trip", quantity: 90, unitPrice: 18_000 }] },
    { supplier: 1, title: "Reinforcement steel — superstructure", category: "materials", off: -300, items: [{ description: "Y12 deformed bars", unit: "kg", quantity: 60_000, unitPrice: 158 }, { description: "Y16 deformed bars", unit: "kg", quantity: 40_000, unitPrice: 158 }, { description: "Binding wire", unit: "kg", quantity: 900, unitPrice: 190 }] },
    { supplier: 2, title: "Scaffolding hire — 20 weeks", category: "plant", off: -290, items: [{ description: "Scaffold system, per week", unit: "week", quantity: 20, unitPrice: 120_000 }] },
    { supplier: 3, title: "Two passenger lifts, 8-person", category: "subcontractors", off: -240, items: [{ description: "Passenger lift, supply and install", unit: "no", quantity: 2, unitPrice: 6_400_000 }] },
  ],
  valuations: [0.18, 0.4, 0.62, 0.84, 1],
  variations: [
    { title: "Add a second basement ramp", description: "Fire officer required a separate exit ramp from the basement.", amount: 3_200_000, days: 18, decision: "approved" },
    { title: "Upgrade lobby to granite cladding", description: "Client request for the ground-floor lobby.", amount: 1_450_000, days: 0, decision: "approved" },
    { title: "Rooftop glass balustrade", description: "Client asked for glass instead of the specified rail.", amount: 2_100_000, days: 0, decision: "rejected" },
  ],
  inspections: [
    { type: "nca", title: "Foundation inspection", inspector: "NCA site inspector", ref: "NCA/INS/3105", off: -324, status: "passed", findings: "Raft depth and reinforcement as per drawings." },
    { type: "structural", title: "Fourth-floor slab reinforcement check", inspector: "Consulting engineer", off: -240, status: "passed", findings: "Cover and laps correct. Cubes at 28 days exceed 30 N/mm²." },
    { type: "osh", title: "OSH work-place inspection", inspector: "DOSHS Nairobi", off: -220, status: "passed", findings: "Site register, first aid and scaffolding tags in order." },
    { type: "nema", title: "Environmental compliance visit", inspector: "NEMA county officer", off: -200, status: "passed_with_conditions", findings: "Silt trap to be cleaned weekly. Done and re-confirmed." },
    { type: "county", title: "County pre-occupation inspection", inspector: "County building inspector", ref: "NCC/INS/9871", off: -156, status: "passed", findings: "Fire exits, lifts and drainage cleared for occupation." },
    { type: "client", title: "Client walk-through", inspector: "Wambui Properties Ltd", off: -153, status: "passed", findings: "Accepted subject to the snag list, now closed." },
  ],
  snags: [
    { title: "Hairline cracks in ground-floor shop wall", severity: "minor", location: "Shop 1, north wall", status: "closed", by: "architect" },
    { title: "Lift 2 door misalignment, level 3", severity: "major", location: "Lift lobby, level 3", description: "Door closes with a 6mm gap. Vendor to re-align.", status: "closed", by: "engineer" },
    { title: "Tile lippage in apartment 4B", severity: "minor", location: "Level 4, apartment 4B kitchen", status: "closed", by: "architect" },
    { title: "Water ponding on rooftop terrace", severity: "major", location: "Rooftop terrace, east side", description: "Screed falls corrected and re-tested with a 24-hour flood test.", status: "closed", by: "engineer" },
    { title: "Paint touch-ups on staircase", severity: "minor", location: "Staircase A", status: "closed", by: "architect" },
    { title: "Generator exhaust not insulated", severity: "major", location: "Generator house", status: "closed", by: "engineer" },
  ],
  docs: [
    { by: "architect", title: "As-built architectural drawings", category: "drawing", reference: "A-AB-01", description: "Final as-built set, revision D.", share: true },
    { by: "engineer", title: "Structural as-built and design report", category: "report", reference: "S-REP-02", description: "Structural drawings and calculations as built." },
    { by: "pm", title: "County occupation certificate", category: "permit", reference: "NCC/OC/2026/0187", description: "Certificate of occupation issued by the county.", share: true },
    { by: "pm", title: "Main contract agreement", category: "contract", reference: "CW-KH-001", description: "Signed JBC contract." },
    { by: "engineer", title: "Lift commissioning and test certificates", category: "report", reference: "MEP-LIFT-01", description: "Commissioning records for both lifts.", share: true },
    { by: "pm", title: "Operation and maintenance manuals", category: "specification", reference: "OM-01", description: "O&M manuals for lifts, generator and pumps.", share: true },
    { by: "architect", title: "Finishes schedule and warranties", category: "specification", reference: "A-FIN-01", description: "Finishes and supplier warranties." },
  ],
  messages: [
    { by: "pm", channel: "team", body: "Practical completion certified. Thank you all. Final snags are closed and the county occupation certificate is in the documents tab." },
    { by: "engineer", channel: "team", body: "Lift 2 has been re-aligned and signed off by the vendor. The roof terrace flood test passed." },
    { by: "client", channel: "client", body: "Congratulations on completion. When can we start letting the apartments?" },
    { by: "pm", channel: "client", body: "Practical completion is on record and the defects period runs for six months. The unit schedule is ready, so the property can be set up in property management whenever you wish." },
  ],
  units: {
    bulk: [
      { prefix: "A", floorFrom: 1, floorTo: 6, perFloor: 4, unitType: "apartment", bedrooms: 2, sizeSqm: 92, targetRent: 62_000 },
    ],
    single: [
      { label: "Shop 1", unitType: "shop", floor: "Ground", sizeSqm: 48, targetRent: 85_000 },
      { label: "Shop 2", unitType: "shop", floor: "Ground", sizeSqm: 36, targetRent: 65_000 },
      { label: "Penthouse 1", unitType: "maisonette", floor: "7", bedrooms: 3, sizeSqm: 165, targetRent: 160_000 },
      { label: "Penthouse 2", unitType: "maisonette", floor: "7", bedrooms: 3, sizeSqm: 165, targetRent: 160_000 },
    ],
  },
  logSummaries: [
    "Fourth-floor slab pour completed, 96 m³ placed. Cubes taken for 7 and 28 day tests.",
    "Blockwork on levels 2 and 3 progressing. Scaffold tags checked by the foreman.",
    "Lift installation crew on site. Shaft verticality checked and accepted.",
    "Tiling started in the level 1 apartments. Plumbing second-fix complete on levels 1–3.",
    "Painting in progress on levels 2–4. Roof terrace flood test started.",
    "Landscaping and parking markings complete. Final cleaning started.",
  ],
};

const SPEC_B: Spec = {
  key: "b", name: "Upperhill Commercial Centre", projectType: "commercial", county: "Nairobi", siteAddress: "Hospital Road, Upperhill", clientName: "Upperhill Investments Ltd",
  description: "Mixed-use commercial centre: six ground-floor shops, four floors of open-plan offices (four suites per floor), a rooftop restaurant and two basement levels of parking.",
  contractValue: 312_000_000, budget: 268_000_000, start: -520, pc: -22, defectsMonths: 12, pcSharePct: 50,
  storeys: 6,
  tasks: [
    { name: "Mobilisation and hoarding", phase: 0, s: -520, e: -505, who: "worker" },
    { name: "Geotechnical review and setting out", phase: 0, s: -508, e: -496, who: "engineer", deps: [0] },
    { name: "Two-level basement excavation and piling", phase: 1, s: -496, e: -430, who: "worker", deps: [1] },
    { name: "Basement raft, walls and ramp", phase: 1, s: -430, e: -372, who: "engineer", deps: [2] },
    { name: "Basement complete — structural sign-off", phase: 1, s: -370, e: -370, who: "pm", deps: [3], milestone: true },
    { name: "Frame: ground to second floor", phase: 2, s: -368, e: -290, who: "engineer", deps: [4], priority: "high" },
    { name: "Frame: third floor to roof", phase: 2, s: -290, e: -216, who: "engineer", deps: [5], priority: "high" },
    { name: "Curtain wall and façade", phase: 3, s: -230, e: -150, who: "sub", deps: [5] },
    { name: "HVAC, fire and lifts installation", phase: 4, s: -240, e: -90, who: "sub", deps: [6] },
    { name: "Electrical and data cabling", phase: 4, s: -220, e: -80, who: "sub", deps: [6] },
    { name: "Shop fronts and office fit-out", phase: 5, s: -160, e: -60, who: "worker", deps: [7] },
    { name: "Rooftop restaurant shell and finishes", phase: 5, s: -120, e: -50, who: "worker", deps: [7] },
    { name: "External works and basement parking finishes", phase: 6, s: -120, e: -45, who: "worker", deps: [8] },
    { name: "Testing and commissioning", phase: 7, s: -60, e: -30, who: "engineer", deps: [8, 9, 10, 11, 12] },
    { name: "Practical completion handover", phase: 7, s: -22, e: -22, who: "pm", deps: [13], milestone: true },
  ],
  boq: [
    { section: "Bill 1 – Preliminaries", itemNo: "1.1", description: "Site establishment, hoarding and offices", unit: "sum", quantity: 1, rate: 9_500_000 },
    { section: "Bill 1 – Preliminaries", itemNo: "1.2", description: "Insurances, NCA levy and statutory fees", unit: "sum", quantity: 1, rate: 5_400_000 },
    { section: "Bill 2 – Substructure", itemNo: "2.1", description: "Excavation, piling and shoring to two basements", unit: "m3", quantity: 11_000, rate: 2400 },
    { section: "Bill 2 – Substructure", itemNo: "2.2", description: "Reinforced concrete C35 raft and basement walls", unit: "m3", quantity: 2300, rate: 20_500 },
    { section: "Bill 2 – Substructure", itemNo: "2.3", description: "High yield reinforcement to substructure", unit: "kg", quantity: 260_000, rate: 172 },
    { section: "Bill 3 – Superstructure", itemNo: "3.1", description: "Reinforced concrete C35 frame and flat slabs", unit: "m3", quantity: 3100, rate: 21_000 },
    { section: "Bill 3 – Superstructure", itemNo: "3.2", description: "High yield reinforcement to superstructure", unit: "kg", quantity: 410_000, rate: 172 },
    { section: "Bill 4 – Façade and finishes", itemNo: "4.1", description: "Aluminium and glass curtain wall", unit: "m2", quantity: 4200, rate: 14_500 },
    { section: "Bill 4 – Façade and finishes", itemNo: "4.2", description: "Office floor, ceiling and wall finishes", unit: "m2", quantity: 9500, rate: 5200 },
    { section: "Bill 4 – Façade and finishes", itemNo: "4.3", description: "Shop fronts, restaurant shell and finishes", unit: "sum", quantity: 1, rate: 24_000_000 },
    { section: "Bill 5 – Services", itemNo: "5.1", description: "Three passenger lifts and one goods lift", unit: "sum", quantity: 1, rate: 26_000_000 },
    { section: "Bill 5 – Services", itemNo: "5.2", description: "HVAC, ventilation and fire detection and suppression", unit: "sum", quantity: 1, rate: 34_000_000 },
    { section: "Bill 5 – Services", itemNo: "5.3", description: "Electrical, data cabling and standby power", unit: "sum", quantity: 1, rate: 28_000_000 },
    { section: "Bill 6 – External works", itemNo: "6.1", description: "Basement parking finishes, drainage and external works", unit: "sum", quantity: 1, rate: 12_500_000 },
  ],
  budgetLines: { materials: 138_000_000, labour: 34_000_000, subcontractors: 52_000_000, plant: 12_000_000, preliminaries: 14_500_000, professional_fees: 9_000_000, permits_levies: 4_500_000, contingency: 4_000_000 },
  suppliers: [
    { name: "Bamburi Cement Dealers", category: "materials", kraPin: "P051111111A", terms: 30, phone: "0711 222 333" },
    { name: "Devki Steel Stockists", category: "materials", kraPin: "P052222222B", terms: 30, phone: "0722 333 444" },
    { name: "Alumax Façade Systems", category: "materials", kraPin: "P055555555E", terms: 45, phone: "0755 666 777" },
    { name: "Nairobi Plant & Scaffold Hire", category: "plant", kraPin: "P053333333C", terms: 14, phone: "0733 444 555" },
  ],
  risks: [
    { title: "High water table in the basement excavation", category: "environmental", likelihood: 4, impact: 4, mitigation: "Well-point dewatering and a hydrogeological report before excavation.", description: "Flooding of the open basement during the rains." },
    { title: "Curtain wall import delay", category: "supply", likelihood: 3, impact: 4, mitigation: "Early order and a factory visit; local fabrication of brackets.", description: "Façade is on the critical path to fit-out." },
    { title: "Crane overswing on the neighbouring plot", category: "legal", likelihood: 2, impact: 4, mitigation: "Written consent from the neighbour and a slew limiter fitted.", description: "Third-party claim risk." },
    { title: "Fire authority approval of the suppression design", category: "legal", likelihood: 3, impact: 3, mitigation: "Design pre-agreed with the fire officer.", description: "Late comments could force rework." },
  ],
  pos: [
    { supplier: 0, title: "Cement and aggregates — basement raft", category: "materials", off: -440, items: [{ description: "Bamburi Nguvu 42.5N cement", unit: "bag", quantity: 14_000, unitPrice: 780 }, { description: "Ballast", unit: "trip", quantity: 140, unitPrice: 21_000 }] },
    { supplier: 1, title: "Reinforcement steel — frame", category: "materials", off: -330, items: [{ description: "Y16 deformed bars", unit: "kg", quantity: 120_000, unitPrice: 160 }, { description: "Y20 deformed bars", unit: "kg", quantity: 90_000, unitPrice: 160 }] },
    { supplier: 2, title: "Curtain wall supply", category: "materials", off: -250, items: [{ description: "Unitised curtain wall panels", unit: "m2", quantity: 4200, unitPrice: 10_500 }] },
    { supplier: 3, title: "Scaffolding and tower crane hire", category: "plant", off: -300, items: [{ description: "Tower crane, per month", unit: "month", quantity: 10, unitPrice: 650_000 }] },
  ],
  valuations: [0.12, 0.3, 0.5, 0.72, 0.9, 1],
  variations: [
    { title: "Additional goods lift to basement 2", description: "Tenant requirement for the restaurant supply route.", amount: 5_800_000, days: 21, decision: "approved" },
    { title: "Upgrade office ceilings to acoustic tiles", description: "Requested by the anchor tenant.", amount: 3_150_000, days: 0, decision: "approved" },
    { title: "Add helipad marking on the roof", description: "Proposed by the client, withdrawn after cost review.", amount: 2_400_000, days: 7, decision: "rejected" },
  ],
  inspections: [
    { type: "nca", title: "Basement structure inspection", inspector: "NCA site inspector", ref: "NCA/INS/3340", off: -372, status: "passed", findings: "Waterproofing and reinforcement as per drawings." },
    { type: "structural", title: "Second-floor slab pre-pour check", inspector: "Consulting engineer", off: -300, status: "passed", findings: "Rebar, cover and formwork accepted." },
    { type: "osh", title: "OSH work-place inspection", inspector: "DOSHS Nairobi", off: -210, status: "passed", findings: "Work at height controls adequate." },
    { type: "nema", title: "Dewatering discharge compliance", inspector: "NEMA county officer", off: -420, status: "passed_with_conditions", findings: "Discharge to be settled in a silt pond. Complied with." },
    { type: "county", title: "County pre-occupation inspection", inspector: "County building inspector", ref: "NCC/INS/10422", off: -26, status: "passed", findings: "Fire detection, exits and lifts cleared." },
    { type: "client", title: "Client and tenant walk-through", inspector: "Upperhill Investments Ltd", off: -24, status: "passed_with_conditions", findings: "Accepted; one minor snag still being closed out." },
  ],
  snags: [
    { title: "Sealant gap at curtain wall corner, level 3", severity: "minor", location: "Level 3, north-east corner", status: "closed", by: "architect" },
    { title: "Fire door closer not adjusting, stair B", severity: "major", location: "Stair B, level 2", status: "closed", by: "engineer" },
    { title: "HVAC balancing, suite 4B too warm", severity: "major", location: "Level 4, suite 4B", description: "Airflow re-balanced and retested.", status: "closed", by: "engineer" },
    { title: "Scuffed floor finish in lobby", severity: "minor", location: "Ground floor lobby", status: "closed", by: "architect" },
    { title: "Signage bracket loose on shop 5 fascia", severity: "minor", location: "Shop 5 front", description: "Contractor to re-fix during the defects period.", status: "open", by: "architect" },
  ],
  docs: [
    { by: "architect", title: "As-built architectural drawings", category: "drawing", reference: "A-AB-01", description: "Final as-built set, revision B.", share: true },
    { by: "engineer", title: "Structural and MEP as-built set", category: "drawing", reference: "SM-AB-01", description: "Structural and services as-builts." },
    { by: "pm", title: "County occupation certificate", category: "permit", reference: "NCC/OC/2026/0344", description: "Certificate of occupation.", share: true },
    { by: "pm", title: "Fire safety compliance certificate", category: "permit", reference: "FIRE/2026/0912", description: "Fire authority approval.", share: true },
    { by: "pm", title: "Main contract agreement", category: "contract", reference: "CW-UCC-001", description: "Signed JBC contract." },
    { by: "engineer", title: "Lift and HVAC commissioning reports", category: "report", reference: "MEP-COM-01", description: "Commissioning and balancing records.", share: true },
    { by: "pm", title: "Operation and maintenance manuals", category: "specification", reference: "OM-01", description: "O&M manuals and warranties.", share: true },
  ],
  messages: [
    { by: "pm", channel: "team", body: "Practical completion is certified. One minor signage snag remains and will be closed during the defects period." },
    { by: "engineer", channel: "team", body: "HVAC balancing report is in the documents tab. Suite 4B is now within tolerance." },
    { by: "client", channel: "client", body: "Great work. Our first tenants want to start fit-out next month. Can we set the property up for letting?" },
    { by: "pm", channel: "client", body: "Yes. The unit schedule with target rents is ready, so the building can be handed over to property management now. The defects period runs for twelve months." },
  ],
  units: {
    bulk: [
      { prefix: "S", floorFrom: 0, floorTo: 0, perFloor: 6, unitType: "shop", sizeSqm: 42, targetRent: 78_000 },
      { prefix: "O", floorFrom: 1, floorTo: 4, perFloor: 4, unitType: "office", sizeSqm: 140, targetRent: 126_000 },
    ],
    single: [
      { label: "Rooftop Restaurant", unitType: "other", floor: "5", sizeSqm: 380, targetRent: 420_000 },
      { label: "Parking B1", unitType: "other", floor: "Basement 1", sizeSqm: 1800, targetRent: 350_000 },
      { label: "Parking B2", unitType: "other", floor: "Basement 2", sizeSqm: 1800, targetRent: 300_000 },
      { label: "Storage Room", unitType: "warehouse", floor: "Basement 2", sizeSqm: 120, targetRent: 55_000 },
    ],
  },
  logSummaries: [
    "Curtain wall units being installed on the east elevation. Crane lift plan briefed.",
    "Ceiling grid and lighting installed on level 2. HVAC ducting complete on levels 1–3.",
    "Shop front glazing delivered and checked. Restaurant shell waterproofing tested.",
    "Basement 2 parking finishes and line-marking complete.",
    "Fire alarm and sprinkler pressure tests passed with the fire officer present.",
    "Final cleaning and commissioning of lifts. Client walk-through scheduled.",
  ],
};

const WEATHER = ["sunny", "cloudy", "sunny", "light_rain", "sunny", "windy"];
const TRADE_SETS = [[["mason", 12], ["labourer", 16], ["carpenter", 8]], [["steel_fixer", 14], ["labourer", 14]], [["electrician", 6], ["plumber", 6], ["labourer", 10]], [["tiler", 10], ["painter", 8], ["labourer", 8]], [["painter", 12], ["labourer", 8]], [["labourer", 10], ["supervisor", 2]]];

async function seedOne(d: DemoDeps, s: Spec) {
  const { api, call, day, sitePng, samplePdf, step, people, clients } = d;
  const person = { worker: people.worker, engineer: people.engineer, sub: people.sub, pm: people.pm, architect: people.architect, client: clients[s.key] } as const;
  const client = clients[s.key];
  const PM = call(people.pm), QS = call(people.qs), ENG = call(people.engineer), WK = call(people.worker), ARC = call(people.architect), A = call(people.admin), CL = call(client);
  const by = (k: "engineer" | "architect" | "pm" | "worker" | "client") => ({ engineer: ENG, architect: ARC, pm: PM, worker: WK, client: CL })[k];

  step(`${s.name} (${s.projectType}, completed): project, team and programme`);
  const proj = await PM.post(`${api}/projects`, {
    name: s.name, projectType: s.projectType, county: s.county, siteAddress: s.siteAddress, clientName: s.clientName, clientUserId: client.id,
    contractValue: s.contractValue, budget: s.budget, plannedStart: day(s.start), plannedEnd: day(s.pc), projectManagerId: people.pm.id, priority: "high", description: s.description,
  });
  const P = proj.id as number;
  for (const u of [people.engineer, people.qs, people.architect, people.worker, people.sub, client]) await PM.post(`${api}/projects/${P}/members`, { userId: u.id });
  await PM.patch(`${api}/projects/${P}`, { status: "active", actualStart: day(s.start + 3) });

  const phases = (await PM.get(`${api}/projects/${P}/phases`)).phases as any[];
  const ph = (i: number) => phases[Math.min(i, phases.length - 1)].id as number;
  // A task cannot start before the work it depends on has finished; keep the programme internally consistent
  // so the schedule shows no phantom slippage on a project that finished on time.
  const plan = s.tasks.map((t) => ({ ...t }));
  plan.forEach((t) => {
    const earliest = Math.max(t.s, ...(t.deps ?? []).map((i) => plan[i].e + 1));
    t.s = earliest; t.e = Math.max(t.e, t.s);
  });
  const tid: number[] = [];
  for (const t of plan) {
    const r = await PM.post(`${api}/projects/${P}/tasks`, {
      name: t.name, phaseId: ph(t.phase), plannedStart: day(t.s), plannedEnd: day(t.e), status: "done", progress: 100, assigneeId: person[t.who].id,
      isMilestone: !!t.milestone, priority: t.priority ?? "medium", estimatedHours: Math.max(8, (t.e - t.s) * 8),
      actualStart: day(t.s), actualEnd: day(t.e),
    });
    tid.push(r.id);
  }
  for (let i = 0; i < plan.length; i++) for (const dep of plan[i].deps ?? []) await PM.post(`${api}/tasks/${tid[i]}/dependencies`, { predecessorId: tid[dep] });
  await WK.post(`${api}/tasks/${tid[tid.length - 2]}/comments`, { body: "All works complete and tested. Snag list issued." });
  await PM.post(`${api}/tasks/${tid[tid.length - 1]}/comments`, { body: "Practical completion certified. Handover pack compiled." });

  step(`${s.name}: risks, suppliers, bill of quantities and budget`);
  for (const r of s.risks) await PM.post(`${api}/projects/${P}/risks`, { ...r, status: "closed", ownerId: people.pm.id });
  const sup: number[] = [];
  for (const x of s.suppliers) sup.push((await QS.post(`${api}/suppliers`, { name: x.name, category: x.category, kraPin: x.kraPin, paymentTermsDays: x.terms, phone: x.phone, email: `accounts@${x.name.toLowerCase().replace(/[^a-z]+/g, "")}.example` }, "supplier", [200, 201, 409])).id as number);
  // Suppliers are per organisation: if a name already exists from another project, reuse it.
  const listed = await QS.get(`${api}/suppliers`);
  const existing = (Array.isArray(listed) ? listed : listed?.suppliers) as any[] | undefined;
  if (existing) s.suppliers.forEach((x, i) => { if (!sup[i]) sup[i] = existing.find((e) => e.name === x.name)?.id; });
  await QS.post(`${api}/projects/${P}/boq/bulk`, { items: s.boq });
  await QS.put(`${api}/projects/${P}/budget`, { lines: Object.entries(s.budgetLines).map(([category, amount]) => ({ category, amount })) });
  const boq = (await QS.get(`${api}/projects/${P}/boq`)).items as any[];

  step(`${s.name}: purchase orders, deliveries, invoices and payments out`);
  for (const [i, po] of s.pos.entries()) {
    const made = await QS.post(`${api}/projects/${P}/purchase-orders`, { supplierId: sup[po.supplier], title: po.title, category: po.category, orderDate: day(po.off), expectedDate: day(po.off + 10), items: po.items });
    await QS.post(`${api}/purchase-orders/${made.id}/submit`);
    await PM.post(`${api}/purchase-orders/${made.id}/approve`);
    const full = await QS.get(`${api}/purchase-orders/${made.id}`);
    await WK.post(`${api}/purchase-orders/${made.id}/receive`, { items: full.items.map((it: any) => ({ poItemId: it.id, quantity: it.quantity })) });
    const net = po.items.reduce((t, it) => t + it.quantity * it.unitPrice, 0);
    const vat = Math.round(net * 0.16 * 100) / 100;
    const inv = await QS.post(`${api}/projects/${P}/invoices`, {
      supplierId: sup[po.supplier], poId: made.id, invoiceNo: `${s.key.toUpperCase()}INV-${1000 + i}`, invoiceDate: day(po.off + 12), dueDate: day(po.off + 42),
      amount: net + vat, vatAmount: vat, category: po.category, description: po.title,
    });
    await PM.post(`${api}/invoices/${inv.id}/status`, { status: "approved" });
    await QS.post(`${api}/projects/${P}/payments`, { direction: "out", invoiceId: inv.id, amount: net + vat, method: "bank", reference: `RTGS-${s.key.toUpperCase()}${7700 + i}`, paidOn: day(po.off + 40) });
  }
  for (const [i, w] of [[-300, 410_000], [-200, 395_000], [-120, 380_000], [-60, 240_000]].entries()) {
    await QS.post(`${api}/projects/${P}/payments`, { direction: "out", payee: `Casual labour payroll — month ${i + 1}`, category: "labour", amount: w[1], method: "mpesa", reference: `SL${s.key.toUpperCase()}${i}A9B2CD`, paidOn: day(w[0]), notes: "Paid by M-Pesa bulk" });
  }

  step(`${s.name}: valuations certified, client payments received, variations decided`);
  let lastCert: any = null;
  for (const [i, frac] of s.valuations.entries()) {
    const off = s.start + Math.round(((s.pc - s.start) * (i + 1)) / s.valuations.length) - 5;
    const c = await QS.post(`${api}/projects/${P}/certificates`, { periodEnd: day(Math.min(off, -5)), ...(i === 0 ? { materialsOnSite: 1_800_000 } : {}) });
    await QS.put(`${api}/certificates/${c.id}/lines`, { lines: boq.map((b) => ({ boqItemId: b.id, cumulativeQty: Math.round(Number(b.quantity) * frac * 1000) / 1000 })) });
    await QS.post(`${api}/certificates/${c.id}/submit`);
    const cv = await PM.post(`${api}/certificates/${c.id}/certify`);
    lastCert = cv;
    const due = Number(cv?.figures?.amountDue ?? 0);
    if (due > 0) await QS.post(`${api}/projects/${P}/payments`, { direction: "in", certificateId: c.id, amount: due, method: "bank", reference: `${s.key.toUpperCase()}-IN-${55800 + i}`, paidOn: day(Math.min(off + 12, -3)), payee: s.clientName });
  }
  for (const v of s.variations) {
    const made = await QS.post(`${api}/projects/${P}/variations`, { title: v.title, description: v.description, amount: v.amount, daysExtension: v.days });
    await PM.post(`${api}/variations/${made.id}/decide`, { decision: v.decision });
  }

  step(`${s.name}: site records — daily logs, photos, deliveries, inspections, snags`);
  const logIds: number[] = [];
  for (const [i, text] of s.logSummaries.entries()) {
    const off = s.start + Math.round(((s.pc - s.start) * (i + 1)) / (s.logSummaries.length + 1));
    const r = await WK.post(`${api}/projects/${P}/daily-logs`, {
      logDate: day(off), weather: WEATHER[i % WEATHER.length], workHoursLost: WEATHER[i % WEATHER.length] === "light_rain" ? 2 : 0, summary: text, incidents: 0, toolboxTalk: i % 2 === 0,
      safetyNotes: i % 2 === 0 ? "Toolbox talk held at the start of the shift." : undefined,
      labour: TRADE_SETS[i % TRADE_SETS.length].map(([trade, headcount]) => ({ trade, headcount, hours: 8 })),
      equipment: [{ name: "Tower crane", quantity: 1, hours: 8, status: "working" }, { name: "Concrete mixer", quantity: 2, hours: 6, status: "working" }],
    });
    logIds.push(r.id);
    await WK.post(`${api}/daily-logs/${r.id}/submit`);
    await PM.post(`${api}/daily-logs/${r.id}/review`);
    if (i % 2 === 0) await PM.upload(`${api}/projects/${P}/attachments`, { entityType: "daily_log", entityId: String(r.id), shareWithClient: "true", caption: text.split(".")[0] }, { buffer: sitePng(Math.min(s.storeys, 2 + i)), name: `site-${i + 1}.png` });
  }
  const deliveries = [
    { off: s.start + 120, supplierName: s.suppliers[0].name, item: "Cement 42.5N", quantity: 600, unit: "bag", deliveryNoteNo: "DN-3101", condition: "ok" },
    { off: s.start + 200, supplierName: s.suppliers[1].name, item: "Y16 deformed bars", quantity: 14_000, unit: "kg", deliveryNoteNo: "DN-3188", condition: "ok" },
    { off: s.start + 260, supplierName: s.suppliers[1].name, item: "Y12 deformed bars", quantity: 9_000, unit: "kg", deliveryNoteNo: "DN-3240", condition: "short", notes: "500 kg short on the delivery note; balance delivered next day." },
    { off: s.pc - 90, supplierName: "Mlolongo Tiles", item: "Floor tiles 600×600", quantity: 1800, unit: "m2", deliveryNoteNo: "DN-3302", condition: "ok" },
  ];
  for (const x of deliveries) await WK.post(`${api}/projects/${P}/deliveries`, { deliveryDate: day(x.off), supplierName: x.supplierName, item: x.item, quantity: x.quantity, unit: x.unit, deliveryNoteNo: x.deliveryNoteNo, condition: x.condition, notes: (x as any).notes });
  for (const x of s.inspections) await by(x.type === "structural" ? "engineer" : "pm").post(`${api}/projects/${P}/inspections`, {
    inspectionType: x.type, title: x.title, inspector: x.inspector, referenceNo: x.ref, scheduledDate: day(x.off - 2), completedDate: day(x.off), status: x.status, findings: x.findings,
  });
  for (const x of s.snags) {
    const sn = await by(x.by).post(`${api}/projects/${P}/snags`, {
      title: x.title, severity: x.severity, location: x.location, description: x.description, assigneeId: people.worker.id, dueDate: day(s.pc + 20),
    });
    // The real workflow: the person fixing it works it and marks it ready; someone else checks and closes it.
    if (x.status === "closed") {
      await WK.patch(`${api}/snags/${sn.id}`, { status: "in_progress" });
      await WK.patch(`${api}/snags/${sn.id}`, { status: "ready_for_check" });
      await PM.patch(`${api}/snags/${sn.id}`, { status: "closed" });
    }
  }

  step(`${s.name}: documents and messages`);
  for (const x of s.docs) {
    const id = (await by(x.by).upload(`${api}/projects/${P}/documents`, { title: x.title, category: x.category, reference: x.reference, description: x.description }, { buffer: samplePdf(x.title), name: `${x.reference}.pdf` })).id as number;
    await by(x.by).patch(`${api}/documents/${id}`, { status: "for_review" });
    await PM.patch(`${api}/documents/${id}`, { status: "approved" });
    if (x.share) await PM.patch(`${api}/documents/${id}`, { visibility: "client" });
  }
  for (const m of s.messages) await by(m.by).post(`${api}/projects/${P}/messages`, { channel: m.channel, body: m.body });

  step(`${s.name}: unit schedule (${s.units.bulk.reduce((n, b) => n + (b.floorTo - b.floorFrom + 1) * b.perFloor, 0) + s.units.single.length} units)`);
  for (const b of s.units.bulk) await A.post(`${api}/projects/${P}/units/bulk`, b);
  for (const u of s.units.single) await A.post(`${api}/projects/${P}/units`, u);

  step(`${s.name}: practical completion, retention release and project closed out`);
  await PM.put(`${api}/projects/${P}/practical-completion`, { practicalCompletionDate: day(s.pc), defectsPeriodMonths: s.defectsMonths, retentionPcSharePct: s.pcSharePct });
  const rel = await QS.post(`${api}/projects/${P}/retention-releases`, { kind: "practical_completion", notes: "Practical completion share of the retention." });
  const certified = await PM.post(`${api}/retention-releases/${rel.id}/certify`);
  const relDue = Number(certified?.amountDue ?? 0);
  if (relDue > 0) await QS.post(`${api}/projects/${P}/payments`, { direction: "in", retentionReleaseId: rel.id, amount: relDue, method: "bank", reference: `${s.key.toUpperCase()}-RET-1`, paidOn: day(s.pc + 8), payee: s.clientName }, "retention payment", [200, 201, 422]);
  await PM.patch(`${api}/projects/${P}`, { status: "completed", actualEnd: day(s.pc) });
  void lastCert; void logIds;
  return P;
}

/** Seeds both finished projects and returns their ids. */
export async function seedCompletedProjects(d: DemoDeps) {
  const a = await seedOne(d, SPEC_A);
  const b = await seedOne(d, SPEC_B);
  return { a, b };
}
