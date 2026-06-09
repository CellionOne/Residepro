import PDFDocument from "pdfkit";
import { createWriteStream } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const out = resolve(__dirname, "../exports/ResidePro-Full-Breakdown.pdf");

// ── Palette ───────────────────────────────────────────────────────────────
const TEAL   = "#0d9488";  const TEAL_L  = "#ccfbf1";
const DARK   = "#0f172a";  const SLATE   = "#1e293b";
const MID    = "#334155";  const LIGHT   = "#64748b";
const MUTED  = "#94a3b8";  const WHITE   = "#ffffff";
const GREEN  = "#16a34a";  const GREEN_L = "#dcfce7";
const INDIGO = "#4f46e5";  const IND_L   = "#e0e7ff";
const AMBER  = "#d97706";  const AMB_L   = "#fef3c7";
const ROSE   = "#e11d48";  const ROSE_L  = "#ffe4e6";
const VIOLET = "#7c3aed";  const VIO_L   = "#ede9fe";
const SKY    = "#0284c7";  const SKY_L   = "#e0f2fe";
const GRAY_L = "#f8fafc";  const BORDER  = "#e2e8f0";

const doc = new PDFDocument({ size: "A4", autoFirstPage: false,
  info: { Title: "ResidePro — Full Breakdown", Author: "ResidePro" } });
const stream = createWriteStream(out);
doc.pipe(stream);

const PW = 595.28, PH = 841.89, ML = 44, MR = PW - 44, CW = MR - ML;
const BOTTOM = PH - 26, HDR = 48;
let cy = 0, pageNum = 0, hdrTitle = "", hdrColor = DARK;

// ── Page management ───────────────────────────────────────────────────────
function drawHdr(t, c) {
  doc.rect(0,0,PW,HDR).fill(c);
  doc.rect(0,0,5,HDR).fill(TEAL);
  doc.fillColor(WHITE).fontSize(14).font("Helvetica-Bold").text(t, ML, 16, { width: CW });
}
function newPage(title, color = DARK) {
  doc.addPage({ size:"A4", margins:{top:0,bottom:0,left:0,right:0} });
  pageNum++; hdrTitle = title; hdrColor = color;
  drawHdr(title, color);
  cy = HDR + 12;
}
function need(h) {
  if (cy + h > BOTTOM) {
    pn();
    doc.addPage({ size:"A4", margins:{top:0,bottom:0,left:0,right:0} });
    pageNum++;
    drawHdr(hdrTitle + " (cont.)", hdrColor);
    cy = HDR + 12;
  }
}
function pn() {
  doc.fillColor(MUTED).fontSize(7.5).font("Helvetica")
    .text(String(pageNum), 0, PH-18, { width:PW, align:"center" });
}
const gap = (n=6) => { cy += n; };
const fill = (x,y,w,h,c) => doc.rect(x,y,w,h).fill(c);

// ── Primitives ────────────────────────────────────────────────────────────
function secBar(text, color=TEAL) {
  need(26); fill(ML,cy,CW,20,color);
  doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text(text, ML+10, cy+6, {width:CW-20});
  cy += 27;
}
function body(text, opts={}) {
  need(30);
  doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML, cy, {width:CW, lineGap:2, ...opts});
  cy = doc.y + 5;
}
function bul(label, text, dot=TEAL) {
  need(20);
  doc.fillColor(dot).fontSize(9).font("Helvetica-Bold").text("▸", ML, cy, {width:14});
  if (label) {
    doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold")
      .text(label+" — ", ML+15, cy, {width:CW-15, continued:true});
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text||"", {continued:false});
  } else {
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML+15, cy, {width:CW-15});
  }
  cy = doc.y + 3;
}
function row(label, desc, shade=false) {
  need(17); if(shade) fill(ML,cy,CW,16,GRAY_L);
  doc.fillColor(TEAL).fontSize(7.5).font("Helvetica-Bold").text(label, ML+5, cy+4, {width:130});
  doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(desc, ML+136, cy+4, {width:CW-142});
  cy += 16;
}
function twoBul(items, dot=TEAL) {
  const half = Math.ceil(items.length/2), col = CW/2;
  const L=items.slice(0,half), R=items.slice(half);
  let ly=cy, ry=cy;
  for(let i=0;i<Math.max(L.length,R.length);i++){
    need(14);
    if(L[i]){doc.fillColor(dot).fontSize(8).font("Helvetica-Bold").text("•",ML,cy,{width:10});doc.fillColor(MID).fontSize(8).font("Helvetica").text(L[i],ML+12,cy,{width:col-18});ly=doc.y;}
    if(R[i]){doc.fillColor(dot).fontSize(8).font("Helvetica-Bold").text("•",ML+col,cy,{width:10});doc.fillColor(MID).fontSize(8).font("Helvetica").text(R[i],ML+col+12,cy,{width:col-18});ry=doc.y;}
    cy=Math.max(ly,ry)+3;
  }
  cy+=3;
}
function chipRow(chips) { // coloured pill chips
  need(22); let x=ML;
  chips.forEach(([label,bg,fg]) => {
    const w = doc.widthOfString(label,{fontSize:7.5})+14;
    fill(x,cy,w,16,bg); doc.rect(x,cy,w,16).lineWidth(0.5).stroke(bg);
    doc.fillColor(fg||WHITE).fontSize(7.5).font("Helvetica-Bold").text(label,x+4,cy+4,{width:w-8});
    x+=w+5;
  }); cy+=22;
}
function tableHdr(cols, widths) { // cols = [{label,w}]
  need(18); fill(ML,cy,CW,16,DARK);
  let x=ML+4;
  cols.forEach((c,i)=>{doc.fillColor(WHITE).fontSize(7.5).font("Helvetica-Bold").text(c,x,cy+4,{width:widths[i]});x+=widths[i];});
  cy+=16;
}
function tableRow(cells, widths, shade) {
  need(16); if(shade) fill(ML,cy,CW,15,GRAY_L);
  doc.rect(ML,cy,CW,15).lineWidth(0.3).stroke(BORDER);
  let x=ML+4;
  cells.forEach((c,i)=>{doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(String(c),x,cy+4,{width:widths[i]-3});x+=widths[i];});
  cy+=15;
}
function badge(text, x, y, bg, fg=WHITE) {
  const w = doc.widthOfString(text,{fontSize:7})+10;
  fill(x,y,w,14,bg); doc.fillColor(fg).fontSize(7).font("Helvetica-Bold").text(text,x+4,y+3,{width:w-8}); return w;
}
function flowArrow(x,y,w) { fill(x,y,w,1,TEAL); fill(x+w-4,y-3,1,7,TEAL); }

// ── Arch box ──────────────────────────────────────────────────────────────
function archBox(title, items, x, y, w, color) {
  const lh=13, pad=8, h=pad*2+14+items.length*lh;
  fill(x,y,w,h,GRAY_L); doc.rect(x,y,w,h).lineWidth(0.5).stroke(color);
  fill(x,y,w,16,color);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(title,x+6,y+4,{width:w-12});
  items.forEach((it,i)=>{
    doc.fillColor(MID).fontSize(7.5).font("Helvetica").text("· "+it,x+6,y+pad+14+i*lh,{width:w-12});
  });
  return y+h;
}

// ══════════════════════════════════════════════════════════════════════════
// PAGE 1 — COVER
// ══════════════════════════════════════════════════════════════════════════
doc.addPage({size:"A4",margins:{top:0,bottom:0,left:0,right:0}}); pageNum++;

fill(0,0,PW,285,DARK); doc.rect(0,0,5,285).fill(TEAL);
doc.fillColor(TEAL).fontSize(42).font("Helvetica-Bold").text("ResidePro",ML,52);
doc.fillColor(WHITE).fontSize(16).font("Helvetica").text("Full Breakdown: Features, User Journeys & Architecture",ML,104);
doc.fillColor(MUTED).fontSize(8.5).font("Helvetica")
  .text("A complete technical and functional reference for the ResidePro Hostel Investment Platform.",ML,132,{width:CW});

