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
const WHITE  = "#ffffff";
const GREEN  = "#16a34a";
const INDIGO = "#4f46e5";
const ROSE   = "#e11d48";
const AMBER  = "#d97706";

const doc = new PDFDocument({
  size: "A4",
  autoFirstPage: false,
  info: {
    Title: "ResidePro — Hostel Investment Platform",
    Author: "ResidePro",
    Subject: "Full Platform Feature Proposal",
  },
});
const stream = createWriteStream(outputPath);
doc.pipe(stream);

const PW = 595.28;
const PH = 841.89;
const ML = 48;
const CW = PW - ML - 48;
const FOOTER = 30;          // reserved at bottom for page number
const PAGE_BOTTOM = PH - FOOTER;
const HEADER_H = 52;

// ── Page state ───────────────────────────────────────────────────────────────
let cy = 0;
let pageCount = 0;
let currentTitle = "";
let currentSubtitle = "";
let currentHeaderColor = DARK;
const pageMap = [];  // collect page numbers as we go

function newPage(title, subtitle, color = DARK, isCover = false) {
  doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
  pageCount++;
  currentTitle = title;
  currentSubtitle = subtitle;
  currentHeaderColor = color;
  if (!isCover) {
    drawPageHeader(title, subtitle, color);
    cy = HEADER_H + 13;
  } else {
    cy = 0;
  }
}

function continuationPage() {
  doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
  pageCount++;
  drawPageHeader(currentTitle + " (cont.)", currentSubtitle, currentHeaderColor);
  cy = HEADER_H + 13;
}

function drawPageHeader(title, subtitle, color) {
  doc.rect(0, 0, PW, HEADER_H).fill(color);
  doc.rect(0, 0, 5, HEADER_H).fill(TEAL);
  doc.fillColor(WHITE).fontSize(16).font("Helvetica-Bold").text(title, ML, 13, { width: CW });
  if (subtitle) {
    doc.fillColor("#94a3b8").fontSize(8).font("Helvetica").text(subtitle, ML, 35, { width: CW });
  }
}

// Ensure at least `needed` points remain before drawing; break page if not.
function need(needed) {
  if (cy + needed > PAGE_BOTTOM) {
    // write page number before breaking
    doc.fillColor(LIGHT).fontSize(8).font("Helvetica")
      .text(String(pageCount), 0, PH - 20, { width: PW, align: "center" });
    continuationPage();
  }
}

function finishPage() {
  doc.fillColor(LIGHT).fontSize(8).font("Helvetica")
    .text(String(pageCount), 0, PH - 20, { width: PW, align: "center" });
}

// ── Drawing primitives ───────────────────────────────────────────────────────
const fillRect = (x, y, w, h, color) => doc.rect(x, y, w, h).fill(color);

function sectionBar(text, color = TEAL) {
  need(30);
  fillRect(ML, cy, CW, 22, color);
  doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(text, ML + 10, cy + 7, { width: CW - 20 });
  cy += 30;
}

function bodyText(text) {
  need(40);
  doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML, cy, { width: CW, lineGap: 2 });
  cy = doc.y + 6;
}

function bullet(label, text, dotColor = TEAL) {
  need(22);
  doc.fillColor(dotColor).fontSize(9).font("Helvetica-Bold").text("▸", ML, cy, { width: 13 });
  if (label) {
    doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(label + " — ", ML + 14, cy, { width: CW - 14, continued: true });
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, { continued: false });
  } else {
    doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML + 14, cy, { width: CW - 14 });
  }
  cy = doc.y + 4;
}

function twoBullets(items, dotColor = TEAL) {
  const half = Math.ceil(items.length / 2);
  const left = items.slice(0, half);
  const right = items.slice(half);
  const col = CW / 2;
  let ly = cy, ry = cy;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    need(14);
    if (left[i]) {
      doc.fillColor(dotColor).fontSize(8.5).text("•", ML, cy, { width: 10 });
      doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(left[i], ML + 12, cy, { width: col - 18 });
      ly = doc.y;
    }
    if (right[i]) {
      doc.fillColor(dotColor).fontSize(8.5).font("Helvetica-Bold").text("•", ML + col, cy, { width: 10 });
      doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(right[i], ML + col + 12, cy, { width: col - 18 });
      ry = doc.y;
    }
    cy = Math.max(ly, ry) + 3;
  }
  cy += 3;
}

function featureRow(label, desc, shade = false) {
  need(18);
  if (shade) fillRect(ML, cy, CW, 17, "#f8fafc");
  doc.fillColor(TEAL).fontSize(7.5).font("Helvetica-Bold").text(label, ML + 5, cy + 4, { width: 118 });
  doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(desc, ML + 126, cy + 4, { width: CW - 132 });
  cy += 17;
}

function gap(n = 6) { cy += n; }

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 1 — COVER
// ═══════════════════════════════════════════════════════════════════════════
newPage("", "", DARK, true);

// Hero band
fillRect(0, 0, PW, 290, DARK);
doc.rect(0, 0, 5, 290).fill(TEAL);

doc.fillColor(TEAL).fontSize(44).font("Helvetica-Bold").text("ResidePro", ML, 58);
doc.fillColor(WHITE).fontSize(15).font("Helvetica").text("Hostel Investment Platform", ML, 112);
doc.fillColor("#94a3b8").fontSize(9.5).font("Helvetica").text(
  "A full-stack, multi-role platform connecting universities, property managers,\n" +
  "finance officers, and investors through a transparent, end-to-end digital\n" +
  "accommodation investment ecosystem.",
  ML, 138, { width: CW, lineGap: 4 }
);

