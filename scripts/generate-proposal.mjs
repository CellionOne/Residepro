import PDFDocument from "pdfkit";
import { createWriteStream } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(__dirname, "../exports/ResidePro-Platform-Proposal.pdf");

// ── Palette ─────────────────────────────────────────────────────────────────
const TEAL   = "#0d9488";
const DARK   = "#0f172a";
const MID    = "#334155";
const LIGHT  = "#64748b";
const BG     = "#f0fdfa";
const WHITE  = "#ffffff";
const AMBER  = "#d97706";
const INDIGO = "#4f46e5";
const ROSE   = "#e11d48";
const VIOLET = "#7c3aed";
const GREEN  = "#16a34a";
const SKY    = "#0284c7";

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 0, bottom: 0, left: 0, right: 0 },
  info: {
    Title: "ResidePro — Hostel Investment Platform",
    Author: "ResidePro",
    Subject: "Full Platform Feature Proposal",
  },
});

const stream = createWriteStream(outputPath);
doc.pipe(stream);

const PW = doc.page.width;   // 595.28
const PH = doc.page.height;  // 841.89
const ML = 48;
const MR = PW - 48;
const CW = MR - ML;

// ── Low-level helpers ───────────────────────────────────────────────────────
const fillRect = (x, y, w, h, color) => doc.rect(x, y, w, h).fill(color);

const pageNumber = (n, total) => {
  doc.fillColor(LIGHT).fontSize(8).font("Helvetica")
    .text(`${n} / ${total}`, 0, PH - 22, { width: PW, align: "center" });
};

const pageHeader = (title, subtitle, color = DARK) => {
  fillRect(0, 0, PW, 52, color);
  doc.rect(0, 0, 5, 52).fill(TEAL);
  doc.fillColor(WHITE).fontSize(17).font("Helvetica-Bold").text(title, ML, 13, { width: CW });
  if (subtitle) {
    doc.fillColor("#94a3b8").fontSize(8.5).font("Helvetica")
      .text(subtitle, ML, 35, { width: CW });
  }
  return 65;
};

const sectionBar = (text, y, color = TEAL) => {
  fillRect(ML, y, CW, 22, color);
  doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(text, ML + 10, y + 7, { width: CW - 20 });
  return y + 30;
};

const bodyText = (text, y, opts = {}) => {
  doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML, y, { width: CW, lineGap: 2, ...opts });
  return doc.y + 5;
};

const bullet = (label, text, y, lColor = TEAL) => {
  doc.fillColor(lColor).fontSize(9).font("Helvetica-Bold").text("▸", ML, y, { width: 12 });
  const hasLabel = label && label.trim().length > 0;
  if (hasLabel) {
    doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(label + " — ", ML + 14, y, { width: CW - 14, continued: true });
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, { continued: false });
  } else {
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML + 14, y, { width: CW - 14 });
  }
  return doc.y + 3;
};

const divider = (y) => { fillRect(ML, y, CW, 1, "#e2e8f0"); return y + 8; };

// Two-column bullet list
const twoBullets = (items, y, lColor = TEAL) => {
  const col = CW / 2;
  const left = items.slice(0, Math.ceil(items.length / 2));
  const right = items.slice(Math.ceil(items.length / 2));
  let ly = y, ry = y;
  for (const t of left) {
    doc.fillColor(lColor).fontSize(8.5).font("Helvetica-Bold").text("•", ML, ly, { width: 10 });
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(t, ML + 12, ly, { width: col - 18 });
    ly = doc.y + 3;
  }
  for (const t of right) {
    doc.fillColor(lColor).fontSize(8.5).font("Helvetica-Bold").text("•", ML + col, ry, { width: 10 });
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(t, ML + col + 12, ry, { width: col - 18 });
    ry = doc.y + 3;
  }
  return Math.max(ly, ry) + 4;
};

// Role pill badge
const rolePill = (label, x, y, color) => {
  const w = 100, h = 18;
  fillRect(x, y, w, h, color);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(label, x, y + 5, { width: w, align: "center" });
  return x + w + 8;
};

// Capability card — icon | title + bullets
const capCard = (icon, title, items, x, y, w, accentColor = TEAL) => {
  const h = 20 + items.length * 13 + 10;
  fillRect(x, y, w, h, "#f8fafc");
  doc.rect(x, y, w, h).lineWidth(0.5).stroke("#e2e8f0");
  fillRect(x, y, 4, h, accentColor);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(`${icon}  ${title}`, x + 10, y + 7, { width: w - 16 });
  let ly = y + 21;
  for (const item of items) {
    doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica").text(`· ${item}`, x + 10, ly, { width: w - 14 });
    ly += 13;
  }
  return y + h + 6;
};

// Full-width feature row (label: description)
const featureRow = (label, desc, y, shade = false) => {
  if (shade) fillRect(ML, y, CW, 17, "#f8fafc");
  doc.fillColor(TEAL).fontSize(8).font("Helvetica-Bold").text(label, ML + 6, y + 4, { width: 110 });
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(desc, ML + 122, y + 4, { width: CW - 128 });
  return y + 17;
};

// Role header block (name + colour + tagline)
const roleHeader = (name, tagline, color) => {
  fillRect(ML, 0, CW, 0, color); // placeholder
  doc.fillColor(color).fontSize(13).font("Helvetica-Bold").rect(ML, 0, 5, 1); // placeholder
};

// Stat strip
const statStrip = (stats, y) => {
  const w = (CW - (stats.length - 1) * 8) / stats.length;
  stats.forEach(([val, lbl], i) => {
    const x = ML + i * (w + 8);
    fillRect(x, y, w, 38, DARK);
    doc.fillColor(TEAL).fontSize(14).font("Helvetica-Bold").text(val, x + 4, y + 4, { width: w - 8, align: "center" });
    doc.fillColor("#94a3b8").fontSize(7).font("Helvetica").text(lbl, x + 4, y + 24, { width: w - 8, align: "center" });
  });
  return y + 46;
};

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 1 — COVER
// ═══════════════════════════════════════════════════════════════════════════
let cy;

fillRect(0, 0, PW, 300, DARK);
doc.rect(0, 0, 5, 300).fill(TEAL);

// Wordmark
doc.fillColor(TEAL).fontSize(44).font("Helvetica-Bold").text("ResidePro", ML, 60);
doc.fillColor(WHITE).fontSize(15).font("Helvetica").text("Hostel Investment Platform", ML, 114);
doc.fillColor("#94a3b8").fontSize(9.5).font("Helvetica")
  .text(
    "A full-stack, multi-role platform connecting universities, property managers,\n" +
    "finance officers, and investors through a transparent, end-to-end digital\n" +
    "accommodation investment ecosystem.",
    ML, 140, { width: CW, lineGap: 4 }
  );