// quick metric row
const metrics = [["22","DB Tables"],["32","API Routes"],["28","UI Pages"],["6","User Roles"],["3","Live Offerings"],["4","Payment Plans"]];
const mw=(CW-metrics.length*5)/metrics.length;
metrics.forEach(([v,l],i)=>{
  const x=ML+i*(mw+5);
  fill(x,170,mw,40,"#1e293b");
  doc.fillColor(TEAL).fontSize(13).font("Helvetica-Bold").text(v,x+2,174,{width:mw-4,align:"center"});
  doc.fillColor(MUTED).fontSize(6.5).font("Helvetica").text(l,x+2,192,{width:mw-4,align:"center"});
});

fill(0,285,PW,PH-285,WHITE); cy=300;

doc.fillColor(DARK).fontSize(11).font("Helvetica-Bold").text("Document Contents",ML,cy); cy+=17;
const toc=[
  ["1","Cover & Contents","This page"],
  ["2","System Architecture","Tech stack, component diagram, data flow, deployment"],
  ["3","Database Schema","All 22 tables with columns and relationships"],
  ["4","API Reference","All 32 route groups with endpoint summaries"],
  ["5","Platform Features — Admin Roles","Super Admin, Uni Admin, Property Manager, Finance Officer"],
  ["6","Platform Features — Investor & Auditor","Full investor journey, auditor access"],
  ["7","User Journey Maps","Step-by-step flows for each of the 6 roles"],
  ["8–9","Detailed Investor Journey","End-to-end with sub-steps and system responses"],
  ["10","Security Architecture","Auth, RBAC, payment security, input validation"],
  ["11","Financial Module Deep-Dive","Simulation engine, Paystack integration, installment maths"],
  ["12","Reporting & Data Export","All reports, CSV export, role access"],
];
toc.forEach(([pg,title,desc],i)=>{
  need(17);
  fill(ML,cy,CW,16,i%2===0?GRAY_L:WHITE);
  fill(ML,cy,24,16,TEAL);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(pg,ML,cy+4,{width:24,align:"center"});
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+30,cy+4,{width:165});
  doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica").text(desc,ML+200,cy+4,{width:CW-205});
  cy+=16;
});
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 2 — SYSTEM ARCHITECTURE
// ══════════════════════════════════════════════════════════════════════════
newPage("System Architecture");

secBar("TECHNOLOGY STACK");
const stackW=(CW-15)/4;
[
  ["Frontend",["React 18","Vite 5","Tailwind CSS","shadcn/ui components","TanStack Query v5","React Router v6"]],
  ["Backend", ["Express 5","TypeScript","Drizzle ORM","Zod validation","Pino logging","ESBuild bundler"]],
  ["Data",    ["PostgreSQL (primary DB)","Drizzle migrations","Server-side sessions","Cloud object storage","OpenAPI spec + orval codegen"]],
  ["Auth & Pay",["OIDC / PKCE protocol","HTTP-only signed cookies","Paystack gateway","HMAC-SHA512 webhooks","Role-based middleware","KYC document upload"]],
].forEach(([title,lines],i)=>{
  const tx=ML+i*(stackW+5);
  archBox(title,lines,tx,cy,stackW, i===0?TEAL:i===1?INDIGO:i===2?GREEN:AMBER);
});
{ let max=0; [6,5,5,6].forEach((n)=>{const h=16+8+n*13+8;if(h>max)max=h;}); cy+=max; } cy+=8;

secBar("COMPONENT ARCHITECTURE");
need(180);
// Browser layer
fill(ML,cy,CW,24,SLATE);
doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text("Browser  (React + Vite SPA)",ML+10,cy+8,{width:CW-20});
cy+=24;

// Three columns: Investor UI | Admin UI | Public
const tCW=(CW-10)/3;
[[TEAL,"Investor UI",["Landing page","Marketplace","Simulator modal","EOI submission","My Applications","My Payments","Portfolio / Ownership","KYC registration"]],
 [DARK,"Admin UI",["Dashboard","Residences & Rooms","Bed spaces","Offerings management","KYC review queue","EOI applications","Ownership records","Reports & statements","Notices","Settings / Audit log"]],
 [INDIGO,"Shared / Auth",["Login (OIDC redirect)","Session hook (useAuth)","Role guards","Notice inbox","Not-found page","OpenAPI client (orval-generated)","TanStack Query cache"]],
].forEach(([col,title,items],i)=>{
  archBox(title,items,ML+i*(tCW+5),cy,tCW,col);
});
const colH = Math.max(
  8+8+8*13+8,  // investor
  8+8+10*13+8, // admin
  8+8+7*13+8   // shared
);
cy+=colH+8;

// Arrow down
need(12); fill(ML+CW/2-1,cy,2,12,TEAL); cy+=14;

// API layer
fill(ML,cy,CW,20,DARK);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold")
  .text("API Server  (Express 5 · TypeScript · Port 8080)",ML+10,cy+6,{width:CW-20}); cy+=20;

// Route groups
need(28);
const rgW=(CW-15)/4;
[
  [TEAL,"Auth & Users","auth, users, roles, kyc, storage"],
  [INDIGO,"Properties","residences, floors, rooms, bed-spaces, occupancy"],
  [GREEN,"Offerings","offerings, marketplace, investor-offerings, offering-applications"],
  [AMBER,"Finance","payments, reports, revenue, expenses, periods, statements, ownership"],
].forEach(([col,title,routes],i)=>{
  const rx=ML+i*(rgW+5);
  fill(rx,cy,rgW,42,col);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(title,rx+5,cy+5,{width:rgW-10});
  doc.fillColor("rgba(255,255,255,0.8)").fontSize(7).font("Helvetica").text(routes,rx+5,cy+20,{width:rgW-10,lineGap:1});
});
cy+=50;

// Arrow down
need(12); fill(ML+CW/2-1,cy,2,12,TEAL); cy+=14;

// Data layer
need(26);
const dlW=(CW-10)/2;
[[TEAL,"PostgreSQL",["22 relational tables","Drizzle ORM + migrations","Parameterised queries only","Sessions table","Partial unique indexes"]],
 [DARK,"Object Storage",["KYC document uploads","Public + private bucket separation","Signed URL generation","Per-user access control"]],
].forEach(([col,title,items],i)=>{
  archBox(title,items,ML+i*(dlW+10),cy,dlW,col);
});
cy+=16+8*13+6;

secBar("REQUEST / RESPONSE DATA FLOW");
const flowSteps=[
  "Browser sends request with session cookie","requireAuth verifies session in PostgreSQL",
  "requireRoles() checks user.role against route guard","Route handler validates input (Zod schema)",
  "Drizzle ORM executes parameterised SQL","Response serialised as JSON and returned",
];
const fsW=(CW-flowSteps.length*4)/flowSteps.length;
flowSteps.forEach((s,i)=>{
  need(36);
  const fx=ML+i*(fsW+4);
  fill(fx,cy,fsW,32,i%2===0?SLATE:TEAL);
  doc.fillColor(WHITE).fontSize(7).font("Helvetica-Bold").text(String(i+1),fx+3,cy+3,{width:12});
  doc.fillColor(WHITE).fontSize(7).font("Helvetica").text(s,fx+3,cy+14,{width:fsW-6,lineGap:1});
  if(i<flowSteps.length-1){fill(fx+fsW,cy+14,4,4,AMBER);}
});
cy+=42;
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 3 — DATABASE SCHEMA
// ══════════════════════════════════════════════════════════════════════════
newPage("Database Schema — All 22 Tables");
body("ResidePro uses a relational PostgreSQL database managed by Drizzle ORM. All tables use snake_case naming. Timestamps are timestamptz. Foreign keys enforce referential integrity.");

secBar("CORE IDENTITY & AUTH TABLES");
const schW=[140,110,CW-254];
tableHdr(["Table  /  Column","Type / Constraint","Purpose"],schW);
const authRows=[
  ["users","id serial PK, replit_user_id text UNIQUE, email, first_name, last_name, full_name, role, profile_image_url, created_at","Platform accounts. role default 'investor'. Used for session lookup and RBAC."],
  ["sessions","sid text PK, sess jsonb, expire timestamptz","Express session store. Validated on every protected request."],
  ["roles","id serial PK, name text UNIQUE, display_name, description","Role definitions referenced by users.role column."],
];
authRows.forEach(([t,c,d],i)=>tableRow([t,c,d],schW,i%2===0));
gap();