// Stat row
const stats = [["6","User Roles"],["4","Offering Types"],["4","Payment Plans"],["OIDC","Auth Protocol"],["Paystack","Payment GW"],["PostgreSQL","Database"]];
const sw = (CW - stats.length * 6) / stats.length;
stats.forEach(([v, l], i) => {
  const sx = ML + i * (sw + 6);
  fillRect(sx, 216, sw, 40, "#1e293b");
  doc.fillColor(TEAL).fontSize(13).font("Helvetica-Bold").text(v, sx + 3, 220, { width: sw - 6, align: "center" });
  doc.fillColor("#94a3b8").fontSize(7).font("Helvetica").text(l, sx + 3, 238, { width: sw - 6, align: "center" });
});

fillRect(0, 290, PW, PH - 290, WHITE);
cy = 308;

doc.fillColor(DARK).fontSize(12).font("Helvetica-Bold").text("What This Proposal Covers", ML, cy); cy += 20;
doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(
  "This document details every feature of ResidePro, organised by user role. Each of the six roles has a " +
  "dedicated section showing precisely what they can see, do, and manage within the system.",
  ML, cy, { width: CW, lineGap: 2 }
);
cy = doc.y + 18;

// Role cards
const roles6 = [
  [DARK,   "Super Admin",       "Full platform control — users, universities, offerings, reports"],
  [INDIGO, "University Admin",  "Manages offerings and residences for their university"],
  [AMBER,  "Property Manager",  "EOI processing and day-to-day property operations"],
  [GREEN,  "Finance Officer",   "KYC approval, payment plans, and financial reporting"],
  [TEAL,   "Investor",          "Self-service registration, marketplace, and payments"],
  [ROSE,   "Auditor",           "Read-only compliance access to all financial data"],
];
const rcw = (CW - 10) / 3;
for (let i = 0; i < 6; i += 3) {
  for (let c = 0; c < 3; c++) {
    const [col, name, tag] = roles6[i + c];
    const rx = ML + c * (rcw + 5);
    fillRect(rx, cy, rcw, 52, col);
    doc.fillColor(WHITE).fontSize(10).font("Helvetica-Bold").text(name, rx + 10, cy + 9, { width: rcw - 16 });
    doc.fillColor("rgba(255,255,255,0.75)").fontSize(7.5).font("Helvetica").text(tag, rx + 10, cy + 26, { width: rcw - 16, lineGap: 1 });
  }
  cy += 59;
}
cy += 4;
doc.fillColor(LIGHT).fontSize(8).font("Helvetica")
  .text("Confidential  ·  April 2026  ·  ResidePro Platform", ML, cy, { width: CW, align: "center" });

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 2 — ARCHITECTURE
// ═══════════════════════════════════════════════════════════════════════════
newPage("Platform Architecture", "Technology stack, authentication model, and database schema");