cy = statStrip([
  ["6", "User Roles"],
  ["4", "Offering Types"],
  ["4", "Payment Plans"],
  ["OIDC", "Auth Protocol"],
  ["Paystack", "Payment Gateway"],
  ["PostgreSQL", "Database"],
], 210);

// White zone
fillRect(0, 300, PW, PH - 300, WHITE);
cy = 318;

doc.fillColor(DARK).fontSize(12).font("Helvetica-Bold").text("What ResidePro Covers", ML, cy); cy += 18;
doc.fillColor(MID).fontSize(8.5).font("Helvetica")
  .text(
    "This proposal details every feature and capability of the ResidePro platform, " +
    "organised by user role. Each of the six roles has a dedicated section showing " +
    "precisely what they can see, do, and manage within the system.",
    ML, cy, { width: CW, lineGap: 2 }
  );
cy = doc.y + 16;

const roles6 = [
  [DARK,   "Super Admin",        "Full platform control"],
  [INDIGO, "University Admin",   "Per-university management"],
  [AMBER,  "Property Manager",   "Property operations"],
  [GREEN,  "Finance Officer",    "Payments & financials"],
  [TEAL,   "Investor",           "Self-service investment"],
  [ROSE,   "Auditor",            "Read-only compliance"],
];
const rcw = (CW - 10) / 3;
for (let i = 0; i < 6; i += 3) {
  for (let c = 0; c < 3; c++) {
    const [col, name, tag] = roles6[i + c];
    const rx = ML + c * (rcw + 5);
    fillRect(rx, cy, rcw, 50, col);
    doc.fillColor(WHITE).fontSize(10).font("Helvetica-Bold").text(name, rx + 10, cy + 9, { width: rcw - 16 });
    doc.fillColor("rgba(255,255,255,0.7)").fontSize(8).font("Helvetica").text(tag, rx + 10, cy + 26, { width: rcw - 16 });
  }
  cy += 58;
}

cy += 4;
doc.fillColor(LIGHT).fontSize(8).font("Helvetica")
  .text("Confidential  ·  April 2026  ·  ResidePro Platform", ML, cy, { width: CW, align: "center" });