secBar("PROPERTY & RESIDENCE TABLES");
tableHdr(["Table  /  Column","Type / Constraint","Purpose"],schW);
const propRows=[
  ["residences","id serial PK, name, code, campus, address, building_name, total_rooms int, beds_per_room int, total_bed_spaces int, saleable_bed_spaces int, reserved_bed_spaces int, gender_designation, residence_type, status, management_company, amenities, operational_notes","Top-level hostel building registry."],
  ["floors","id serial PK, residence_id → residences, floor_number int, name, description","Physical floor within a residence."],
  ["rooms","id serial PK, floor_id → floors, residence_id → residences, room_number, room_type, total_beds int, status, notes","Individual rooms. Linked to both floor and residence for query flexibility."],
  ["bed_spaces","id serial PK, room_id → rooms, residence_id → residences, label, status (available/occupied/maintenance), is_saleable bool, notes","Granular bed-space inventory. Drives availability calculations."],
  ["occupancy_snapshots","id serial PK, residence_id → residences, snapshot_date date, total_beds int, occupied_beds int, vacant_beds int, occupancy_rate decimal","Point-in-time occupancy records for trend reporting."],
];
propRows.forEach(([t,c,d],i)=>tableRow([t,c,d],schW,i%2===0));
gap();

secBar("INVESTMENT & OFFERING TABLES");
tableHdr(["Table  /  Column","Type / Constraint","Purpose"],schW);
const offerRows=[
  ["offerings","id serial PK, name, residence_id → residences, offering_type (outright/lease/equity/debt), total_bed_spaces_available int, public_quota int, trinity_quota int, unit_price_placeholder decimal, status (open/closed/draft), opening_date, closing_date, notes","Investment offering listings. Bed quotas split between public and Trinity Group."],
  ["offering_applications","id serial PK, offering_id → offerings, investor_id → investors, beds_requested int, payment_plan text, total_amount decimal, status (pending/approved/paid/rejected), rejection_reason, installments_paid int DEFAULT 0, last_paid_at timestamptz, reviewed_by, reviewed_at, created_at, updated_at","EOI submissions. Tracks the full lifecycle from submission through payment completion."],
  ["investors","id serial PK, full_name, email, phone, address, investor_type, organisation_name, replit_user_id UNIQUE, is_trinity_member bool, notes, created_at","Verified investor profiles. Created when KYC is approved."],
  ["investor_registrations","id serial PK, replit_user_id, full_name, email, phone, address, investor_type, id_document_type, id_document_path, kyc_status (pending/verified/rejected), kyc_notes, nin, reviewed_by, reviewed_at","KYC applications. Separate from investors table — registration is the application; investors is the verified record."],
  ["ownership_records","id serial PK, investor_id → investors, residence_id → residences, offering_id → offerings, bed_spaces_owned int, purchase_date date, source_type text, amount decimal, status (active/inactive), created_at","Ownership registry created on full payment completion."],
];
offerRows.forEach(([t,c,d],i)=>tableRow([t,c,d],schW,i%2===0));
gap();

secBar("FINANCIAL TABLES");
tableHdr(["Table  /  Column","Type / Constraint","Purpose"],schW);
const finRows=[
  ["payments","id serial PK, offering_application_id → offering_applications, investor_id → investors, paystack_reference text UNIQUE, amount decimal, installment_number int, status (pending/success/failed), paid_at timestamptz, created_at — PARTIAL UNIQUE INDEX on (offering_application_id, installment_number) WHERE status='pending'","Paystack transaction ledger. One row per payment attempt."],
  ["financial_periods","id serial PK, residence_id → residences, name, period_type, start_date date, end_date date, status, notes","Academic/fiscal periods. Context for revenue and expense records."],
  ["revenue_records","id serial PK, residence_id → residences, period_id → financial_periods, category, amount decimal, description, recorded_by, record_date date","Revenue entries (rental income, service fees, etc.)."],
  ["expense_records","id serial PK, residence_id → residences, period_id → financial_periods, category, amount decimal, description, recorded_by, record_date date","Expense entries (maintenance, utilities, management fees)."],
  ["investor_statements","id serial PK, investor_id → investors, offering_id → offerings, period_id → financial_periods, opening_balance, closing_balance, revenue_share, expenses_allocated, net_return, generated_at","Per-investor financial statements for a period."],
  ["system_settings","id serial PK, key text UNIQUE, value text, description, category, updated_by, created_at, updated_at","Key-value config store. Used for payment plan surcharge rates."],
];
finRows.forEach(([t,c,d],i)=>tableRow([t,c,d],schW,i%2===0));
gap();

secBar("COMMUNICATION & AUDIT TABLES");
tableHdr(["Table  /  Column","Type / Constraint","Purpose"],schW);
const commRows=[
  ["notices","id serial PK, title, content, status (draft/published), target_user_id text NULLABLE, target_role text NULLABLE, created_by, created_at","In-app notifications. Targeted (targetUserId set) or broadcast (targetRole set or both null for all)."],
  ["audit_logs","id serial PK, actor_id, action text, entity_type, entity_id, old_value jsonb, new_value jsonb, ip_address, created_at","Immutable audit trail for all significant state changes."],
];
commRows.forEach(([t,c,d],i)=>tableRow([t,c,d],schW,i%2===0));
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 4 — API REFERENCE
// ══════════════════════════════════════════════════════════════════════════
newPage("API Reference — All Route Groups");
body("All routes are prefixed /api. Protected routes require a valid session cookie. Role guards are applied at the router level via requireRoles() middleware before individual handlers.");

secBar("AUTH & IDENTITY ROUTES");
const apiW=[140,70,CW-214];
tableHdr(["Endpoint","Method","Description"],apiW);
[["GET /api/auth/user","GET","Returns current session user (id, email, name, role, profileImageUrl)"],
 ["GET /api/login","GET","Initiates OIDC/PKCE login flow → redirects to SSO provider"],
 ["GET /api/callback","GET","Handles OIDC callback, creates/updates user record, sets session cookie"],
 ["GET /api/logout","GET","Destroys session, redirects to SSO end-session URL"],
 ["GET /api/demo-login/:role","GET","One-click demo login for any of the 6 roles (development/demo mode)"],
 ["GET/POST /api/kyc/*","GET/POST","KYC submission, document upload, admin review (approve/reject), status fetch"],
 ["GET /api/users","GET","Admin: paginated user list with role filter (requireRoles: all staff)"],
 ["PATCH /api/users/:id/role","PATCH","Admin: change a user's role (requireRoles: super_admin)"],
 ["GET /api/roles","GET","Returns all available role definitions"],
].forEach(([e,m,d],i)=>tableRow([e,m,d],apiW,i%2===0));
gap();

secBar("PROPERTY MANAGEMENT ROUTES");
tableHdr(["Endpoint","Method","Description"],apiW);
[["GET/POST /api/residences","GET/POST","List all residences; create new residence (admin only)"],
 ["GET/PUT/DELETE /api/residences/:id","GET/PUT/DELETE","Get, update, or delete a single residence"],
 ["GET/POST /api/residences/:id/floors","GET/POST","List floors; add a floor to a residence"],
 ["GET/POST /api/residences/:id/rooms","GET/POST","List rooms; add room to a floor"],
 ["GET /api/bed-spaces","GET","List bed spaces with filters (residence, room, status, is_saleable)"],
 ["PATCH /api/bed-spaces/:id","PATCH","Update bed space status (available/occupied/maintenance)"],
 ["GET/POST /api/occupancy","GET/POST","Get occupancy snapshots; record a new occupancy snapshot"],
].forEach(([e,m,d],i)=>tableRow([e,m,d],apiW,i%2===0));
gap();