// Tech stack
sectionBar("TECHNOLOGY STACK");
const techW = (CW - 21) / 4;
[
  ["Frontend",    ["React 18 + Vite 5", "Tailwind CSS + shadcn/ui", "TanStack Query v5"]],
  ["Backend",     ["Express 5 (TypeScript)", "Drizzle ORM + PostgreSQL", "Zod input validation"]],
  ["Auth",        ["OIDC / PKCE protocol", "Server-side sessions", "Signed HTTP-only cookies"]],
  ["Payments",    ["Paystack gateway", "HMAC-SHA512 webhooks", "Installment tracking"]],
].forEach(([title, lines], i) => {
  const tx = ML + i * (techW + 7);
  fillRect(tx, cy, techW, 72, "#f8fafc");
  doc.rect(tx, cy, techW, 72).lineWidth(0.5).stroke("#e2e8f0");
  fillRect(tx, cy, techW, 18, i === 0 ? TEAL : DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(title, tx + 5, cy + 5, { width: techW - 10 });
  lines.forEach((l, j) => doc.fillColor(MID).fontSize(8).font("Helvetica").text(l, tx + 5, cy + 22 + j * 14, { width: techW - 10 }));
});
cy += 82;

sectionBar("AUTHENTICATION FLOW");
bullet("Login", "User visits /login → OIDC/PKCE handshake → identity token issued → server creates/updates user record → signed session cookie set.");
bullet("Session", "Sessions stored server-side in PostgreSQL sessions table. Every protected route validates the session cookie before processing.");
bullet("Role Assignment", "Default role on first login is Investor. Super Admins promote users to other roles from the admin panel.");
bullet("Middleware Stack", "requireAuth → requireRoles(...roles) → requireKYCApproved (investors only). Unauthenticated: 401. Wrong role: 403.");
gap();

sectionBar("DATABASE SCHEMA");
const tables = [
  ["users",                  "Platform accounts; role, replitUserId, session linkage"],
  ["universities",           "University entities; linked to offerings and residences"],
  ["residences",             "Hostel buildings; university-linked, bed capacity"],
  ["hostel_offerings",       "Investment offerings; type, price/bed, yield, availability, close date"],
  ["investor_registrations", "KYC applications; documents, BVN/NIN, status (pending/verified/rejected)"],
  ["investors",              "Verified investor profiles; linked to user account"],
  ["offering_applications",  "EOI submissions; beds, plan, status, installmentsPaid, lastPaidAt"],
  ["payments",               "Paystack payment records; reference, installment #, status, paidAt"],
  ["ownership_records",      "Post-payment ownership; investor, residence, bed-spaces, amount"],
  ["payment_plans",          "Configurable plans (lump/3/6/12 installments) with surcharge rates"],
  ["notices",                "In-app notifications; targeted (userId) or broadcast (role)"],
];
tables.forEach(([n, d], i) => featureRow(n, d, i % 2 === 0));
gap();

sectionBar("MULTI-TENANCY");
bodyText(
  "All offerings, residences, and applications are scoped to a university. University Admins and Property Managers only " +
  "see data for their assigned university. Super Admins have cross-tenant visibility and can operate on any university's data."
);

sectionBar("API SURFACE");
const apis = [
  ["GET/POST /api/auth/*",              "Login, callback, logout, session endpoints"],
  ["GET/POST /api/kyc/*",               "KYC submission, document upload, admin review"],
  ["GET/POST /api/offerings/*",         "Browse marketplace; CRUD for admin roles"],
  ["GET/POST /api/investor-portal/*",   "EOI submission and application tracking"],
  ["GET/POST /api/investor/payments/*", "Initiate payments, view payment history"],
  ["GET /api/reports/*",               "Financial reports for staff roles"],
  ["POST /api/webhooks/paystack",       "Paystack event ingestion (raw body, HMAC verified)"],
  ["GET/POST /api/settings/*",          "Payment plans, surcharges, system config"],
  ["GET/POST /api/notices/*",           "Notice creation and delivery"],
];
apis.forEach(([r, d], i) => featureRow(r, d, i % 2 === 0));

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 3 — SUPER ADMIN
// ═══════════════════════════════════════════════════════════════════════════
newPage("Super Admin", "Unrestricted access to the entire platform — the system orchestrator", DARK);

bodyText(
  "The Super Admin role has unrestricted access to every feature, report, and configuration option across all " +
  "universities. Super Admins onboard new universities, manage user roles, configure payment plans, and have " +
  "full read-write access to all data on the platform."
);

sectionBar("USER & ROLE MANAGEMENT", DARK);
bullet("User List", "View all registered users with name, email, role, and join date.");
bullet("Role Promotion", "Assign or change any user's role: University Admin, Property Manager, Finance Officer, Auditor, or Investor.");
bullet("Account Status", "Activate or deactivate user accounts. Deactivated accounts cannot log in.");
gap();

sectionBar("UNIVERSITY & RESIDENCE MANAGEMENT", DARK);
bullet("Universities", "Create, edit, and deactivate university entities. Set name, location, and contact details.");
bullet("Residences", "Add hostel buildings under any university with unit capacity, address, and amenities.");
bullet("Cross-Tenant View", "Browse all residences and offerings across every university from a unified dashboard.");
gap();

sectionBar("OFFERING MANAGEMENT", DARK);
bullet("Create Offerings", "Launch investment offerings for any university — set type (Equity/Debt/Hybrid/REIT-style), price per bed, total beds, yield rate, and close date.");
bullet("Edit & Close Offerings", "Modify parameters, adjust bed availability, or close an offering before its scheduled end.");
gap();

sectionBar("PAYMENT PLAN & SURCHARGE CONFIGURATION", DARK);
bullet("Payment Plans", "Enable or disable the four plan tiers: Lump Sum, 3 Installments, 6 Installments, 12 Installments.");
bullet("Surcharge Rates", "Set a percentage surcharge for each installment plan. Factored into the simulator and payment initiation.");
bullet("Live Effect", "Changes take effect immediately for all new EOI applications.");
gap();

sectionBar("KYC REVIEW", DARK);
bullet("KYC Queue", "View all pending KYC applications with investor details, document links, and submission timestamp.");
bullet("Approve / Reject", "Approve (unlocks investor transactional access) or reject with a written reason note.");
bullet("Document Access", "View and download uploaded identity documents from cloud object storage.");
gap();

sectionBar("EOI APPLICATION REVIEW", DARK);
bullet("All Applications", "View EOI applications across all universities, all investors, and all offerings.");
bullet("Approve / Reject", "Approve or reject with a reason note. Status changes are immediately visible to the investor.");
gap();

sectionBar("REPORTS", DARK);
featureRow("Payments Report",    "Full ledger: investor, offering, amount, plan, status, paid date. CSV export.", false);
featureRow("KYC Status Report",  "Pending / approved / rejected count with individual record drill-down.", true);
featureRow("EOI / Applications", "Application volume by university, offering, and status.", false);
featureRow("Ownership Registry", "All active bed-space ownership records with investor and property details.", true);
gap();

sectionBar("NOTICES & COMMUNICATIONS", DARK);
bullet("Broadcast Notices", "Publish platform-wide announcements visible to all users or a specific role group.");
bullet("Targeted Notices",  "Send a notice directly to a specific investor (e.g., KYC approved, payment confirmed).");
bullet("Draft Mode",        "Save notices as drafts before publishing.");

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 4 — UNIVERSITY ADMIN
// ═══════════════════════════════════════════════════════════════════════════
newPage("University Admin", "Manages offerings, residences, and investor applications for their assigned university", INDIGO);

bodyText(
  "The University Admin role is scoped to a single university. They manage everything within that institution's " +
  "hostel investment portfolio — from adding residence buildings and creating investment offerings, to reviewing " +
  "incoming expressions of interest from investors."
);

sectionBar("RESIDENCE & PROPERTY OVERSIGHT", INDIGO);
bullet("Residence List",  "View all hostel buildings under their university including capacity, occupancy, and location.", INDIGO);
bullet("Add Residences",  "Register new hostel buildings with address, total bed capacity, and amenity details.", INDIGO);
bullet("Edit Residences", "Update residence details, adjust unit capacity, or mark a building as inactive.", INDIGO);
gap();

sectionBar("OFFERING MANAGEMENT", INDIGO);
bullet("Create Offerings", "Launch investment offerings for their university — set type, price per bed, bed count, target yield, and close date.", INDIGO);
bullet("Edit Offerings",   "Modify offering parameters up to the close date and adjust available beds as applications come in.", INDIGO);
bullet("Close Offerings",  "Manually close an offering once target allocation is reached.", INDIGO);
bullet("Offering Types",   "Can select from Equity, Debt, Hybrid, and REIT-style offering structures.", INDIGO);
bullet("Offering Dashboard", "Central view of all active, pending, and closed offerings with key metrics per listing.", INDIGO);
gap();

sectionBar("EOI APPLICATION REVIEW", INDIGO);
bullet("Application Queue", "View all incoming EOI applications for their university's offerings.", INDIGO);
bullet("Investor Details",  "See investor name, KYC status, beds requested, payment plan, and total investment.", INDIGO);
bullet("Approve",           "Approve a verified investor's EOI — this unlocks the Pay Now button on the investor's side.", INDIGO);
bullet("Reject",            "Reject an application with a reason note. Investor is notified via in-app notice.", INDIGO);
bullet("Status Filter",     "Filter applications by: pending / approved / rejected / paid.", INDIGO);
gap();

sectionBar("KYC VISIBILITY", INDIGO);
bullet("KYC Status", "See KYC status for any investor who has applied to their university's offerings.", INDIGO);
bullet("Document Access", "View uploaded KYC documents for investors applying to their offerings.", INDIGO);
gap();

sectionBar("REPORTING (SCOPED TO THEIR UNIVERSITY)", INDIGO);
bullet("Payments Overview", "View payment status and installment progress for approved investors.", INDIGO);
bullet("Ownership Records", "View ownership records for their university's residences.", INDIGO);
gap();

sectionBar("WHAT UNIVERSITY ADMIN CANNOT DO", ROSE);
bullet("", "Cannot access or modify another university's data, offerings, or applications.", ROSE);
bullet("", "Cannot change user roles or promote/demote accounts.", ROSE);
bullet("", "Cannot modify payment plan configurations or surcharge rates.", ROSE);
bullet("", "Cannot create or edit university entity records — managed by Super Admin.", ROSE);

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 5 — PROPERTY MANAGER
// ═══════════════════════════════════════════════════════════════════════════
newPage("Property Manager", "Day-to-day property operations, EOI processing, and occupancy management", AMBER);

bodyText(
  "The Property Manager role focuses on operational management of hostel residences. They review and process EOI " +
  "applications, manage unit occupancy, and ensure the accuracy of bed availability figures across offerings."
);

sectionBar("PROPERTY & RESIDENCE OPERATIONS", AMBER);
bullet("Residence View",       "View all properties under their university: beds total, occupied, and current offerings attached.", AMBER);
bullet("Bed Availability",     "Monitor and update the number of beds available for investment within each offering.", AMBER);
bullet("Occupancy Tracking",   "Track how bed-space allocations map to approved applications and ownership records.", AMBER);
gap();

sectionBar("EOI APPLICATION PROCESSING", AMBER);
bullet("Application Queue",    "View all pending EOIs for their university's offerings sorted by submission date.", AMBER);
bullet("Full Detail",          "Access complete application data: investor name, KYC status, beds requested, plan, and total.", AMBER);
bullet("Approve EOI",          "Approve applications from KYC-verified investors, unlocking the payment flow.", AMBER);
bullet("Reject EOI",           "Reject applications with a written reason. Investor is notified and may reapply.", AMBER);
bullet("Bulk View",            "View all applications across all offerings with status filtering.", AMBER);
gap();

sectionBar("INVESTOR INTERACTION", AMBER);
bullet("Investor Profiles",    "View investor profiles (name, email, KYC status) for applicants to their offerings.", AMBER);
bullet("KYC Status Check",     "Confirm KYC approval before processing an EOI — cannot approve unverified investors.", AMBER);
bullet("Payment Progress",     "View installment payment progress (e.g., 2 of 6 paid) for approved investors.", AMBER);
gap();

sectionBar("REPORTING ACCESS", AMBER);
bullet("Application Report",   "View and export EOI data for their university.", AMBER);
bullet("Payments Overview",    "View payment records for investors in their offerings.", AMBER);
bullet("Ownership Records",    "View bed-space ownership records for residences under their management.", AMBER);
gap();

sectionBar("WHAT PROPERTY MANAGER CANNOT DO", ROSE);
bullet("", "Cannot create or delete offerings — managed by University Admin.", ROSE);
bullet("", "Cannot access offerings or applications from other universities.", ROSE);
bullet("", "Cannot modify payment plan configurations or surcharge rates.", ROSE);
bullet("", "Cannot approve or reject KYC submissions — handled by Finance Officers and Super Admins.", ROSE);
bullet("", "Cannot manage user roles or accounts.", ROSE);
gap();

sectionBar("OPERATIONAL WORKFLOW", DARK);
const pmSteps = [
  ["1", AMBER, "Receive alert when a new EOI arrives for their property"],
  ["2", DARK,  "Open application and verify investor's KYC status is approved"],
  ["3", AMBER, "Review beds requested vs. available capacity"],
  ["4", DARK,  "Approve or reject the EOI with a note"],
  ["5", AMBER, "Track payment installment progress post-approval"],
  ["6", DARK,  "Update bed availability figures after payments complete"],
];
const stepW = (CW - 8) / 2;
for (let i = 0; i < pmSteps.length; i += 2) {
  need(28);
  [0, 1].forEach(c => {
    if (!pmSteps[i + c]) return;
    const [n, col, txt] = pmSteps[i + c];
    const sx = ML + c * (stepW + 8);
    fillRect(sx, cy, 22, 22, col);
    doc.fillColor(WHITE).fontSize(10).font("Helvetica-Bold").text(n, sx, cy + 5, { width: 22, align: "center" });
    fillRect(sx + 22, cy, stepW - 22, 22, "#f8fafc");
    doc.rect(sx + 22, cy, stepW - 22, 22).lineWidth(0.5).stroke("#e2e8f0");
    doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(txt, sx + 27, cy + 7, { width: stepW - 30 });
  });
  cy += 26;
}

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 6 — FINANCE OFFICER
// ═══════════════════════════════════════════════════════════════════════════
newPage("Finance Officer", "Payment plan configuration, KYC approval, and full financial reporting", GREEN);

bodyText(
  "The Finance Officer is the financial control layer of the platform. They configure payment plans and surcharge " +
  "rates, review and approve KYC submissions, and have access to the full suite of financial reporting tools."
);

sectionBar("KYC APPROVAL AUTHORITY", GREEN);
bullet("KYC Queue",        "View all pending KYC applications from investors awaiting verification.", GREEN);
bullet("Full KYC Detail",  "Access complete submission: name, DOB, BVN/NIN, nationality, address, and uploaded identity documents.", GREEN);
bullet("Approve KYC",      "Approve a KYC application — immediately unlocks EOI and payment capabilities for the investor.", GREEN);
bullet("Reject KYC",       "Reject with a written reason. Investor receives an in-app notice and may resubmit.", GREEN);
bullet("Document Viewing", "Download and review uploaded documents (ID card, passport, utility bill) from cloud object storage.", GREEN);
gap();

sectionBar("PAYMENT PLAN CONFIGURATION", GREEN);
bullet("Plan Management",  "Enable or disable each of the four payment plan tiers (Lump Sum, 3, 6, and 12 installments).", GREEN);
bullet("Surcharge Rates",  "Set a surcharge percentage for each installment plan — e.g., 0% for lump sum, 3% for 3-installment, 10% for 12-installment.", GREEN);
bullet("Immediate Effect", "Changes take effect immediately for all new EOI applications. Existing approved applications are not retroactively affected.", GREEN);
gap();

sectionBar("FINANCIAL REPORTING", GREEN);
featureRow("Payments Report",     "Complete ledger of all Paystack transactions: investor, offering, amount, installment, plan, status, and date.", false);
featureRow("Installment Tracker", "How many installments each investor has completed vs. their plan total. Identifies overdue installments.", true);
featureRow("Revenue Summary",     "Aggregate revenue figures by offering, university, and time period for cash-flow forecasting.", false);
featureRow("KYC Status Report",   "Count of pending / approved / rejected KYC submissions for compliance reporting.", true);
featureRow("EOI / Applications",  "Volume and status breakdown of all expressions of interest across the platform.", false);
featureRow("Ownership Registry",  "All active bed-space ownership records with investor, residence, offering, and purchase details.", true);
featureRow("CSV Export",          "Every report supports CSV export for offline analysis and external reporting.", false);
gap();

sectionBar("PAYMENT MONITORING", GREEN);
bullet("Transaction Status",   "View real-time status of every Paystack transaction: pending, success, or failed.", GREEN);
bullet("Installment Progress", "For each investor with an installment plan, see how many installments have been paid and the last payment date.", GREEN);
bullet("Failed Payments",      "Identify and report on failed payment attempts for follow-up.", GREEN);
bullet("Dispute Tracking",     "Webhook events for payment disputes are logged and visible in the payments report.", GREEN);
gap();

sectionBar("WHAT FINANCE OFFICER CANNOT DO", ROSE);
bullet("", "Cannot create or manage university, residence, or offering records.", ROSE);
bullet("", "Cannot approve or reject EOI applications — this is the Property Manager's responsibility.", ROSE);
bullet("", "Cannot change user roles or access account management.", ROSE);

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 7 — AUDITOR
// ═══════════════════════════════════════════════════════════════════════════
newPage("Auditor", "Read-only compliance and audit access across all financial and application data", ROSE);

bodyText(
  "The Auditor role provides a read-only window into the entire platform for compliance, regulatory, and internal " +
  "audit purposes. Auditors can see everything Finance Officers see in reports but cannot modify any data."
);

sectionBar("READ-ONLY REPORTING ACCESS", ROSE);
featureRow("Payments Report",    "Full view of all payment transactions: investor, offering, amount, plan, status, and timestamp. CSV export.", false);
featureRow("KYC Audit Trail",    "All KYC applications and their review history — who reviewed, when, and the decision made.", true);
featureRow("EOI Applications",   "Read-only access to all expressions of interest with status history and reviewer information.", false);
featureRow("Ownership Registry", "Complete ownership ledger — investor, property, bed-spaces, amount, and acquisition date.", true);
featureRow("User Activity",      "User list and role assignments for compliance auditing of access control.", false);
gap();

sectionBar("COMPLIANCE USE CASES", ROSE);
bullet("Regulatory Reporting", "Export payment data in CSV for submission to financial regulators.", ROSE);
bullet("AML Review",           "Review KYC documents and investor registration details as part of AML procedures.", ROSE);
bullet("Audit Trail",          "Verify all status changes (KYC approvals, EOI decisions, payments) are recorded with timestamps.", ROSE);
bullet("Access Control Review","Confirm user roles are correctly assigned and no unauthorised access has occurred.", ROSE);
gap();

sectionBar("WHAT AUDITOR CANNOT DO", DARK);
twoBullets([
  "Cannot approve or reject KYC applications",
  "Cannot approve or reject EOI applications",
  "Cannot initiate or modify payment transactions",
  "Cannot create, edit, or delete offerings or residences",
  "Cannot change any user's role or account status",
  "Cannot modify payment plans or surcharge rates",
  "Cannot create or send notices to users",
  "Cannot access investor-side marketplace or simulator",
], ROSE);

sectionBar("ROLE ACCESS MATRIX");
need(16 * 13 + 20);
const matrixData = [
  ["Capability",              "Super Admin", "Uni Admin", "Prop. Mgr", "Finance",  "Investor", "Auditor"],
  ["Manage Universities",     "✓",           "–",          "–",         "–",        "–",        "–"],
  ["Manage Residences",       "✓",           "✓",          "View",      "–",        "–",        "–"],
  ["Create Offerings",        "✓",           "✓",          "–",         "–",        "–",        "–"],
  ["Review EOI Applications", "✓",           "✓",          "✓",         "–",        "–",        "–"],
  ["Approve / Reject KYC",    "✓",           "–",          "–",         "✓",        "–",        "–"],
  ["Manage Payment Plans",    "✓",           "–",          "–",         "✓",        "–",        "–"],
  ["Manage User Roles",       "✓",           "–",          "–",         "–",        "–",        "–"],
  ["View All Reports",        "✓",           "Scoped",     "Scoped",    "✓",        "Own only", "✓ R/O"],
  ["Submit EOI",              "–",           "–",          "–",         "–",        "✓",        "–"],
  ["Make Payments",           "–",           "–",          "–",         "–",        "✓",        "–"],
  ["CSV Export",              "✓",           "✓",          "✓",         "✓",        "–",        "✓"],
  ["Create Notices",          "✓",           "–",          "–",         "–",        "–",        "–"],
];
const cols = matrixData[0].length;
const cw = CW / cols;
matrixData.forEach((row, ri) => {
  const bg = ri === 0 ? DARK : ri % 2 === 0 ? "#f8fafc" : WHITE;
  fillRect(ML, cy, CW, 16, bg);
  row.forEach((cell, ci) => {
    const isH = ri === 0;
    const col = isH ? WHITE : cell === "✓" ? GREEN : cell === "–" ? "#94a3b8" : AMBER;
    doc.fillColor(col).fontSize(isH ? 7 : 7.5)
      .font(isH || cell === "✓" ? "Helvetica-Bold" : "Helvetica")
      .text(cell, ML + ci * cw + 3, cy + 4, { width: cw - 5 });
  });
  cy += 16;
});

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 8 — INVESTOR: REGISTRATION, KYC & MARKETPLACE
// ═══════════════════════════════════════════════════════════════════════════
newPage("Investor — Registration, KYC & Marketplace", "Self-service onboarding, identity verification, and offering discovery", TEAL);

bodyText(
  "The Investor is the primary end-user of ResidePro. The platform provides a complete self-service journey: " +
  "from registering and completing KYC verification, to browsing investment opportunities and running financial simulations."
);

sectionBar("ACCOUNT REGISTRATION", TEAL);
bullet("SSO Login",       "Sign in using secure OIDC/PKCE single sign-on. No password required.", TEAL);
bullet("Automatic Role",  "New accounts are automatically assigned the Investor role on first login.", TEAL);
bullet("Profile",         "View personal profile: name, email, role, KYC status, and account creation date.", TEAL);
gap();

sectionBar("KYC SELF-SERVICE", TEAL);
bullet("KYC Form",        "Fill in full legal name, date of birth, nationality, BVN, NIN, and residential address.", TEAL);
bullet("Document Upload", "Upload up to three identity documents (government ID, passport, utility bill). Stored securely in cloud object storage.", TEAL);
bullet("Submission",      "Submit KYC for review. A Finance Officer or Super Admin approves or rejects.", TEAL);
bullet("Status Tracking", "View KYC status in real time: pending / approved / rejected. Rejection reason shown when applicable.", TEAL);
bullet("Resubmission",    "If rejected, investor can correct information and resubmit.", TEAL);
bullet("Gate",            "KYC approval is required before submitting any EOI or making any payment. Attempting to access gated routes while unapproved returns HTTP 403.", TEAL);
gap();

sectionBar("INVESTMENT MARKETPLACE", TEAL);
bullet("Offering Listings",    "Browse all active investment offerings. Each listing shows: type, residence, price per bed, yield rate, available beds, and close date.", TEAL);
bullet("Offering Types",       "Listings clearly show whether each is Equity, Debt, Hybrid, or REIT-style with a description of the return structure.", TEAL);
bullet("Availability Indicator", "Real-time bed availability per offering. Fully subscribed listings are clearly marked.", TEAL);
bullet("Offering Detail",      "Expand any listing for full details: projected annual return, minimum investment, and installment breakdown.", TEAL);
gap();

sectionBar("FINANCIAL SIMULATION ENGINE", TEAL);
bullet("Simulator Modal",    "Opens on any offering. Investor selects bed count and payment plan.", TEAL);
bullet("Total Investment",   "Shows base investment (price per bed × beds) before surcharge.", TEAL);
bullet("Surcharge Applied",  "Applies the configured surcharge for the selected plan to the base total.", TEAL);
bullet("Installment Breakdown", "Each installment amount shown. Non-final: Math.floor to the cent. Final: exact residual — no rounding error.", TEAL);
bullet("Return Projection",  "Projected annual return, cumulative return over the investment period, and estimated break-even year.", TEAL);
bullet("Plan Comparison",    "Switch between plans instantly to compare cost-of-capital across options.", TEAL);
gap();

sectionBar("IN-APP NOTICES", TEAL);
bullet("Receive Notices", "Receives targeted notices for KYC status changes, EOI decisions, payment confirmations, and dispute events.", TEAL);
bullet("Notice Inbox",    "View all received notices with timestamps. Unread notices are highlighted.", TEAL);

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 9 — INVESTOR: EOI, PAYMENTS & TRACKING
// ═══════════════════════════════════════════════════════════════════════════
newPage("Investor — EOI, Payments & Portfolio Tracking", "Expression of interest submission, Paystack checkout, and installment management", TEAL);

sectionBar("EOI SUBMISSION", TEAL);
bullet("Prerequisites",        "Investor must be KYC-approved. The system validates this at the route level.", TEAL);
bullet("Beds Selection",       "Choose number of bed spaces (min 1, max = current available beds on the offering).", TEAL);
bullet("Payment Plan",         "Choose from available plans. Simulator shows the updated installment breakdown.", TEAL);
bullet("Investment Confirm",   "Review the total investment amount (inclusive of surcharge) before final submission.", TEAL);
bullet("Availability Lock",    "Submitted EOIs reserve beds until rejected or payment lapses — prevents double-allocation.", TEAL);
bullet("Duplicate Guard",      "Cannot submit a second active EOI for the same offering while one is pending or approved.", TEAL);
gap();

sectionBar("MY APPLICATIONS TAB", TEAL);
bullet("Application List",     "All submitted EOIs: offering name, beds, plan, total amount, and current status.", TEAL);
bullet("Status Badges",        "Pending (under review) / Approved (payment unlocked) / Paid (complete) / Rejected (with reason).", TEAL);
bullet("Installment Progress", "For approved installment applications, shows how many have been paid (e.g., 2 of 6) and last payment date.", TEAL);
bullet("Rejection Reason",     "If rejected, the reviewer's reason note is displayed on the application.", TEAL);
gap();

sectionBar("PAYSTACK PAYMENT FLOW", TEAL);
bullet("Pay Now Button",       "Appears on any approved EOI. Clicking initiates the payment process.", TEAL);
bullet("Initiation",           "Platform calls Paystack Transactions API with the correct installment amount for the next unpaid installment.", TEAL);
bullet("Installment Maths",    "Non-final: Math.floor((total/n)×100)/100. Final: exact residual = total − sum of prior installments. No over-charge.", TEAL);
bullet("Checkout Redirect",    "Investor is redirected to Paystack's hosted checkout. No card data passes through ResidePro's servers.", TEAL);
bullet("Webhook Confirmation", "Paystack sends charge.success to the platform webhook. Signature verified via HMAC-SHA512 before processing.", TEAL);
bullet("Installment Update",   "On every successful payment, installments_paid and last_paid_at are updated in real time on the application record.", TEAL);
bullet("Completion",           "When all installments are paid: application marked Paid, ownership record created, investor receives a confirmation notice.", TEAL);
bullet("Failed Payments",      "Investor receives an in-app notice and can retry via the Pay Now button.", TEAL);
gap();

sectionBar("MY PAYMENTS TAB", TEAL);
bullet("Payment History",      "Complete chronological list: offering, amount, installment number, status, and date.", TEAL);
bullet("Status Indicators",    "Pending (initiated, not confirmed) / Success (confirmed by webhook) / Failed.", TEAL);
bullet("Installment Labels",   "Each row shows the installment number (e.g., Installment 2 of 6) for multi-plan clarity.", TEAL);
gap();

sectionBar("PORTFOLIO & OWNERSHIP", TEAL);
bullet("Ownership Records",    "Once fully paid, an ownership record is created: residence, university, bed-spaces, total amount, and acquisition date.", TEAL);
bullet("Portfolio View",       "Investor can view all active ownership records as their hostel investment portfolio.", TEAL);
gap();

sectionBar("INVESTOR COMPLETE JOURNEY", DARK);
const journey = [
  ["Sign in via OIDC/PKCE SSO",                    TEAL],
  ["Complete KYC form + document upload",            TEAL],
  ["KYC approved by Finance Officer",                GREEN],
  ["Browse marketplace → run simulator",             TEAL],
  ["Submit EOI: select beds + payment plan",         TEAL],
  ["Property Manager / Uni Admin approves EOI",      INDIGO],
  ["Click Pay Now → Paystack checkout",              GREEN],
  ["Webhook confirms → installmentsPaid updated",    GREEN],
  ["Repeat for each installment (if installment plan)", AMBER],
  ["Final payment → Application marked Paid → Ownership record created", GREEN],
];
const jw = (CW - 8) / 2;
for (let i = 0; i < journey.length; i += 2) {
  need(24);
  [0, 1].forEach(c => {
    if (!journey[i + c]) return;
    const [txt, col] = journey[i + c];
    const jx = ML + c * (jw + 8);
    fillRect(jx, cy, 22, 20, col);
    doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(String(i + c + 1), jx, cy + 5, { width: 22, align: "center" });
    fillRect(jx + 22, cy, jw - 22, 20, "#f8fafc");
    doc.rect(jx + 22, cy, jw - 22, 20).lineWidth(0.5).stroke("#e2e8f0");
    doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(txt, jx + 27, cy + 5, { width: jw - 32 });
  });
  cy += 24;
}

finishPage();

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 10 — PAYSTACK & SECURITY
// ═══════════════════════════════════════════════════════════════════════════
newPage("Payments Security & Feature Summary", "Paystack integration detail, security model, and complete feature checklist", DARK);

sectionBar("PAYSTACK INTEGRATION — TECHNICAL DETAIL", DARK);
const psRows = [
  ["Initiation",          "POST /api/investor/payments/initiate validates approved EOI, calculates installment amount, calls Paystack API, stores pending row."],
  ["Installment maths",   "Non-final: Math.floor((total/n)×100)/100. Final: total − sum(prior payments). Prevents over-charge on last installment."],
  ["Paystack reference",  "Unique reference stored per payment row — used as idempotency key for webhook lookup."],
  ["Checkout redirect",   "Client redirected to Paystack hosted checkout. Zero card data touches ResidePro servers."],
  ["Webhook endpoint",    "POST /api/webhooks/paystack — express.raw() before express.json(). HMAC-SHA512 on raw body."],
  ["Fail-closed",         "Webhook returns HTTP 400 and skips processing if PAYSTACK_SECRET_KEY is absent from environment."],
  ["State machine",       "Payment transitions pending → success only. Conditional UPDATE WHERE status='pending' WITH RETURNING check. Duplicates discarded."],
  ["Ownership dedup",     "Before inserting ownership record, platform queries for existing (investorId, offeringId). Insert skipped if present."],
  ["Concurrent guard",    "Partial unique index: payments(offering_application_id, installment_number) WHERE status='pending' prevents concurrent duplicate initiation."],
  ["charge.failed",       "Marks payment as failed, sends investor in-app notice to retry."],
  ["Dispute events",      "dispute.* webhook events are logged and the investor is notified."],
  ["installmentsPaid",    "Updated on every successful charge.success event, not just the final one — real-time progress tracking."],
];
psRows.forEach(([l, d], i) => featureRow(l, d, i % 2 === 0));
gap();

sectionBar("SECURITY MODEL", DARK);
twoBullets([
  "requireAuth middleware on all API routes — missing session → HTTP 401",
  "requireRoles() layered on every sensitive route group — wrong role → 403",
  "requireKYCApproved gates all investor transactional routes",
  "Zod schema validation on all API endpoints — bad input → HTTP 400",
  "PostgreSQL + Drizzle ORM — parameterised queries only, no SQL interpolation",
  "Sessions stored server-side; ID via signed HTTP-only cookies",
  "HMAC-SHA512 webhook verification; fail-closed if secret key absent",
  "Secrets via environment variables — never hardcoded in source",
  "Partial unique DB index prevents payment race conditions",
  "Idempotent webhook processing — retries cannot create duplicate ownership",
], DARK);
gap();

sectionBar("COMPLETE FEATURE CHECKLIST", TEAL);
const allF = [
  ["✓ OIDC/PKCE Auth",            "Secure SSO, server-side sessions, signed cookies"],
  ["✓ 6 User Roles",              "Super Admin → Auditor with full RBAC"],
  ["✓ Multi-Tenancy",             "University-scoped data isolation"],
  ["✓ KYC Module",                "Form, upload, review queue, approve/reject"],
  ["✓ KYC Gate",                  "Transactional routes blocked until approved"],
  ["✓ 4 Offering Types",          "Equity, Debt, Hybrid, REIT-style"],
  ["✓ Offering Marketplace",      "Browse, filter, and view all active offerings"],
  ["✓ Financial Simulator",       "Real-time cost, installment, and return projection"],
  ["✓ EOI Submission",            "Beds + plan selection with guards"],
  ["✓ EOI Admin Review",          "Approve / reject with notes, university-scoped"],
  ["✓ 4 Payment Plans",           "Lump sum, 3, 6, 12 installments"],
  ["✓ Surcharge Configuration",   "Per-plan rates set by Finance Officer"],
  ["✓ Paystack Integration",      "Initiate, redirect, HMAC webhook, state machine"],
  ["✓ Installment Tracking",      "installmentsPaid + lastPaidAt on every payment"],
  ["✓ Ownership Records",         "Auto-created on full payment; deduplicated"],
  ["✓ In-App Notices",            "Targeted (userId) and broadcast (role)"],
  ["✓ Financial Reports",         "Payments, KYC, EOI, Ownership with CSV export"],
  ["✓ Audit Read-Only Access",    "Auditor sees all reports, no write capability"],
  ["✓ Cloud Object Storage",      "KYC documents; public + private bucket separation"],
  ["✓ OpenAPI + Codegen",         "Type-safe client from OpenAPI spec via orval"],
];
const fcw = (CW - 10) / 2;
for (let i = 0; i < allF.length; i += 2) {
  need(18);
  [0, 1].forEach(c => {
    if (!allF[i + c]) return;
    const [lbl, desc] = allF[i + c];
    const fx = ML + c * (fcw + 10);
    fillRect(fx, cy, fcw, 17, Math.floor((i + c) / 2) % 2 === 0 ? "#f0fdfa" : "#f8fafc");
    doc.fillColor(GREEN).fontSize(7.5).font("Helvetica-Bold").text(lbl, fx + 5, cy + 4, { width: fcw * 0.44 });
    doc.fillColor(LIGHT).fontSize(7).font("Helvetica").text(desc, fx + fcw * 0.44 + 3, cy + 4, { width: fcw * 0.53 });
  });
  cy += 17;
}
cy += 8;

need(42);
fillRect(ML, cy, CW, 38, DARK);
doc.fillColor(TEAL).fontSize(11).font("Helvetica-Bold")
  .text("ResidePro — Built for Scale, Designed for Trust", ML + 12, cy + 8, { width: CW - 24, align: "center" });
doc.fillColor("#94a3b8").fontSize(8).font("Helvetica")
  .text("Full-stack  ·  Multi-role  ·  Secure  ·  Production-ready", ML + 12, cy + 24, { width: CW - 24, align: "center" });
cy += 38;

finishPage();

doc.end();
stream.on("finish", () => {
  console.log(`PDF generated: ${outputPath} (${pageCount} pages)`);
});
stream.on("error", err => { console.error(err); process.exit(1); });