pageNumber(1, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 2 — ARCHITECTURE & AUTH
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Platform Architecture", "Technology stack, authentication model, and multi-tenancy design");

// Tech stack
cy = sectionBar("TECHNOLOGY STACK", cy); cy += 2;
const techW = (CW - 20) / 4;
[
  ["Frontend",    "React 18 + Vite 5", "Tailwind CSS + shadcn/ui", "TanStack Query v5"],
  ["Backend",     "Express 5 (TypeScript)", "Drizzle ORM + PostgreSQL", "Zod input validation"],
  ["Auth",        "OIDC / PKCE protocol", "Server-side sessions", "Signed HTTP-only cookies"],
  ["Payments",    "Paystack gateway", "HMAC-SHA512 webhooks", "Installment tracking"],
].forEach(([title, l1, l2, l3], i) => {
  const tx = ML + i * (techW + 7);
  const th = 72;
  fillRect(tx, cy, techW, th, "#f8fafc");
  doc.rect(tx, cy, techW, th).lineWidth(0.5).stroke("#e2e8f0");
  fillRect(tx, cy, techW, 18, i === 0 ? TEAL : DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(title, tx + 5, cy + 5, { width: techW - 10 });
  [l1, l2, l3].forEach((line, j) => {
    doc.fillColor(MID).fontSize(8).font("Helvetica").text(line, tx + 5, cy + 22 + j * 14, { width: techW - 10 });
  });
});
cy += 82;

cy = sectionBar("AUTHENTICATION & SESSION FLOW", cy); cy += 6;
cy = bullet("Login", "User visits /login → OIDC/PKCE handshake → identity token issued → server creates/updates user record → signed session cookie set.", cy);
cy = bullet("Session", "Sessions stored server-side in PostgreSQL sessions table. Every protected route validates the session cookie before processing.", cy);
cy = bullet("Role Assignment", "Default role on first login is Investor. Super Admins promote users to other roles from the admin user-management panel.", cy);
cy = bullet("Middleware Stack", "requireAuth (checks valid session) → requireRoles(...roles) (checks role membership) → requireKYCApproved (for investors only).", cy);
cy = bullet("Fail-Closed", "Missing or invalid session returns HTTP 401. Insufficient role returns HTTP 403. No silent fallbacks.", cy);
cy += 4;

cy = sectionBar("MULTI-TENANCY MODEL", cy); cy += 6;
cy = bodyText(
  "ResidePro supports multiple universities on a single deployment. All offerings, residences, and applications " +
  "are scoped to a university. University Admins and Property Managers only see data for their assigned university. " +
  "Super Admins have cross-university visibility and can operate on any tenant's data.",
  cy
);
cy += 4;

cy = sectionBar("DATABASE SCHEMA OVERVIEW", cy); cy += 6;
const tables = [
  ["users", "Platform accounts; role, session linkage, replitUserId"],
  ["universities", "University entities; linked to offerings and residences"],
  ["residences", "Physical hostel buildings; linked to a university"],
  ["hostel_offerings", "Investment offerings; type, price/bed, yield, availability"],
  ["investor_registrations", "KYC applications; documents, BVN/NIN, status"],
  ["investors", "Verified investor profiles; linked to user account"],
  ["offering_applications", "EOI submissions; beds, plan, status, installmentsPaid, lastPaidAt"],
  ["payments", "Paystack payment records; reference, installment #, status, paidAt"],
  ["ownership_records", "Post-payment ownership; investor, residence, bed-spaces, amount"],
  ["payment_plans", "Configurable plans (lump / 3 / 6 / 12) with surcharge rates"],
  ["notices", "In-app notifications; targeted (userId) or broadcast (role)"],
];
tables.forEach(([name, desc], i) => {
  cy = featureRow(name, desc, cy, i % 2 === 0);
});
cy += 6;

cy = sectionBar("API DESIGN", cy); cy += 6;
const apis = [
  ["GET/POST /api/auth/*", "Login, callback, logout, session user endpoints"],
  ["GET/POST /api/kyc/*", "KYC submission, document upload, admin review"],
  ["GET/POST /api/offerings/*", "Browse marketplace, CRUD for admins"],
  ["GET/POST /api/investor-portal/*", "EOI submission and application tracking"],
  ["GET/POST /api/investor/payments/*", "Initiate payments, view payment history"],
  ["GET /api/reports/*", "Financial reports for staff roles"],
  ["POST /api/webhooks/paystack", "Paystack event ingestion (raw body, HMAC verified)"],
  ["GET/POST /api/settings/*", "Payment plans, surcharges, system config"],
  ["GET/POST /api/notices/*", "Notice creation and delivery"],
  ["GET/POST /api/ownership-records/*", "Ownership registry CRUD"],
];
apis.forEach(([route, desc], i) => {
  cy = featureRow(route, desc, cy, i % 2 === 0);
});

pageNumber(2, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 3 — SUPER ADMIN
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Super Admin", "Unrestricted access to the entire platform — the system orchestrator", DARK);

fillRect(ML, cy - 4, CW, 3, TEAL);
cy += 4;

cy = bodyText(
  "The Super Admin role has unrestricted access to every feature, report, and configuration option across all universities " +
  "and tenants. Super Admins are responsible for platform-wide configuration, onboarding new universities, and managing " +
  "user roles. They are the only role that can promote other users.",
  cy
);
cy += 4;

cy = sectionBar("USER & ROLE MANAGEMENT", cy, DARK); cy += 6;
cy = bullet("User List", "View all registered users across every university with name, email, role, and join date.", cy, TEAL);
cy = bullet("Role Promotion", "Assign or change a user's role (University Admin, Property Manager, Finance Officer, Auditor, Investor) from the user detail panel.", cy, TEAL);
cy = bullet("Account Status", "Activate or deactivate user accounts. Deactivated accounts cannot log in.", cy, TEAL);
cy = bullet("Impersonation-Safe", "Audit log captures all role changes with actor and timestamp.", cy, TEAL);
cy += 4;

cy = sectionBar("UNIVERSITY & RESIDENCE MANAGEMENT", cy, DARK); cy += 6;
cy = bullet("Universities", "Create, edit, and deactivate university entities. Set name, location, and contact details.", cy, TEAL);
cy = bullet("Residences", "Add hostel residence buildings under any university. Set unit capacity, address, and amenity details.", cy, TEAL);
cy = bullet("Cross-Tenant View", "Browse all residences and offerings across every university from a unified dashboard.", cy, TEAL);
cy += 4;

cy = sectionBar("OFFERING MANAGEMENT", cy, DARK); cy += 6;
cy = bullet("Create Offerings", "Create investment offerings for any university. Set offering type (Equity / Debt / Hybrid / REIT-style), price per bed, total beds, yield rate, and close date.", cy, TEAL);
cy = bullet("Edit & Close Offerings", "Modify offering parameters, adjust bed availability, or close an offering before its scheduled end date.", cy, TEAL);
cy = bullet("Offering Types", "Configure and label all four offering types with their distinct return structures.", cy, TEAL);
cy += 4;

cy = sectionBar("PAYMENT PLAN & SURCHARGE CONFIGURATION", cy, DARK); cy += 6;
cy = bullet("Payment Plans", "Enable or disable the four plan tiers: Lump Sum, 3 Installments, 6 Installments, 12 Installments.", cy, TEAL);
cy = bullet("Surcharge Rates", "Set a percentage surcharge for each installment plan. Surcharges are applied to the total investment and factored into the simulator and payment initiation.", cy, TEAL);
cy = bullet("Live Effect", "Changes to payment plans and surcharges take effect immediately for all new EOI applications.", cy, TEAL);
cy += 4;

cy = sectionBar("KYC REVIEW", cy, DARK); cy += 6;
cy = bullet("KYC Queue", "View all pending KYC applications with full investor details, document links, and submission timestamp.", cy, TEAL);
cy = bullet("Approve / Reject", "Approve a KYC submission (unlocks transactional access for the investor) or reject it with a written reason note.", cy, TEAL);
cy = bullet("Document Access", "Download or view uploaded identity documents (ID card, passport, utility bill) stored in object storage.", cy, TEAL);
cy += 4;

cy = sectionBar("EOI APPLICATION REVIEW", cy, DARK); cy += 6;
cy = bullet("All Applications", "View EOI applications across all universities, all investors, and all offerings.", cy, TEAL);
cy = bullet("Approve / Reject", "Approve applications (enabling payment) or reject with a reason. Status change is immediately visible to the investor.", cy, TEAL);
cy += 4;

cy = sectionBar("REPORTS & FINANCIAL OVERSIGHT", cy, DARK); cy += 6;
const reportItems = [
  ["Payments Report", "Full ledger: investor, offering, amount, plan, status, paid date. CSV export."],
  ["KYC Status Report", "Pending / approved / rejected count with drill-down to individual records."],
  ["EOI / Applications", "Application volume by university, offering, and status."],
  ["Ownership Registry", "All active bed-space ownership records with investor and property details."],
];
reportItems.forEach(([lbl, desc], i) => { cy = featureRow(lbl, desc, cy, i % 2 === 0); });
cy += 4;

cy = sectionBar("NOTICES & COMMUNICATIONS", cy, DARK); cy += 6;
cy = bullet("Broadcast Notices", "Publish platform-wide announcements visible to all users or a specific role group.", cy, TEAL);
cy = bullet("Targeted Notices", "Send a notice to a specific investor (e.g., KYC approved, payment confirmed).", cy, TEAL);
cy = bullet("Draft Mode", "Save notices as drafts before publishing.", cy, TEAL);

pageNumber(3, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 4 — UNIVERSITY ADMIN
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("University Admin", "Manages offerings, residences, and investor applications for their assigned university", INDIGO);

cy = bodyText(
  "The University Admin role is scoped to a single university. They manage everything within that institution's " +
  "hostel investment portfolio — from adding new residence buildings and creating investment offerings, to reviewing " +
  "incoming expressions of interest from investors.",
  cy
);
cy += 6;

cy = sectionBar("RESIDENCE & PROPERTY OVERSIGHT", cy, INDIGO); cy += 6;
cy = bullet("Residence List", "View all hostel buildings registered under their university, including capacity, occupancy, and location.", cy, INDIGO);
cy = bullet("Add Residences", "Register new hostel residence buildings with address, total bed capacity, and amenity details.", cy, INDIGO);
cy = bullet("Edit Residences", "Update residence details, adjust unit capacity, or mark a building as inactive.", cy, INDIGO);
cy += 4;

cy = sectionBar("OFFERING MANAGEMENT", cy, INDIGO); cy += 6;
cy = bullet("Create Offerings", "Launch new investment offerings for residences under their university. Set offering type, price per bed, total bed count, target yield, and close date.", cy, INDIGO);
cy = bullet("Edit Offerings", "Modify offering parameters up until the close date. Adjust available beds as applications come in.", cy, INDIGO);
cy = bullet("Close Offerings", "Manually close an offering before its scheduled end date once target allocation is reached.", cy, INDIGO);
cy = bullet("Offering Types Available", "Can select from: Equity, Debt, Hybrid, and REIT-style offering structures.", cy, INDIGO);
cy = bullet("Offering Dashboard", "Central view of all active, pending, and closed offerings for the university, with key metrics per listing.", cy, INDIGO);
cy += 4;

cy = sectionBar("EOI APPLICATION REVIEW", cy, INDIGO); cy += 6;
cy = bullet("Application Queue", "View all incoming expressions of interest for offerings under their university.", cy, INDIGO);
cy = bullet("Investor Details", "See the investor's name, KYC status, beds requested, payment plan selected, and calculated total investment.", cy, INDIGO);
cy = bullet("Approve Application", "Approve a verified investor's EOI — this unlocks the Pay Now button on the investor's side.", cy, INDIGO);
cy = bullet("Reject Application", "Reject an application with a reason note. The investor is notified via in-app notice.", cy, INDIGO);
cy = bullet("Application Status Filter", "Filter applications by: pending / approved / rejected / paid.", cy, INDIGO);
cy += 4;

cy = sectionBar("KYC VISIBILITY", cy, INDIGO); cy += 6;
cy = bullet("KYC Status View", "See KYC status (pending / approved / rejected) for any investor who has applied to their university's offerings.", cy, INDIGO);
cy = bullet("Document Access", "View uploaded KYC documents for investors applying to their offerings.", cy, INDIGO);
cy += 4;

cy = sectionBar("REPORTING", cy, INDIGO); cy += 6;
cy = bullet("Scoped Reports", "Access financial and application reports filtered to their university only.", cy, INDIGO);
cy = bullet("Payments Overview", "View payment status and installment progress for approved investors.", cy, INDIGO);
cy = bullet("Ownership Records", "View ownership records created for their university's residences.", cy, INDIGO);
cy += 4;

cy = sectionBar("NOTICES", cy, INDIGO); cy += 6;
cy = bullet("Receive Notices", "Receive platform-wide and University Admin-targeted notices from Super Admins.", cy, INDIGO);
cy += 4;

cy = sectionBar("WHAT UNIVERSITY ADMIN CANNOT DO", cy, ROSE); cy += 6;
cy = bullet("", "Cannot access or modify another university's data, offerings, or applications.", cy, ROSE);
cy = bullet("", "Cannot change user roles or promote/demote accounts.", cy, ROSE);
cy = bullet("", "Cannot modify payment plan configurations or surcharge rates.", cy, ROSE);
cy = bullet("", "Cannot create or edit university entity records (managed by Super Admin).", cy, ROSE);

pageNumber(4, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 5 — PROPERTY MANAGER
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Property Manager", "Day-to-day property operations, EOI processing, and occupancy management", AMBER);

cy = bodyText(
  "The Property Manager role focuses on operational management of hostel residences. They work closely with the " +
  "University Admin but are specifically responsible for reviewing and processing EOI applications, managing unit " +
  "occupancy, and ensuring the accuracy of bed availability figures across offerings.",
  cy
);
cy += 6;

cy = sectionBar("PROPERTY & RESIDENCE OPERATIONS", cy, AMBER); cy += 6;
cy = bullet("Residence View", "View all properties assigned to their university: address, total beds, occupied beds, and current offerings attached.", cy, AMBER);
cy = bullet("Bed Availability", "Monitor and update the number of beds currently available for investment within each offering.", cy, AMBER);
cy = bullet("Occupancy Tracking", "Track how bed-space allocations map to approved investor applications and ownership records.", cy, AMBER);
cy = bullet("Property Notes", "Add operational notes to residence records (maintenance status, occupancy flags, etc.).", cy, AMBER);
cy += 4;

cy = sectionBar("EOI APPLICATION PROCESSING", cy, AMBER); cy += 6;
cy = bullet("Application Queue", "View all pending EOI applications for their university's offerings sorted by submission date.", cy, AMBER);
cy = bullet("Full Application Detail", "Access complete application data: investor name, KYC status, beds requested, payment plan, and total investment amount.", cy, AMBER);
cy = bullet("Approve EOI", "Approve applications from KYC-verified investors, unlocking the payment flow on the investor's account.", cy, AMBER);
cy = bullet("Reject EOI", "Reject applications with a written reason. Rejected investors receive an in-app notice and can reapply.", cy, AMBER);
cy = bullet("Bulk View", "View all applications in one list across all offerings of their university with status filtering.", cy, AMBER);
cy += 4;

cy = sectionBar("INVESTOR INTERACTION", cy, AMBER); cy += 6;
cy = bullet("Investor Profiles", "View investor profiles (name, email, KYC status) for applicants to their offerings.", cy, AMBER);
cy = bullet("KYC Status Check", "Confirm KYC approval status before processing an EOI — cannot approve unverified investors.", cy, AMBER);
cy = bullet("Payment Progress", "View installment payment progress (installments paid / total) for approved investors.", cy, AMBER);
cy += 4;

cy = sectionBar("REPORTING ACCESS", cy, AMBER); cy += 6;
cy = bullet("Application Report", "View and export EOI application data for their university.", cy, AMBER);
cy = bullet("Payments Overview", "View payment records for investors in their offerings.", cy, AMBER);
cy = bullet("Ownership Records", "View bed-space ownership records for residences under their management.", cy, AMBER);
cy += 4;

cy = sectionBar("NOTICES", cy, AMBER); cy += 6;
cy = bullet("Receive Notices", "Receives notices targeted to the Property Manager role or platform-wide broadcasts.", cy, AMBER);
cy += 4;

cy = sectionBar("WHAT PROPERTY MANAGER CANNOT DO", cy, ROSE); cy += 6;
cy = bullet("", "Cannot create or delete offerings — this is managed by University Admin.", cy, ROSE);
cy = bullet("", "Cannot access offerings, applications, or residences from other universities.", cy, ROSE);
cy = bullet("", "Cannot modify payment plan configurations or surcharge rates.", cy, ROSE);
cy = bullet("", "Cannot approve or reject KYC submissions — this is handled by Finance Officers and Super Admins.", cy, ROSE);
cy = bullet("", "Cannot manage user roles or accounts.", cy, ROSE);
cy += 4;

cy = sectionBar("WORKFLOW SUMMARY", cy, DARK); cy += 8;
const pmFlow = [
  ["1", "Receive alert when a new EOI arrives for their property"],
  ["2", "Open application and verify investor's KYC status is approved"],
  ["3", "Review beds requested vs. available capacity"],
  ["4", "Approve or reject the EOI with a note"],
  ["5", "Track payment installment progress post-approval"],
  ["6", "Update bed availability figures after payments complete"],
];
const fw = (CW - 10) / 2;
for (let i = 0; i < pmFlow.length; i += 2) {
  const fy = cy;
  [[0], [1]].forEach(([c]) => {
    if (!pmFlow[i + c]) return;
    const [n, txt] = pmFlow[i + c];
    const fx = ML + c * (fw + 10);
    const fh = 24;
    fillRect(fx, fy, fh, fh, c === 0 ? AMBER : DARK);
    doc.fillColor(WHITE).fontSize(12).font("Helvetica-Bold").text(n, fx, fy + 5, { width: fh, align: "center" });
    fillRect(fx + fh, fy, fw - fh, fh, "#f8fafc");
    doc.rect(fx + fh, fy, fw - fh, fh).lineWidth(0.5).stroke("#e2e8f0");
    doc.fillColor(MID).fontSize(8).font("Helvetica").text(txt, fx + fh + 8, fy + 8, { width: fw - fh - 12 });
  });
  cy += 30;
}

pageNumber(5, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 6 — FINANCE OFFICER
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Finance Officer", "Payment plan configuration, KYC approval, and full financial reporting access", GREEN);

cy = bodyText(
  "The Finance Officer role is the financial control layer of the platform. They configure the payment plans and " +
  "surcharge rates that govern how investors pay, review and approve KYC submissions, and have access to the full " +
  "suite of financial reporting tools across the platform.",
  cy
);
cy += 6;

cy = sectionBar("KYC APPROVAL AUTHORITY", cy, GREEN); cy += 6;
cy = bullet("KYC Queue", "View the queue of all pending KYC applications from investors awaiting verification.", cy, GREEN);
cy = bullet("Full KYC Detail", "Access complete KYC submission: full name, date of birth, BVN/NIN, nationality, address, and all uploaded identity documents.", cy, GREEN);
cy = bullet("Approve KYC", "Approve a KYC application — this immediately unlocks EOI submission and payment capabilities for that investor.", cy, GREEN);
cy = bullet("Reject KYC", "Reject a KYC application with a written reason. The investor receives an in-app notice and may resubmit.", cy, GREEN);
cy = bullet("Document Viewing", "Download and review uploaded documents (ID card, passport, utility bill) from cloud object storage.", cy, GREEN);
cy += 4;

cy = sectionBar("PAYMENT PLAN CONFIGURATION", cy, GREEN); cy += 6;
cy = bullet("Plan Management", "Enable or disable each of the four payment plan tiers (Lump Sum, 3, 6, and 12 installments).", cy, GREEN);
cy = bullet("Surcharge Rates", "Set a surcharge percentage for each installment plan. For example: 0% for lump sum, 3% for 3-installment, 6% for 6-installment, 10% for 12-installment.", cy, GREEN);
cy = bullet("Immediate Effect", "Surcharge and plan changes take effect immediately for all new EOI applications. Existing approved applications are not retroactively affected.", cy, GREEN);
cy = bullet("GET /settings/payment-plans", "This endpoint is publicly readable (for the simulator) but write access requires Finance Officer or Super Admin role.", cy, GREEN);
cy += 4;

cy = sectionBar("FINANCIAL REPORTING", cy, GREEN); cy += 6;
const foReports = [
  ["Payments Report", "Complete ledger of all Paystack transactions across every investor and offering. Shows: investor name, offering, amount, installment number, plan, status (pending/success/failed), and payment date."],
  ["Installment Tracker", "View how many installments each investor has completed vs. their total plan. Identifies investors with overdue installments."],
  ["Revenue Summary", "Aggregate revenue figures by offering, university, and time period. Useful for cash-flow forecasting."],
  ["KYC Status Report", "Count of pending / approved / rejected KYC submissions for compliance reporting."],
  ["EOI / Application Report", "Volume and status breakdown of all expressions of interest across the platform."],
  ["Ownership Registry", "All active bed-space ownership records with investor, residence, offering, and purchase details."],
  ["CSV Export", "Every report supports CSV export for offline analysis and external reporting."],
];
foReports.forEach(([lbl, desc], i) => { cy = featureRow(lbl, desc, cy, i % 2 === 0); });
cy += 4;

cy = sectionBar("PAYMENT MONITORING", cy, GREEN); cy += 6;
cy = bullet("Transaction Status", "View real-time status of every Paystack transaction: pending, success, or failed.", cy, GREEN);
cy = bullet("Installment Progress", "For each investor with an installment plan, see how many installments have been paid and the date of the last payment.", cy, GREEN);
cy = bullet("Failed Payments", "Identify and report on failed payment attempts. Cross-reference against investor account for follow-up.", cy, GREEN);
cy = bullet("Dispute Tracking", "Webhook events for payment disputes are logged and visible in the payments report.", cy, GREEN);
cy += 4;

cy = sectionBar("NOTICES", cy, GREEN); cy += 6;
cy = bullet("Receive Notices", "Receives platform-wide broadcasts and Finance Officer-targeted notices.", cy, GREEN);
cy += 4;

cy = sectionBar("WHAT FINANCE OFFICER CANNOT DO", cy, ROSE); cy += 6;
cy = bullet("", "Cannot create or manage university, residence, or offering records.", cy, ROSE);
cy = bullet("", "Cannot approve or reject EOI applications — this is the Property Manager's or University Admin's responsibility.", cy, ROSE);
cy = bullet("", "Cannot change user roles or access account management.", cy, ROSE);

pageNumber(6, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 7 — AUDITOR
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Auditor", "Read-only compliance and audit access across all financial and application data", ROSE);

cy = bodyText(
  "The Auditor role provides a read-only window into the entire platform for compliance, regulatory, and internal audit " +
  "purposes. Auditors can see everything that Finance Officers can see in terms of reporting, but cannot modify any data, " +
  "approve any applications, or configure any settings.",
  cy
);
cy += 6;

cy = sectionBar("READ-ONLY REPORTING ACCESS", cy, ROSE); cy += 6;
const auditReports = [
  ["Payments Report", "Full read-only view of all payment transactions: investor, offering, amount, plan, status, and timestamp. CSV export available."],
  ["KYC Audit Trail", "View all KYC applications and their review history — who reviewed, when, and what decision was made."],
  ["EOI Applications", "Read-only access to all expressions of interest with status history and reviewer information."],
  ["Ownership Registry", "Complete ownership record ledger — investor, property, bed-spaces, amount, and acquisition date."],
  ["User Activity", "View user list and role assignments for compliance auditing of access control."],
];
auditReports.forEach(([lbl, desc], i) => { cy = featureRow(lbl, desc, cy, i % 2 === 0); });
cy += 4;

cy = sectionBar("COMPLIANCE USE CASES", cy, ROSE); cy += 6;
cy = bullet("Regulatory Reporting", "Export payment data in CSV for submission to financial regulators.", cy, ROSE);
cy = bullet("Anti-Money Laundering", "Review KYC documents and investor registration details as part of AML procedures.", cy, ROSE);
cy = bullet("Audit Trail", "Verify that all status changes (KYC approvals, EOI decisions, payment events) are properly recorded with timestamps.", cy, ROSE);
cy = bullet("Access Control Review", "Confirm that user roles are correctly assigned and that no unauthorised access has occurred.", cy, ROSE);
cy += 4;

cy = sectionBar("WHAT AUDITOR CANNOT DO", cy, DARK); cy += 6;
const auditCannot = [
  "Cannot approve or reject KYC applications",
  "Cannot approve or reject EOI applications",
  "Cannot initiate or modify any payment transactions",
  "Cannot create, edit, or delete offerings, residences, or universities",
  "Cannot change any user's role or account status",
  "Cannot modify payment plans or surcharge rates",
  "Cannot create or send notices to users",
  "Cannot access investor-side features (marketplace, simulator, payments)",
];
cy = twoBullets(auditCannot, cy, ROSE);
cy += 4;

cy = sectionBar("ROUTE-LEVEL ACCESS CONTROL FOR AUDITOR ROLE", cy, DARK); cy += 6;
cy = bodyText(
  "The Auditor role is included in the ALL_STAFF_ROLES group within the API middleware, granting access to all " +
  "GET endpoints under /api/reports/*. All write operations (POST, PUT, PATCH, DELETE) return HTTP 403 for " +
  "the Auditor role, enforced at the requireRoles() middleware level.",
  cy
);
cy += 8;

cy = sectionBar("SUMMARY — ROLE ACCESS MATRIX", cy, DARK); cy += 6;
const matrix = [
  ["Capability",              "Super Admin", "Uni Admin", "Prop. Mgr", "Finance", "Investor", "Auditor"],
  ["Manage Universities",     "✓",  "–",  "–",  "–",  "–",  "–"],
  ["Manage Residences",       "✓",  "✓",  "View",  "–",  "–",  "–"],
  ["Create Offerings",        "✓",  "✓",  "–",  "–",  "–",  "–"],
  ["Review EOI Applications", "✓",  "✓",  "✓",  "–",  "–",  "–"],
  ["Approve/Reject KYC",      "✓",  "–",  "–",  "✓",  "–",  "–"],
  ["Manage Payment Plans",    "✓",  "–",  "–",  "✓",  "–",  "–"],
  ["Manage User Roles",       "✓",  "–",  "–",  "–",  "–",  "–"],
  ["View All Reports",        "✓",  "Scoped", "Scoped", "✓",  "Own",  "✓ R/O"],
  ["Submit EOI",              "–",  "–",  "–",  "–",  "✓",  "–"],
  ["Make Payments",           "–",  "–",  "–",  "–",  "✓",  "–"],
  ["CSV Export",              "✓",  "✓",  "✓",  "✓",  "–",  "✓"],
];
const cols7 = matrix[0].length;
const cw7 = CW / cols7;
matrix.forEach((row, ri) => {
  const bg = ri === 0 ? DARK : ri % 2 === 0 ? "#f8fafc" : WHITE;
  const rowH = 16;
  fillRect(ML, cy, CW, rowH, bg);
  row.forEach((cell, ci) => {
    const isHeader = ri === 0;
    const isYes = cell === "✓";
    const isNo = cell === "–";
    const color = isHeader ? WHITE : isYes ? GREEN : isNo ? "#cbd5e1" : AMBER;
    doc.fillColor(color).fontSize(isHeader ? 7 : 7.5)
      .font(isHeader || isYes ? "Helvetica-Bold" : "Helvetica")
      .text(cell, ML + ci * cw7 + 3, cy + 4, { width: cw7 - 4 });
  });
  cy += rowH;
});

pageNumber(7, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 8 — INVESTOR (PART 1: REGISTRATION, KYC, MARKETPLACE)
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Investor — Registration, KYC & Marketplace", "Self-service onboarding, identity verification, and offering discovery", TEAL);

cy = bodyText(
  "The Investor is the primary end-user of ResidePro. The platform provides a complete self-service journey: from " +
  "registering an account and completing KYC verification, to browsing hostel investment opportunities, running financial " +
  "simulations, and making payments through Paystack.",
  cy
);
cy += 4;

cy = sectionBar("ACCOUNT REGISTRATION", cy, TEAL); cy += 6;
cy = bullet("SSO Login", "Sign in using secure OIDC/PKCE single sign-on. No password to remember — identity is verified via the SSO provider.", cy, TEAL);
cy = bullet("Automatic Role", "New accounts are automatically assigned the Investor role on first login.", cy, TEAL);
cy = bullet("Profile", "View personal profile showing name, email, role, KYC status, and account creation date.", cy, TEAL);
cy += 4;

cy = sectionBar("KYC SELF-SERVICE", cy, TEAL); cy += 6;
cy = bullet("KYC Form", "Fill in full legal name, date of birth, nationality, BVN, NIN, and residential address.", cy, TEAL);
cy = bullet("Document Upload", "Upload up to three identity documents (government-issued ID, passport, utility bill) from the browser. Files are stored securely in cloud object storage.", cy, TEAL);
cy = bullet("Submission", "Submit KYC application — a Finance Officer or Super Admin reviews and approves or rejects.", cy, TEAL);
cy = bullet("Status Tracking", "View KYC status in real time: pending / approved / rejected. Rejection reason is shown when applicable.", cy, TEAL);
cy = bullet("Resubmission", "If rejected, the investor can correct their information and resubmit.", cy, TEAL);
cy = bullet("Gate", "KYC approval is required before the investor can submit an EOI or make any payment. Attempting to access gated routes while unapproved returns HTTP 403.", cy, TEAL);
cy += 4;

cy = sectionBar("INVESTMENT MARKETPLACE", cy, TEAL); cy += 6;
cy = bullet("Offering Listings", "Browse all active investment offerings across all universities. Each listing shows: offering type, residence name, price per bed, yield rate, available beds, and close date.", cy, TEAL);
cy = bullet("Offering Types", "Listings clearly indicate whether each offering is Equity, Debt, Hybrid, or REIT-style, with a brief description of the return structure.", cy, TEAL);
cy = bullet("Availability Indicator", "Real-time bed availability shown per offering. Listings with zero beds available are marked as fully subscribed.", cy, TEAL);
cy = bullet("Offering Detail", "Expand any listing to see full details: projected annual return, minimum investment, payment plan options, and simulated installment breakdown.", cy, TEAL);
cy += 4;

cy = sectionBar("FINANCIAL SIMULATION ENGINE", cy, TEAL); cy += 6;
cy = bullet("Simulator Modal", "Opens on any offering listing. Investor selects number of beds and a payment plan.", cy, TEAL);
cy = bullet("Total Investment", "Displays the base investment total (price per bed × beds) before surcharge.", cy, TEAL);
cy = bullet("Surcharge Application", "Applies the configured surcharge for the selected plan to the base total.", cy, TEAL);
cy = bullet("Installment Breakdown", "Shows each installment amount. Non-final installments use Math.floor to the cent; the final installment is the exact residual (no rounding error).", cy, TEAL);
cy = bullet("Return Projection", "Displays projected annual return, cumulative return over the investment period, and estimated break-even year.", cy, TEAL);
cy = bullet("Plan Comparison", "Investor can switch between plans instantly to compare cost-of-capital across lump sum and installment options.", cy, TEAL);
cy += 4;

cy = sectionBar("IN-APP NOTICES", cy, TEAL); cy += 6;
cy = bullet("Receive Notices", "Receives targeted notices for KYC status changes, EOI decisions, payment confirmations, and dispute events.", cy, TEAL);
cy = bullet("Notice Inbox", "View all received notices with timestamps. Unread notices are highlighted.", cy, TEAL);

pageNumber(8, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 9 — INVESTOR (PART 2: EOI, PAYMENTS, TRACKING)
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Investor — EOI, Payments & Portfolio Tracking", "Expression of interest, Paystack checkout, installment management", TEAL);

cy = sectionBar("EXPRESSION OF INTEREST (EOI) SUBMISSION", cy, TEAL); cy += 6;
cy = bullet("Prerequisites", "Investor must be KYC-approved to submit an EOI. The system validates this at the route level and shows a clear prompt if approval is pending.", cy, TEAL);
cy = bullet("Beds Selection", "Choose the number of bed spaces to invest in (minimum 1, maximum = current available beds on the offering).", cy, TEAL);
cy = bullet("Payment Plan Selection", "Choose from available payment plans. The simulator displays the updated installment breakdown before submission.", cy, TEAL);
cy = bullet("Investment Confirmation", "Review the total investment amount (inclusive of surcharge) before final submission.", cy, TEAL);
cy = bullet("Availability Lock", "Submitted EOIs reserve beds until the application is rejected or the investor fails to pay, preventing double-allocation.", cy, TEAL);
cy = bullet("Duplicate Guard", "Investors cannot submit a second active EOI for the same offering while one is pending or approved.", cy, TEAL);
cy += 4;

cy = sectionBar("MY APPLICATIONS TAB", cy, TEAL); cy += 6;
cy = bullet("Application List", "View all submitted EOI applications with offering name, beds requested, plan, total amount, and current status.", cy, TEAL);
cy = bullet("Status Badges", "Status indicators: Pending (under review), Approved (payment unlocked), Paid (complete), Rejected (with reason).", cy, TEAL);
cy = bullet("Installment Progress", "For approved multi-installment applications, shows how many installments have been paid (e.g., 2 of 6) and the date of the last payment.", cy, TEAL);
cy = bullet("Rejection Reason", "If an application was rejected, the reason note from the reviewer is displayed.", cy, TEAL);
cy += 4;

cy = sectionBar("PAYSTACK PAYMENT FLOW", cy, TEAL); cy += 6;
cy = bullet("Pay Now Button", "Appears on any approved EOI application. Clicking it initiates the payment process.", cy, TEAL);
cy = bullet("Payment Initiation", "The platform calls the Paystack Transactions API, calculating the correct installment amount for the next unpaid installment.", cy, TEAL);
cy = bullet("Installment Maths", "Non-final installments: Math.floor((total / n) × 100) / 100 to avoid fractional currency. Final installment: exact residual = total − sum of prior installments.", cy, TEAL);
cy = bullet("Checkout Redirect", "Investor is redirected to Paystack's secure, hosted checkout page. No card data ever passes through ResidePro's servers.", cy, TEAL);
cy = bullet("Webhook Processing", "Paystack sends a charge.success event to the platform's webhook endpoint. The platform verifies the HMAC-SHA512 signature and updates the payment record.", cy, TEAL);
cy = bullet("Installment Update", "On every successful payment, offering_applications.installments_paid and last_paid_at are updated in real time.", cy, TEAL);
cy = bullet("Full Payment Completion", "When all installments are paid, the application is marked Paid, an ownership record is created, and the investor receives a confirmation notice.", cy, TEAL);
cy = bullet("Failed Payments", "If a payment fails, the investor receives an in-app notice and can retry using the Pay Now button.", cy, TEAL);
cy += 4;

cy = sectionBar("MY PAYMENTS TAB", cy, TEAL); cy += 6;
cy = bullet("Payment History", "Complete chronological list of all payment attempts: offering, amount, installment number, status, and date.", cy, TEAL);
cy = bullet("Status Indicators", "Each payment row shows: Pending (initiated but not confirmed), Success (confirmed by webhook), or Failed.", cy, TEAL);
cy = bullet("Installment Numbering", "Payments are clearly labelled by installment number (e.g., Installment 2 of 6) for clarity on multi-plan applications.", cy, TEAL);
cy += 4;

cy = sectionBar("PORTFOLIO & OWNERSHIP", cy, TEAL); cy += 6;
cy = bullet("Ownership Records", "Once fully paid, an ownership record is created showing: residence name, university, bed-spaces owned, total amount paid, and acquisition date.", cy, TEAL);
cy = bullet("Portfolio View", "Investor can view all their active ownership records as their hostel investment portfolio.", cy, TEAL);
cy += 4;

cy = sectionBar("INVESTOR LIMITATIONS", cy, DARK); cy += 6;
cy = bullet("", "Cannot access the admin dashboard or any admin-only routes.", cy, ROSE);
cy = bullet("", "Cannot see other investors' applications, payments, or profiles.", cy, ROSE);
cy = bullet("", "Cannot view any financial reports — only their own payment history.", cy, ROSE);
cy = bullet("", "Cannot submit EOI or make payments until KYC is approved.", cy, ROSE);
cy += 4;

cy = sectionBar("INVESTOR JOURNEY — COMPLETE FLOW", cy, DARK); cy += 8;
const journey = [
  "Sign in via OIDC/PKCE SSO → Investor role assigned",
  "Complete KYC form + document upload → Await approval",
  "KYC approved (Finance Officer) → Transactional access unlocked",
  "Browse marketplace → Run simulation on target offering",
  "Submit EOI: select beds + payment plan → Confirm total",
  "Property Manager / University Admin reviews → Approves EOI",
  "Click Pay Now → Paystack checkout redirect → Complete payment",
  "Webhook confirms → installmentsPaid updated → Notice received",
  "Repeat for each installment if using installment plan",
  "Final installment paid → Application marked Paid → Ownership record created",
];
const jw = (CW - 8) / 2;
for (let i = 0; i < journey.length; i += 2) {
  const jy = cy;
  [0, 1].forEach(c => {
    if (!journey[i + c]) return;
    const jx = ML + c * (jw + 8);
    fillRect(jx, jy, 20, 18, i + c < 4 ? TEAL : i + c < 7 ? INDIGO : GREEN);
    doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(`${i + c + 1}`, jx, jy + 4, { width: 20, align: "center" });
    fillRect(jx + 20, jy, jw - 20, 18, "#f8fafc");
    doc.rect(jx + 20, jy, jw - 20, 18).lineWidth(0.5).stroke("#e2e8f0");
    doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(journey[i + c], jx + 24, jy + 5, { width: jw - 28 });
  });
  cy += 22;
}

pageNumber(9, 10);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 10 — PAYSTACK INTEGRATION & SECURITY CLOSING
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
cy = pageHeader("Payments Security & Platform Summary", "Paystack integration detail, security model, and feature checklist", DARK);

cy = sectionBar("PAYSTACK INTEGRATION — TECHNICAL DETAIL", cy, DARK); cy += 6;
const paystackRows = [
  ["Initiation endpoint", "POST /api/investor/payments/initiate — validates approved EOI, calculates installment amount, calls Paystack Transactions API, stores pending payment row."],
  ["Installment math", "Non-final: Math.floor((total/n)×100)/100. Final: totalAmount − sum(priorSuccessPayments), bounded > 0. Prevents over-charge on the last installment."],
  ["Paystack reference", "Unique reference stored per payment row. Used as the idempotency key for webhook lookup."],
  ["Checkout redirect", "Client is redirected to Paystack's hosted checkout. Zero card data touches ResidePro servers."],
  ["Webhook endpoint", "POST /api/webhooks/paystack — mounted with express.raw() before express.json(). HMAC-SHA512 verification on the raw body."],
  ["Fail-closed", "Webhook returns HTTP 400 and skips all processing if PAYSTACK_SECRET_KEY is absent from environment."],
  ["State machine", "Payment transitions pending → success only. Implemented as a conditional UPDATE … WHERE status='pending' with RETURNING check. Duplicate events are silently discarded."],
  ["Ownership dedup", "Before inserting an ownership record, platform queries for an existing (investorId, offeringId) pair. Insert is skipped if already present."],
  ["Concurrent initiation", "Partial unique index: payments(offering_application_id, installment_number) WHERE status='pending'. Prevents concurrent duplicate initiation at DB level."],
  ["charge.failed", "Marks payment row as failed, sends investor an in-app notice to retry."],
  ["Dispute events", "dispute.* webhook events are logged and the investor is notified."],
  ["installmentsPaid", "Updated on every successful charge.success event, not just the final one. Real-time progress tracking."],
];
paystackRows.forEach(([lbl, desc], i) => { cy = featureRow(lbl, desc, cy, i % 2 === 0); });
cy += 4;

cy = sectionBar("SECURITY MODEL", cy, DARK); cy += 6;
const secItems = [
  "All API routes protected by requireAuth middleware — missing/invalid session → HTTP 401",
  "requireRoles(...) layered on every sensitive route group — wrong role → HTTP 403",
  "requireKYCApproved middleware gates all investor transactional routes",
  "Input validation via Zod schemas on all API endpoints — malformed input → HTTP 400",
  "PostgreSQL with Drizzle ORM — parameterised queries only, no SQL interpolation",
  "Session stored server-side; session ID transmitted via signed HTTP-only cookies",
  "HMAC-SHA512 webhook verification; fail-closed if secret key not set",
  "Secrets managed via environment variables — never hardcoded in source",
  "Partial unique DB index prevents race conditions on concurrent payment initiation",
  "Idempotent webhook processing — retries cannot create duplicate ownership records",
];
cy = twoBullets(secItems, cy, DARK);
cy += 4;

cy = sectionBar("COMPLETE FEATURE CHECKLIST", cy, TEAL); cy += 6;
const allFeatures = [
  ["✓ OIDC/PKCE Authentication",     "Secure SSO login, server-side sessions, signed cookies"],
  ["✓ 6 User Roles",                  "Super Admin, Uni Admin, Property Manager, Finance Officer, Investor, Auditor"],
  ["✓ Role-Based Access Control",     "requireAuth + requireRoles() on every protected route"],
  ["✓ Multi-Tenancy",                 "University-scoped data isolation with Super Admin cross-view"],
  ["✓ KYC Module",                    "Form, document upload, queue, approve/reject, resubmission"],
  ["✓ KYC Gate",                      "Transactional routes blocked until KYC approved"],
  ["✓ 4 Offering Types",              "Equity, Debt, Hybrid, REIT-style with distinct return structures"],
  ["✓ Offering Marketplace",          "Browse, filter, and view all active offerings"],
  ["✓ Financial Simulator",           "Real-time cost, installment, and return projection modal"],
  ["✓ EOI Submission",                "Beds + plan selection with availability and duplicate guard"],
  ["✓ EOI Admin Review",              "Approve / reject with notes — scoped to university"],
  ["✓ 4 Payment Plans",               "Lump sum, 3, 6, 12 installments with configurable surcharges"],
  ["✓ Paystack Integration",          "Initiate, redirect checkout, HMAC webhook, state machine"],
  ["✓ Installment Tracking",          "installmentsPaid + lastPaidAt updated on every payment"],
  ["✓ Ownership Records",             "Auto-created on full payment; deduplicated; investor-visible"],
  ["✓ In-App Notices",                "Targeted (userId) and broadcast (role) messaging"],
  ["✓ Financial Reports",             "Payments, KYC, EOI, Ownership — all with CSV export"],
  ["✓ Payment Plan Config",           "Finance Officer sets surcharge rates; live effect"],
  ["✓ Audit Read-Only Access",        "Auditor role sees all reports without write capability"],
  ["✓ Cloud Object Storage",          "KYC document storage with public + private bucket separation"],
  ["✓ OpenAPI + Codegen",             "Type-safe client generated from OpenAPI spec via orval"],
  ["✓ Structured Logging",            "Pino JSON logging on API server for observability"],
];
const fcw = (CW - 10) / 2;
for (let i = 0; i < allFeatures.length; i += 2) {
  const fy = cy;
  [0, 1].forEach(c => {
    if (!allFeatures[i + c]) return;
    const [label, desc] = allFeatures[i + c];
    const fx = ML + c * (fcw + 10);
    const bg = Math.floor((i + c) / 2) % 2 === 0 ? "#f0fdfa" : "#f8fafc";
    fillRect(fx, fy, fcw, 18, bg);
    doc.fillColor(GREEN).fontSize(7.5).font("Helvetica-Bold").text(label, fx + 5, fy + 5, { width: fcw * 0.45 });
    doc.fillColor(LIGHT).fontSize(7).font("Helvetica").text(desc, fx + fcw * 0.45 + 2, fy + 5, { width: fcw * 0.52 });
  });
  cy += 18;
}
cy += 8;

fillRect(ML, cy, CW, 40, DARK);
doc.fillColor(TEAL).fontSize(11).font("Helvetica-Bold")
  .text("ResidePro — Built for Scale, Designed for Trust", ML + 16, cy + 9, { width: CW - 32, align: "center" });
doc.fillColor("#94a3b8").fontSize(8).font("Helvetica")
  .text("Full-stack  ·  Multi-role  ·  Secure  ·  Production-ready", ML + 16, cy + 26, { width: CW - 32, align: "center" });

pageNumber(10, 10);

doc.end();
stream.on("finish", () => console.log("PDF generated:", outputPath));
stream.on("error", (err) => { console.error(err); process.exit(1); });