secBar("OFFERING & MARKETPLACE ROUTES");
tableHdr(["Endpoint","Method","Description"],apiW);
[["GET /api/marketplace","GET","Public: list all open offerings with residence details (no auth required)"],
 ["GET /api/marketplace/:id","GET","Public: full offering detail including payment plan options"],
 ["GET/POST /api/offerings","GET/POST","Admin: list all offerings; create new offering"],
 ["GET/PUT/PATCH /api/offerings/:id","GET/PUT/PATCH","Admin: get, update, or close an offering"],
 ["GET/POST /api/investor-offerings","GET/POST","Investor: browse offerings; get detail for authenticated investor view"],
 ["POST /api/investor-portal/apply","POST","Investor: submit EOI application (requireKYCApproved)"],
 ["GET /api/investor-portal/applications","GET","Investor: list own EOI applications"],
 ["GET/POST /api/offering-applications","GET/POST","Admin: list all applications; create (admin-initiated)"],
 ["PATCH /api/offering-applications/:id","PATCH","Admin: approve or reject application with optional reason"],
].forEach(([e,m,d],i)=>tableRow([e,m,d],apiW,i%2===0));
gap();

secBar("PAYMENT & FINANCIAL ROUTES");
tableHdr(["Endpoint","Method","Description"],apiW);
[["POST /api/investor/payments/initiate","POST","Investor: initiate Paystack transaction for next installment"],
 ["GET /api/investor/payments/my-payments","GET","Investor: own payment history"],
 ["POST /api/webhooks/paystack","POST","Paystack webhook (raw body, HMAC-SHA512 verified, no session required)"],
 ["GET /api/reports/payments","GET","Staff: full payment ledger with filters (requireRoles: all staff)"],
 ["GET /api/reports/kyc","GET","Staff: KYC status counts and individual records"],
 ["GET /api/reports/ownership","GET","Staff: ownership registry"],
 ["GET/POST /api/revenue","GET/POST","Admin: revenue records CRUD"],
 ["GET/POST /api/expenses","GET/POST","Admin: expense records CRUD"],
 ["GET/POST /api/periods","GET/POST","Admin: financial period management"],
 ["GET/POST /api/statements","GET/POST","Admin: investor statements generation and retrieval"],
 ["GET/POST /api/ownership","GET/POST","Admin: ownership records CRUD"],
 ["GET /api/settings/payment-plans","GET","Public: get payment plan configs (used by simulator)"],
 ["PUT /api/settings/payment-plans","PUT","Finance Officer / Super Admin: update surcharge rates"],
].forEach(([e,m,d],i)=>tableRow([e,m,d],apiW,i%2===0));
gap();

secBar("UTILITY ROUTES");
tableHdr(["Endpoint","Method","Description"],apiW);
[["GET/POST /api/notices","GET/POST","Admin: create/list notices; investor: get own notices"],
 ["GET/POST /api/audit","GET/POST","Admin: audit log with action/entity filters"],
 ["POST /api/storage/upload","POST","Authenticated: upload file to object storage, returns URL"],
 ["GET /api/storage/:key","GET","Authenticated: retrieve stored file (with access validation)"],
 ["GET /api/dashboard","GET","Admin: aggregated dashboard stats (beds, investors, revenue, applications)"],
 ["GET /api/health","GET","Health check endpoint — returns {status:'ok'}"],
].forEach(([e,m,d],i)=>tableRow([e,m,d],apiW,i%2===0));
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 5 — ADMIN FEATURES
// ══════════════════════════════════════════════════════════════════════════
newPage("Platform Features — Admin Roles");

// Super Admin
secBar("SUPER ADMIN  ──  Full Platform Control", DARK);
body("Unrestricted access across all universities, all data, and all configuration. The only role that can promote users and create university-level records.");
twoBul([
  "Create & manage universities, residences, floors, rooms, bed spaces",
  "Assign and change user roles across all accounts",
  "Create, edit, and close any investment offering",
  "Configure payment plan surcharge rates (live effect)",
  "Full KYC review queue — approve or reject with notes",
  "Full EOI application review — approve or reject any application",
  "Access all financial reports (payments, KYC, EOI, ownership)",
  "Create broadcast and targeted in-app notices",
  "View complete audit log for all platform actions",
  "Dashboard: aggregate stats across all residences and investors",
  "Manage financial periods, revenue records, expense records",
  "Generate and view investor statements",
],DARK);
gap();

// University Admin
secBar("UNIVERSITY ADMIN  ──  Scoped to One Institution", INDIGO);
body("Manages everything within their assigned university's hostel portfolio. Cannot access data from other universities.");
twoBul([
  "View all residences and bed spaces at their university",
  "Add and edit residence buildings for their university",
  "Create and manage investment offerings for their residences",
  "Set offering type, bed count, price, yield rate, and close date",
  "Review EOI application queue for all their offerings",
  "Approve or reject applications with written reason",
  "View KYC status for investors applying to their offerings",
  "Access scoped financial reports (their university only)",
  "View payment progress for investors in their offerings",
  "View ownership records for their residences",
],INDIGO);
gap();

// Property Manager
secBar("PROPERTY MANAGER  ──  Operational Property Focus", AMBER);
body("Handles day-to-day property operations and processes incoming EOI applications. Works within a single university's data scope.");
twoBul([
  "View residence details: total beds, saleable beds, occupancy",
  "Monitor bed availability figures across all offerings",
  "Record and review occupancy snapshots for trend analysis",
  "Process the EOI application queue — approve or reject",
  "Verify investor KYC status before approving applications",
  "View installment progress (e.g., 2 of 4 paid) per investor",
  "Access application and payment reports for their university",
  "View ownership records for managed residences",
  "Cannot create offerings (University Admin responsibility)",
  "Cannot modify payment plans or surcharge rates",
],AMBER);
gap();

// Finance Officer
secBar("FINANCE OFFICER  ──  Financial Control & KYC Authority", GREEN);
body("Holds KYC approval authority and controls payment plan configuration. Primary role for financial reporting and compliance.");
twoBul([
  "Full KYC review queue — approve or reject with written notes",
  "Access uploaded identity documents from object storage",
  "Configure payment plan surcharge rates (affects all new EOIs immediately)",
  "Enable or disable payment plan tiers",
  "Full payments report — all Paystack transactions with CSV export",
  "Installment tracker — who has paid how many of their plan",
  "KYC status compliance report with counts and drill-down",
  "Revenue summary by offering, university, and period",
  "EOI application volume and status breakdown report",
  "Ownership registry report with acquisition details",
  "View failed and disputed payment records",
  "Cannot approve EOI applications (not their responsibility)",
],GREEN);
gap();

secBar("ADMIN DASHBOARD — SHARED FEATURES");
bul("Stats Overview","Aggregate counts: total residences, total beds, saleable beds, occupied beds, open offerings, pending applications, active investors, total revenue.");
bul("Residence Detail","Drill into any residence: floor-by-floor breakdown, room list, individual bed-space status, historical occupancy chart.");
bul("Audit Log","Immutable log of all state changes with actor, action, entity, old value, new value, and timestamp. Filterable by action type and date range.");
bul("Notices Inbox","Receive and view all platform and role-targeted notices.");
bul("Investor Detail","Admin view of individual investor: KYC details, all EOI applications, all payments, and ownership records.");
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 6 — INVESTOR + AUDITOR FEATURES
// ══════════════════════════════════════════════════════════════════════════
newPage("Platform Features — Investor & Auditor");

secBar("INVESTOR  ──  Self-Service Investment Portal", TEAL);
body("The primary end-user. Complete self-service journey from account creation through KYC verification, marketplace browsing, financial simulation, EOI submission, and Paystack payment.");

secBar("Investor: Registration & KYC", TEAL);
bul("Account Creation","Logs in via OIDC/PKCE SSO. Investor role assigned automatically on first login.",TEAL);
bul("KYC Form","Full legal name, date of birth, nationality, BVN, NIN (Nigeria), and residential address.",TEAL);
bul("Document Upload","Up to three identity documents uploaded via POST /api/storage/upload. Stored in cloud object storage with per-user access control.",TEAL);
bul("KYC Submission","Application sent to Finance Officer / Super Admin review queue. Status: pending.",TEAL);
bul("Status Tracking","Real-time KYC status visible on investor dashboard: pending / approved / rejected with rejection reason.",TEAL);
bul("Resubmission","Rejected investors can correct details and resubmit without creating a new account.",TEAL);
bul("Gate Enforcement","All transactional routes (EOI submission, payment initiation) return HTTP 403 until KYC status is approved.",TEAL);
gap();

secBar("Investor: Marketplace & Simulation", TEAL);
bul("Offering Listings","Browse all active offerings: name, type (Equity/Debt/Hybrid/REIT-style), price per bed, yield rate, available beds, close date.",TEAL);
bul("Offering Detail","Expand any listing for full prospectus: minimum investment, payment plan options, terms, and linked residence info.",TEAL);
bul("Simulator Modal","Opens on any listing. Select beds and payment plan for instant projection.",TEAL);
bul("Simulation Output","Base total, surcharge amount, grand total, per-installment amounts (exact residual on final), projected annual return, break-even estimate.",TEAL);
bul("Plan Comparison","Switch between all 4 plans in the modal to compare cost-of-capital instantly.",TEAL);
gap();

secBar("Investor: EOI, Payments & Portfolio", TEAL);
bul("EOI Submission","Select beds (1 to available), choose plan, review total, submit. Beds are soft-reserved on submission.",TEAL);
bul("My Applications","Tab showing all submitted EOIs: status badge, beds, plan, total, installment progress, and rejection reason.",TEAL);
bul("Pay Now","Appears on Approved applications. Calls POST /api/investor/payments/initiate, redirects to Paystack checkout.",TEAL);
bul("My Payments","Tab showing full payment history: offering, amount, installment number, status (pending/success/failed), date.",TEAL);
bul("Portfolio","View all active ownership records: residence, bed-spaces owned, amount paid, acquisition date.",TEAL);
bul("Investor Statements","View generated financial statements showing revenue share, expenses allocated, and net return per period.",TEAL);
bul("Notices","Receive targeted in-app notices for KYC status changes, EOI decisions, payment confirmations, and disputes.",TEAL);
gap();

secBar("AUDITOR  ──  Read-Only Compliance Access", ROSE);
body("Provides a compliance-grade read-only window into the entire platform for regulatory, internal audit, and AML purposes. Cannot modify any data.");
twoBul([
  "Full read-only access to the Payments Report (all transactions, CSV export)",
  "KYC audit trail — all applications, reviewer, decision, and timestamp",
  "EOI application report — all submissions with status history",
  "Ownership registry — complete investment ownership ledger",
  "User list and role assignments for access control auditing",
  "Cannot approve/reject KYC or EOI applications",
  "Cannot modify any settings, offerings, or user roles",
  "Cannot initiate or influence any financial transactions",
  "Cannot create or send notices",
  "All write operations return HTTP 403 Forbidden for Auditor role",
],ROSE);
gap();

secBar("NOTICE SYSTEM — CROSS-ROLE");
bul("Broadcast","Super Admin creates a notice with no targetUserId/targetRole — visible to all users.");
bul("Role-Targeted","Set targetRole = 'investor' to reach all investors, or 'finance_officer' for finance team.");
bul("User-Targeted","Set targetUserId to a specific user's ID for individual notifications (e.g., KYC approved, payment confirmed).");
bul("Draft → Publish","Notices can be saved as drafts before publishing. Published immediately if status = 'published'.");
bul("Automatic Notices","System auto-sends targeted notices on: KYC approval, KYC rejection, EOI approval, EOI rejection, payment success, payment failed, dispute.");
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 7 — USER JOURNEY MAPS (OVERVIEW)
// ══════════════════════════════════════════════════════════════════════════
newPage("User Journey Maps");

const journeyData=[
  [DARK,"SUPER ADMIN",[
    "Login via SSO → Dashboard loads with aggregate stats",
    "Navigate to Residences → Create or edit hostel buildings",
    "Navigate to Offerings → Launch a new investment offering",
    "Navigate to KYC → Review pending applications → Approve / Reject",
    "Navigate to Applications → Approve / Reject EOI applications",
    "Navigate to Settings → Adjust payment plan surcharge rates",
    "Navigate to Reports → Export payments / ownership CSV",
    "Navigate to Notices → Send broadcast or targeted notice",
    "Navigate to Audit Log → Review all recent platform activity",
  ]],
  [INDIGO,"UNIVERSITY ADMIN",[
    "Login → Dashboard scoped to university",
    "Navigate to Residences → View / add buildings for university",
    "Navigate to Offerings → Create new investment offering",
    "Navigate to Applications → Review incoming EOI queue",
    "Open application → Check investor KYC status → Approve / Reject",
    "Navigate to Reports → View scoped payment and ownership data",
  ]],
  [AMBER,"PROPERTY MANAGER",[
    "Login → Dashboard with property occupancy overview",
    "Navigate to Residences → Monitor bed availability figures",
    "Navigate to Applications → Process EOI application queue",
    "Open application → Verify KYC → Approve or Reject with note",
    "View installment progress for approved investors",
    "Record occupancy snapshot for end-of-period reporting",
  ]],
  [GREEN,"FINANCE OFFICER",[
    "Login → Dashboard with financial overview",
    "Navigate to KYC → Review and approve / reject applications",
    "Navigate to Settings → Update payment plan surcharge rates",
    "Navigate to Reports → Payments ledger → Export CSV",
    "Review KYC compliance report and installment tracker",
    "Verify ownership registry for completed investments",
  ]],
  [TEAL,"INVESTOR",[
    "Login (SSO) → Investor dashboard → KYC prompt if not registered",
    "Complete KYC form + document upload → Submit → Await approval",
    "KYC approved → Marketplace access unlocked",
    "Browse offerings → Open detail → Run simulator",
    "Submit EOI: select beds + plan → Confirm total → Submit",
    "Await approval (Property Manager / University Admin reviews)",
    "EOI approved → Pay Now button appears",
    "Click Pay Now → Paystack checkout → Complete payment",
    "Installment counter updates → Repeat for each installment",
    "Full payment complete → Ownership record created → Notice received",
  ]],
  [ROSE,"AUDITOR",[
    "Login → Reports dashboard (only accessible section)",
    "Open Payments Report → Review all transactions → Export CSV",
    "Open KYC Report → Review submission and decision history",
    "Open Ownership Registry → Verify active ownership records",
    "Review user list to confirm correct role assignments",
  ]],
];

journeyData.forEach(([color,role,steps])=>{
  need(steps.length*17+35);
  fill(ML,cy,CW,20,color);
  doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(role,ML+10,cy+6,{width:CW-20});
  cy+=20;
  const stepW=(CW-steps.length*3)/steps.length;
  steps.forEach((s,i)=>{
    const sx=ML+i*(stepW+3);
    fill(sx,cy,stepW,30,i%2===0?color:"#1e293b");
    doc.fillColor(WHITE).fontSize(6.5).font("Helvetica-Bold").text(String(i+1),sx+2,cy+2,{width:12});
    doc.fillColor("rgba(255,255,255,0.9)").fontSize(6.5).font("Helvetica").text(s,sx+2,cy+12,{width:stepW-4,lineGap:1});
  });
  cy+=36;
});
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 8 — INVESTOR JOURNEY DEEP-DIVE (PART 1)
// ══════════════════════════════════════════════════════════════════════════
newPage("Investor Journey — Deep Dive (Part 1 of 2)", TEAL);

secBar("PHASE 1 — REGISTRATION & AUTHENTICATION", TEAL);
const phase1=[
  ["1.1","Visit Landing Page","User visits the platform URL. The landing page is publicly accessible. No login required to view the page or read offering listings."],
  ["1.2","Initiate Login","User clicks the Login button. Browser is redirected to GET /api/login which starts the OIDC/PKCE flow."],
  ["1.3","SSO Authentication","User authenticates with the SSO provider. A signed identity token is returned to the callback URL."],
  ["1.4","Callback Processing","GET /api/callback verifies the token, upserts the user record in the users table (role defaults to 'investor' for new accounts), and creates a server-side session."],
  ["1.5","Session Cookie","A signed HTTP-only session cookie is set on the browser. All subsequent requests include this cookie for authentication."],
  ["1.6","Redirect","User is redirected to the investor dashboard. If first login, a KYC registration prompt is shown."],
];
phase1.forEach(([id,title,desc],i)=>{
  need(38);
  fill(ML,cy,32,32,i%2===0?TEAL:DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(id,ML+2,cy+10,{width:28,align:"center"});
  fill(ML+32,cy,CW-32,32,GRAY_L);
  doc.rect(ML+32,cy,CW-32,32).lineWidth(0.5).stroke(BORDER);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+40,cy+4,{width:CW-48});
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ML+40,cy+16,{width:CW-48,lineGap:1});
  cy+=36;
});
gap(4);

secBar("PHASE 2 — KYC SELF-SERVICE VERIFICATION", TEAL);
const phase2=[
  ["2.1","Open KYC Form","User navigates to the KYC registration page. Form fields: full name, date of birth, nationality, BVN (11 digits), NIN (11 digits), investor type (individual/corporate), address."],
  ["2.2","Upload Documents","User uploads identity documents via the file upload component. POST /api/storage/upload streams files to cloud object storage. Returns a secure URL stored as id_document_path."],
  ["2.3","Submit Application","POST /api/kyc/submit creates a row in investor_registrations with status='pending'. Investor sees a 'Pending Review' status badge on their dashboard."],
  ["2.4","Admin Reviews","A Finance Officer or Super Admin opens the KYC review queue. They see the full submission including document previews."],
  ["2.5","Approval","PATCH /api/kyc/:id/review with {status:'verified'} creates a row in the investors table (the verified profile). In-app notice sent to investor: 'Your KYC has been approved.'"],
  ["2.6","Rejection","PATCH with {status:'rejected', notes:'...'} sets kyc_status='rejected'. In-app notice includes the rejection reason. Investor can resubmit after correcting details."],
  ["2.7","Gate Lift","Once kyc_status='verified', the requireKYCApproved middleware no longer blocks the investor. EOI submission and payment routes become accessible."],
];
phase2.forEach(([id,title,desc],i)=>{
  need(40);
  fill(ML,cy,32,34,i%2===0?TEAL:DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(id,ML+2,cy+11,{width:28,align:"center"});
  fill(ML+32,cy,CW-32,34,GRAY_L);
  doc.rect(ML+32,cy,CW-32,34).lineWidth(0.5).stroke(BORDER);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+40,cy+4,{width:CW-48});
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ML+40,cy+17,{width:CW-48,lineGap:1});
  cy+=38;
});
gap(4);

secBar("PHASE 3 — MARKETPLACE DISCOVERY & SIMULATION", TEAL);
const phase3=[
  ["3.1","Browse Marketplace","GET /api/marketplace returns all offerings with status='open'. Each card shows: name, offering type, price per bed, yield rate, available beds, close date."],
  ["3.2","View Detail","Expanding an offering fetches GET /api/marketplace/:id with full terms, linked residence info, and all payment plan options with their surcharge rates."],
  ["3.3","Open Simulator","The OfferingSimulator modal opens client-side. Investor selects bed count (1–available) and payment plan."],
  ["3.4","Simulation Calculation","Client-side calculation: base = beds × price_per_bed. Total = base × (1 + surcharge/100). For N installments: non-final = Math.floor((total/N)×100)/100; final = total − sum(prior installments). Projected return = total × yield_rate."],
  ["3.5","Plan Comparison","Investor can toggle between Lump Sum, 4-installment, and 12-installment in real time to compare the total cost-of-capital and installment size."],
];
phase3.forEach(([id,title,desc],i)=>{
  need(38);
  fill(ML,cy,32,32,i%2===0?TEAL:SLATE);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(id,ML+2,cy+10,{width:28,align:"center"});
  fill(ML+32,cy,CW-32,32,GRAY_L);
  doc.rect(ML+32,cy,CW-32,32).lineWidth(0.5).stroke(BORDER);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+40,cy+4,{width:CW-48});
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ML+40,cy+16,{width:CW-48,lineGap:1});
  cy+=36;
});
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 9 — INVESTOR JOURNEY DEEP-DIVE (PART 2)
// ══════════════════════════════════════════════════════════════════════════
newPage("Investor Journey — Deep Dive (Part 2 of 2)", TEAL);

secBar("PHASE 4 — EOI APPLICATION SUBMISSION", TEAL);
const phase4=[
  ["4.1","Validate Prerequisites","requireKYCApproved middleware confirms investor has a verified KYC record. If not, returns HTTP 403 with a clear message."],
  ["4.2","Submit EOI","POST /api/investor-portal/apply with {offeringId, bedsRequested, paymentPlan, totalAmount}. Server validates: beds ≤ available_beds; no duplicate active EOI for this investor+offering."],
  ["4.3","Record Created","Row inserted into offering_applications with status='pending', installments_paid=0. Investor's My Applications tab updates immediately."],
  ["4.4","Admin Notification","Property Manager and University Admin see the new application in their review queue. Admin can see investor name, KYC badge, beds, plan, and calculated total."],
  ["4.5","Approval","PATCH /api/offering-applications/:id with {status:'approved'}. updated_at set. Targeted in-app notice sent to investor: 'Your application has been approved.'"],
  ["4.6","Rejection","PATCH with {status:'rejected', rejectionReason:'...'}. Investor receives notice with reason. Can reapply to the same offering if beds are still available."],
];
phase4.forEach(([id,title,desc],i)=>{
  need(38); fill(ML,cy,32,32,i%2===0?TEAL:DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(id,ML+2,cy+10,{width:28,align:"center"});
  fill(ML+32,cy,CW-32,32,GRAY_L); doc.rect(ML+32,cy,CW-32,32).lineWidth(0.5).stroke(BORDER);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+40,cy+4,{width:CW-48});
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ML+40,cy+16,{width:CW-48,lineGap:1});
  cy+=36;
});
gap(4);

secBar("PHASE 5 — PAYSTACK PAYMENT PROCESSING", TEAL);
const phase5=[
  ["5.1","Pay Now Click","Investor clicks Pay Now on an Approved application. POST /api/investor/payments/initiate called with {offeringApplicationId}."],
  ["5.2","Installment Calculation","Server fetches all prior successful payments for this application. Determines installment number N = count(distinct installmentNumber) + 1. Amount: if N < total installments → Math.floor((total/count)×100)/100; if final → exact residual."],
  ["5.3","Paystack API Call","Server calls Paystack Transactions Initialize API with amount (in kobo), email, reference (UUID), callback_url. Returns {authorization_url, reference}."],
  ["5.4","Pending Row","Row inserted into payments: status='pending', paystack_reference, amount, installment_number. Partial unique index prevents concurrent duplicate for same installment."],
  ["5.5","Checkout Redirect","Investor's browser redirected to Paystack's hosted checkout at authorization_url. Card data never touches ResidePro servers."],
  ["5.6","Payment Completed","Investor completes payment on Paystack. Paystack sends POST to /api/webhooks/paystack."],
  ["5.7","Webhook Verification","express.raw() middleware preserves raw body. HMAC-SHA512 of raw body verified against X-Paystack-Signature header using PAYSTACK_SECRET_KEY. Fail-closed: returns 400 if key absent."],
  ["5.8","Idempotent State Transition","UPDATE payments SET status='success', paid_at=NOW() WHERE id=:id AND status='pending' RETURNING id. If no row returned, event already processed — silently discard."],
  ["5.9","Progress Update","offering_applications.last_paid_at = NOW(); distinct successful installment count recalculated; offering_applications.installments_paid updated."],
  ["5.10","Full Payment Check","If installments_paid ≥ total installments for plan: UPDATE offering_applications SET status='paid'; check for existing ownership record; insert ownership_records if not present (dedup guard); send investor notice 'Payment Complete — Ownership Confirmed'."],
  ["5.11","Failed Payment","charge.failed event: UPDATE payments SET status='failed'. Targeted notice sent to investor. Pay Now button reactivates for retry."],
];
phase5.forEach(([id,title,desc],i)=>{
  need(40); fill(ML,cy,32,34,i%2===0?TEAL:SLATE);
  doc.fillColor(WHITE).fontSize(7.5).font("Helvetica-Bold").text(id,ML+2,cy+12,{width:28,align:"center"});
  fill(ML+32,cy,CW-32,34,GRAY_L); doc.rect(ML+32,cy,CW-32,34).lineWidth(0.5).stroke(BORDER);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(title,ML+40,cy+4,{width:CW-48});
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ML+40,cy+17,{width:CW-48,lineGap:1});
  cy+=38;
});
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 10 — SECURITY ARCHITECTURE
// ══════════════════════════════════════════════════════════════════════════
newPage("Security Architecture");

secBar("AUTHENTICATION LAYER");
bul("Protocol","OIDC with PKCE (Proof Key for Code Exchange). Eliminates authorization code interception attacks.");
bul("Sessions","Server-side session stored in PostgreSQL sessions table. Session ID transmitted via signed HTTP-only cookie — inaccessible to JavaScript.");
bul("Cookie Attributes","HttpOnly (no JS access), Secure (HTTPS only), SameSite=Lax (CSRF mitigation).");
bul("Session Validation","Every protected request: deserialise cookie → lookup sessions table → validate expiry → attach user to req.user.");
bul("Logout","Session destroyed in database. Redirect to SSO provider's end-session endpoint to invalidate the SSO token.");
gap();

secBar("ROLE-BASED ACCESS CONTROL (RBAC)");
need(20); body("Route-level RBAC via middleware chain. Three layers:");
bul("Layer 1: requireAuth","Validates session exists and is not expired. Returns HTTP 401 if missing or invalid. Applied to ALL non-public routes.");
bul("Layer 2: requireRoles(...roles)","Checks req.user.role against the permitted roles array. Returns HTTP 403 if role not in the list. Applied at the router level before all handlers in a route group.");
bul("Layer 3: requireKYCApproved","For investor transactional routes only. Queries investor_registrations for a row with kyc_status='verified'. Returns HTTP 403 with a descriptive message if not approved.");
gap();

secBar("ROLE → ROUTE ACCESS MATRIX");
const rbacW=[110,55,55,55,55,55,55];
tableHdr(["Route Group","Super Admin","Uni Admin","Prop Mgr","Finance","Investor","Auditor"],rbacW);
[["POST /api/kyc/review","✓","–","–","✓","–","–"],
 ["GET/POST /api/offerings","✓","✓","View","–","View","View"],
 ["PATCH /api/offering-applications","✓","✓","✓","–","–","–"],
 ["POST /api/investor/payments/initiate","–","–","–","–","✓","–"],
 ["GET /api/reports/*","✓","Scoped","Scoped","✓","Own","✓ R/O"],
 ["PUT /api/settings/payment-plans","✓","–","–","✓","–","–"],
 ["GET/POST /api/users","✓","–","–","–","–","–"],
 ["GET/POST /api/residences","✓","✓","View","–","–","–"],
 ["POST /api/webhooks/paystack","No auth","No auth","No auth","No auth","No auth","No auth"],
].forEach(([r,...cells],i)=>{
  need(15); fill(ML,cy,CW,14,i%2===0?GRAY_L:WHITE);
  doc.rect(ML,cy,CW,14).lineWidth(0.3).stroke(BORDER);
  doc.fillColor(TEAL).fontSize(7).font("Helvetica-Bold").text(r,ML+4,cy+3,{width:rbacW[0]-4});
  let x=ML+rbacW[0];
  cells.forEach((c,ci)=>{
    const col=c==="✓"?GREEN:c==="–"?"#94a3b8":c==="No auth"?AMBER:INDIGO;
    doc.fillColor(col).fontSize(7).font(c==="✓"?"Helvetica-Bold":"Helvetica").text(c,x+2,cy+3,{width:rbacW[ci+1]-4});
    x+=rbacW[ci+1];
  });
  cy+=14;
});
gap(6);

secBar("PAYMENT SECURITY");
bul("Raw Body Preservation","Webhook handler registered with express.raw({type:'application/json'}) BEFORE express.json(). Prevents body parser from altering the payload before HMAC verification.");
bul("HMAC-SHA512 Verification","crypto.createHmac('sha512', PAYSTACK_SECRET_KEY).update(rawBody).digest('hex') compared to X-Paystack-Signature header. Returns HTTP 400 on mismatch.");
bul("Fail-Closed","If PAYSTACK_SECRET_KEY environment variable is absent, webhook returns HTTP 400 and skips all processing — never processes unsigned events.");
bul("State Machine","Payment status transitions only: pending → success (via conditional UPDATE WHERE status='pending' WITH RETURNING check). Any other transition is a no-op.");
bul("Concurrent Initiation","Partial unique index on payments(offering_application_id, installment_number) WHERE status='pending'. Database-level protection against race conditions.");
bul("Ownership Deduplication","Before inserting ownership_records, query for existing (investor_id, offering_id) pair. Insert is skipped if record exists — prevents duplicate ownership from webhook retries.");
gap();

secBar("INPUT VALIDATION & DATA SECURITY");
twoBul([
  "All API request bodies validated with Zod schemas — malformed input → HTTP 400",
  "Drizzle ORM uses parameterised queries exclusively — no raw SQL interpolation",
  "Secrets managed via environment variables — never hardcoded in source",
  "Object storage access validated per-user before returning file URLs",
  "Uploaded file types validated server-side before storage",
  "Audit log records all significant state changes with actor ID and timestamp",
  "Admin-only routes unavailable to investor and auditor roles",
  "Investors can only access their own applications, payments, and documents",
],DARK);
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 11 — FINANCIAL MODULE
// ══════════════════════════════════════════════════════════════════════════
newPage("Financial Module Deep-Dive");

secBar("OFFERING TYPES & INVESTMENT STRUCTURES");
const offerTypes=[
  ["Equity","Investors receive a proportional ownership stake. Returns are tied to bed-space occupancy revenue and long-term capital appreciation of the hostel asset."],
  ["Debt","Investors provide capital at a fixed interest rate. Regular interest payments from rental income; principal returned at maturity. Lower risk, fixed return."],
  ["Hybrid","Combines equity participation with a guaranteed minimum debt return. Provides downside protection while retaining upside exposure to occupancy performance."],
  ["REIT-style","Pooled investment in a portfolio of hostel residences. Quarterly distributions from aggregated rental yields. Suitable for investors seeking diversification."],
  ["Outright","Direct purchase of bed-space allocation. Investor owns the bed spaces outright. Returns from occupancy income over the investment period."],
  ["Lease","Investor leases bed spaces for a fixed term. Guaranteed income stream for the lease period regardless of occupancy. Lower yield, higher certainty."],
];
const otW=(CW-8)/2;
for(let i=0;i<offerTypes.length;i+=2){
  need(52);
  [[0],[1]].forEach(([c])=>{
    if(!offerTypes[i+c])return;
    const [type,desc]=offerTypes[i+c];
    const ox=ML+c*(otW+8);
    fill(ox,cy,otW,46,GRAY_L); doc.rect(ox,cy,otW,46).lineWidth(0.5).stroke(TEAL);
    fill(ox,cy,otW,16,TEAL);
    doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text(type,ox+6,cy+4,{width:otW-12});
    doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc,ox+6,cy+20,{width:otW-12,lineGap:1.5});
  });
  cy+=52;
}
gap(4);

secBar("PAYMENT PLAN CONFIGURATION");
const planW=(CW-15)/4;
[["Lump Sum","0% surcharge","Full amount paid immediately. No additional cost. Best for investors with capital ready."],
 ["4 Installments","10% surcharge","Split into 4 equal installments. Spreads capital deployment over 4 payments."],
 ["12 Installments","15% surcharge","12 monthly payments. Highest surcharge, most accessible for capital-constrained investors."],
 ["Custom","Configurable","Finance Officer can set any surcharge rate. Changes apply to all new EOI applications immediately."],
].forEach(([name,surcharge,desc],i)=>{
  const px=ML+i*(planW+5);
  fill(px,cy,planW,80,GRAY_L); doc.rect(px,cy,planW,80).lineWidth(0.5).stroke(BORDER);
  fill(px,cy,planW,18,i===0?TEAL:i===1?INDIGO:i===2?AMBER:GREEN);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(name,px+5,cy+5,{width:planW-10});
  doc.fillColor(i===0?TEAL:i===1?INDIGO:i===2?AMBER:GREEN).fontSize(11).font("Helvetica-Bold").text(surcharge,px+5,cy+22,{width:planW-10});
  doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(desc,px+5,cy+40,{width:planW-10,lineGap:2});
});
cy+=88;

secBar("SIMULATION ENGINE — CALCULATION DETAIL");
bul("Base Amount","beds_requested × unit_price_placeholder (per offering)");
bul("Surcharge Application","total = base × (1 + surcharge_rate / 100) where surcharge_rate is fetched from system_settings for the selected plan.");
bul("Non-Final Installments","installment_amount = Math.floor((total / num_installments) × 100) / 100  — truncates to 2 decimal places (never rounds up).");
bul("Final Installment","final = total − sum(all non-final installments)  — guarantees the exact grand total is collected, no floating-point drift.");
bul("Return Projection","projected_annual = total × yield_rate (from offering). Cumulative over N years = total × (1 + yield_rate)^N.");
bul("Break-Even","break_even_year = Math.ceil(total / (total × yield_rate)) — how many years to recover investment from yield alone.");
gap();

secBar("FINANCIAL REPORTING SUITE");
const reports=[
  ["Payments Report","Full Paystack transaction ledger. Columns: investor name, offering, amount (₦), installment number, payment plan, status, payment date. Filterable by status, date range, offering. CSV export."],
  ["Installment Tracker","Shows, per investor per application: total installments on plan, count paid, amounts paid, last paid date. Flags incomplete plans."],
  ["KYC Status Report","Counts: total submitted, pending, approved, rejected. Drill-down to individual records. Reviewer and decision timestamp per record."],
  ["EOI Application Report","Volume by offering, university, status. Conversion rate: submitted → approved → paid."],
  ["Ownership Registry","All active ownership_records rows: investor, residence, offering, bed-spaces owned, total amount, acquisition date, status."],
  ["Revenue Records","Revenue entries by residence and period. Category breakdown (rental income, service fees, etc.)."],
  ["Expense Records","Expense entries by residence and period. Category breakdown (maintenance, utilities, management fees)."],
  ["Investor Statements","Per-investor, per-period: opening balance, revenue share, expenses allocated, net return, closing balance."],
  ["Audit Log","Immutable record of all state changes with actor, action, old/new values, and IP address. Filterable by entity type and date range."],
];
reports.forEach(([name,desc],i)=>row(name,desc,i%2===0));
pn();

// ══════════════════════════════════════════════════════════════════════════
// PAGE 12 — FINAL SUMMARY
// ══════════════════════════════════════════════════════════════════════════
newPage("Reporting, Data Export & Feature Summary");

secBar("REPORTING — ROLE ACCESS");
const repW=[140,55,55,55,55,CW-364];
tableHdr(["Report","Super Admin","Uni Admin","Finance","Auditor","Notes"],repW);
[["Payments Report","✓ All","Scoped","✓ All","✓ R/O","Filterable; CSV export"],
 ["Installment Tracker","✓","Scoped","✓","✓ R/O","Shows payment progress per investor"],
 ["KYC Status Report","✓","View","✓","✓ R/O","Counts + individual record drill-down"],
 ["EOI Applications","✓","Scoped","✓","✓ R/O","Conversion funnel view"],
 ["Ownership Registry","✓","Scoped","✓","✓ R/O","Post-payment ownership ledger"],
 ["Revenue Records","✓","Scoped","✓","✓ R/O","By residence and financial period"],
 ["Expense Records","✓","Scoped","✓","✓ R/O","By residence and financial period"],
 ["Investor Statements","✓","Scoped","✓","✓ R/O","Generated per investor per period"],
 ["Audit Log","✓","–","–","✓ R/O","Full immutable action history"],
 ["Dashboard Stats","✓","Scoped","✓","–","Aggregate counts and KPIs"],
].forEach(([r,...c],i)=>tableRow([r,...c],repW,i%2===0));
gap(6);

secBar("COMPLETE FEATURE CHECKLIST");
const feats=[
  ["✓","OIDC/PKCE SSO Authentication","Server-side sessions, HTTP-only signed cookies"],
  ["✓","6 User Roles with Full RBAC","Super Admin, Uni Admin, Prop Manager, Finance Officer, Investor, Auditor"],
  ["✓","Multi-Tenancy","University-scoped data isolation; Super Admin cross-view"],
  ["✓","Residence Registry","Buildings → Floors → Rooms → Bed spaces hierarchy"],
  ["✓","Bed Space Inventory","Per-bed status tracking (available/occupied/maintenance)"],
  ["✓","Occupancy Snapshots","Point-in-time occupancy records for trend analysis"],
  ["✓","Investment Offering Types","Equity, Debt, Hybrid, REIT-style, Outright, Lease"],
  ["✓","Offering Marketplace","Publicly browsable; full detail with terms and yield rate"],
  ["✓","KYC Self-Service Module","Form + document upload, review queue, approve/reject, resubmission"],
  ["✓","KYC Gate Enforcement","HTTP 403 on all transactional routes until KYC verified"],
  ["✓","Financial Simulation Engine","Real-time cost, surcharge, installment, and return projection"],
  ["✓","EOI Application Flow","Submit, review, approve/reject, auto-notification"],
  ["✓","Configurable Payment Plans","Lump sum, 4-installment, 12-installment with admin-set surcharges"],
  ["✓","Paystack Payment Integration","Initiate, redirect checkout, HMAC-verified webhook"],
  ["✓","Installment State Machine","Idempotent pending→success, duplicate protection, progress tracking"],
  ["✓","Ownership Records","Auto-created on full payment; dedup-guarded; investor-visible"],
  ["✓","Financial Periods","Academic/fiscal period management for reporting context"],
  ["✓","Revenue & Expense Records","CRUD entries linked to residences and periods"],
  ["✓","Investor Statements","Per-investor, per-period return statements"],
  ["✓","In-App Notice System","Targeted (user) + broadcast (role/all); draft and publish"],
  ["✓","9 Financial Reports","With CSV export; role-scoped access"],
  ["✓","Audit Log","Immutable; actor + action + old/new values + IP"],
  ["✓","OpenAPI Spec + Codegen","Type-safe React client generated from OpenAPI via orval"],
  ["✓","Cloud Object Storage","KYC document upload; public + private bucket separation"],
  ["✓","Structured API Logging","Pino JSON logging with request context on all API routes"],
];
const fcw=(CW-8)/2;
for(let i=0;i<feats.length;i+=2){
  need(17);
  [[0],[1]].forEach(([c])=>{
    if(!feats[i+c])return;
    const [tick,label,desc]=feats[i+c];
    const fx=ML+c*(fcw+8);
    fill(fx,cy,fcw,16,Math.floor((i+c)/2)%2===0?"#f0fdfa":GRAY_L);
    doc.fillColor(GREEN).fontSize(8).font("Helvetica-Bold").text(tick,fx+4,cy+4,{width:12});
    doc.fillColor(DARK).fontSize(7.5).font("Helvetica-Bold").text(label,fx+16,cy+4,{width:fcw*0.42});
    doc.fillColor(LIGHT).fontSize(7).font("Helvetica").text(desc,fx+fcw*0.42+16,cy+4,{width:fcw*0.54});
  });
  cy+=16;
}
cy+=10;
need(40);
fill(ML,cy,CW,38,DARK);
doc.fillColor(TEAL).fontSize(11).font("Helvetica-Bold")
  .text("ResidePro — Full-Stack · Multi-Role · Production-Ready", ML+12, cy+8, {width:CW-24,align:"center"});
doc.fillColor(MUTED).fontSize(8).font("Helvetica")
  .text("22 DB tables  ·  32 API routes  ·  28 UI pages  ·  6 user roles  ·  Paystack integrated  ·  OIDC/PKCE auth", ML+12, cy+25, {width:CW-24,align:"center"});
cy+=38;
pn();

doc.end();
stream.on("finish",()=>console.log(`Generated: ${out}  (${pageNum} pages)`));
stream.on("error",e=>{console.error(e);process.exit(1);});
