import PDFDocument from "pdfkit";
import { createWriteStream } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(__dirname, "../exports/ResidePro-Platform-Proposal.pdf");

const BRAND_TEAL = "#0d9488";
const BRAND_DARK = "#0f172a";
const BRAND_MID = "#334155";
const BRAND_LIGHT = "#64748b";
const BRAND_BG = "#f0fdfa";
const WHITE = "#ffffff";
const ACCENT_AMBER = "#d97706";

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 0, bottom: 0, left: 0, right: 0 },
  info: {
    Title: "ResidePro — Hostel Investment Platform",
    Author: "ResidePro",
    Subject: "Platform Feature Proposal",
  },
});

const stream = createWriteStream(outputPath);
doc.pipe(stream);

const PW = doc.page.width;
const PH = doc.page.height;
const ML = 48;
const MR = PW - 48;
const CW = MR - ML;

// ─── helpers ───────────────────────────────────────────────────────────────

function filledRect(x, y, w, h, color) {
  doc.rect(x, y, w, h).fill(color);
}

function sectionHeader(text, y) {
  filledRect(ML, y, CW, 28, BRAND_TEAL);
  doc.fillColor(WHITE).fontSize(11).font("Helvetica-Bold")
    .text(text, ML + 12, y + 8, { width: CW - 24 });
  return y + 28;
}

function subHeader(text, y) {
  doc.fillColor(BRAND_TEAL).fontSize(10).font("Helvetica-Bold")
    .text(text, ML, y);
  return y + 16;
}

function bodyText(text, y, opts = {}) {
  doc.fillColor(BRAND_MID).fontSize(9).font("Helvetica")
    .text(text, ML, y, { width: CW, lineGap: 2, ...opts });
  return doc.y + 4;
}

function bullet(text, y, indent = 0) {
  const bx = ML + indent;
  doc.fillColor(BRAND_TEAL).fontSize(9).font("Helvetica-Bold")
    .text("•", bx, y, { width: 10, continued: false });
  doc.fillColor(BRAND_MID).fontSize(9).font("Helvetica")
    .text(text, bx + 12, y, { width: CW - indent - 12 });
  return doc.y + 2;
}

function twoBullets(items, y) {
  const col = CW / 2;
  const left = items.slice(0, Math.ceil(items.length / 2));
  const right = items.slice(Math.ceil(items.length / 2));
  const startY = y;
  let ly = startY;
  for (const t of left) {
    doc.fillColor(BRAND_TEAL).fontSize(9).font("Helvetica-Bold").text("•", ML, ly, { width: 10 });
    doc.fillColor(BRAND_MID).fontSize(9).font("Helvetica").text(t, ML + 12, ly, { width: col - 14 });
    ly = doc.y + 2;
  }
  let ry = startY;
  for (const t of right) {
    doc.fillColor(BRAND_TEAL).fontSize(9).font("Helvetica-Bold").text("•", ML + col, ry, { width: 10 });
    doc.fillColor(BRAND_MID).fontSize(9).font("Helvetica").text(t, ML + col + 12, ry, { width: col - 14 });
    ry = doc.y + 2;
  }
  return Math.max(ly, ry) + 4;
}

function roleCard(title, desc, x, y, w) {
  filledRect(x, y, w, 52, BRAND_BG);
  doc.rect(x, y, w, 52).stroke(BRAND_TEAL);
  doc.fillColor(BRAND_DARK).fontSize(9).font("Helvetica-Bold").text(title, x + 8, y + 8, { width: w - 16 });
  doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica").text(desc, x + 8, y + 22, { width: w - 16, lineGap: 1 });
}

function featureBox(icon, title, lines, x, y, w) {
  const h = 16 + lines.length * 13 + 12;
  filledRect(x, y, w, h, "#f8fafc");
  doc.rect(x, y, w, h).stroke("#e2e8f0");
  doc.rect(x, y, 3, h).fill(BRAND_TEAL);
  doc.fillColor(BRAND_DARK).fontSize(9).font("Helvetica-Bold").text(`${icon}  ${title}`, x + 10, y + 8, { width: w - 16 });
  let ly = y + 22;
  for (const l of lines) {
    doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica").text(`· ${l}`, x + 10, ly, { width: w - 16 });
    ly += 13;
  }
  return y + h + 8;
}

function statBox(label, value, x, y, w) {
  filledRect(x, y, w, 44, BRAND_DARK);
  doc.fillColor(BRAND_TEAL).fontSize(16).font("Helvetica-Bold").text(value, x + 8, y + 6, { width: w - 16, align: "center" });
  doc.fillColor("#94a3b8").fontSize(8).font("Helvetica").text(label, x + 8, y + 28, { width: w - 16, align: "center" });
}

function pageNumber(n) {
  doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica")
    .text(`${n}`, 0, PH - 24, { width: PW, align: "center" });
}

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 1 — COVER
// ═══════════════════════════════════════════════════════════════════════════

// Hero background
filledRect(0, 0, PW, 320, BRAND_DARK);

// Decorative teal stripe
filledRect(0, 0, 6, 320, BRAND_TEAL);

// Product name
doc.fillColor(BRAND_TEAL).fontSize(38).font("Helvetica-Bold")
  .text("ResidePro", ML, 68, { width: CW });

doc.fillColor(WHITE).fontSize(16).font("Helvetica")
  .text("Hostel Investment Platform", ML, 115, { width: CW });

// Tagline
doc.fillColor("#94a3b8").fontSize(10.5).font("Helvetica")
  .text("Connecting universities, property managers, and investors\nthrough a transparent, fully-digital accommodation ecosystem.", ML, 144, { width: CW, lineGap: 4 });

// Stats row
const sw = (CW - 30) / 4;
const sx = ML;
const sy = 210;
statBox("User Roles", "6", sx, sy, sw);
statBox("KYC Flow", "Full", sx + sw + 10, sy, sw);
statBox("Payment Plans", "4", sx + (sw + 10) * 2, sy, sw);
statBox("Paystack", "Live", sx + (sw + 10) * 3, sy, sw);

// White content area begins
filledRect(0, 320, PW, PH - 320, WHITE);

// Tagline below hero
let cy = 340;
doc.fillColor(BRAND_DARK).fontSize(13).font("Helvetica-Bold")
  .text("Platform Overview", ML, cy); cy += 22;

doc.fillColor(BRAND_MID).fontSize(9.5).font("Helvetica")
  .text(
    "ResidePro is a full-stack web platform that digitises university-linked hostel investments from end to end. " +
    "Super Admins manage the ecosystem; universities, property managers, and finance officers coordinate on " +
    "accommodation offerings; while investors browse opportunities, undergo KYC verification, submit expressions " +
    "of interest, run financial simulations, and pay securely via Paystack — all within a single integrated portal.",
    ML, cy, { width: CW, lineGap: 3 }
  );
cy = doc.y + 16;

cy = sectionHeader("TECHNOLOGY STACK", cy); cy += 10;

const techCols = 3;
const techW = (CW - 20) / techCols;
const techs = [
  ["Frontend", "React 18 + Vite 5\nTailwind CSS + shadcn/ui\nTanStack Query"],
  ["Backend", "Express 5 (TypeScript)\nDrizzle ORM + PostgreSQL\nZod validation"],
  ["Auth & Payments", "OIDC/PKCE Authentication\nPaystack (initiate + webhook)\nHMAC-SHA512 verification"],
];
techs.forEach(([title, body], i) => {
  const tx = ML + i * (techW + 10);
  filledRect(tx, cy, techW, 70, "#f8fafc");
  doc.rect(tx, cy, techW, 70).stroke("#e2e8f0");
  doc.rect(tx, cy, techW, 18).fill(BRAND_TEAL);
  doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text(title, tx + 6, cy + 5, { width: techW - 12 });
  doc.fillColor(BRAND_MID).fontSize(8.5).font("Helvetica").text(body, tx + 6, cy + 22, { width: techW - 12, lineGap: 2 });
});
cy += 80;

cy = sectionHeader("PREPARED FOR", cy); cy += 10;
doc.fillColor(BRAND_MID).fontSize(9.5).font("Helvetica")
  .text("Trinity Investment Group  ·  University Accommodation Partnerships  ·  Hostel Investment Syndicate", ML, cy, { width: CW, align: "center" });
cy += 20;

doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica")
  .text("Confidential  ·  April 2026", ML, cy, { width: CW, align: "center" });

pageNumber(1);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 2 — USER ROLES
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
filledRect(0, 0, PW, 56, BRAND_DARK);
doc.rect(0, 0, 6, 56).fill(BRAND_TEAL);
doc.fillColor(WHITE).fontSize(18).font("Helvetica-Bold").text("User Roles & Access Control", ML, 16, { width: CW });
cy = 72;

doc.fillColor(BRAND_MID).fontSize(9.5).font("Helvetica")
  .text("ResidePro implements a six-role hierarchy with route-level and component-level guards. Every API route is protected by authentication middleware; role-specific guards are layered on top.", ML, cy, { width: CW, lineGap: 3 });
cy = doc.y + 16;

const roles = [
  ["Super Admin", "Full platform access. Manages universities, residences, offerings, users, payment plans, and surcharges. Views all financial reports and audit trails."],
  ["University Admin", "Manages offerings and residences associated with their university. Reviews EOI applications and investor KYC status."],
  ["Property Manager", "Handles day-to-day property operations. Reviews and processes EOI applications. Manages occupancy and unit availability."],
  ["Finance Officer", "Manages payment reports, payment plan configuration, and surcharge rules. Oversees investor payment status and installment progress."],
  ["Investor", "Self-registers with KYC verification. Browses the offering marketplace, runs financial simulations, submits EOI applications, and pays via Paystack."],
  ["Auditor", "Read-only access to all financial reports, payment records, and application history for compliance and audit purposes."],
];

const rcw = (CW - 10) / 2;
for (let i = 0; i < roles.length; i += 2) {
  const rx = ML + (i % 2 === 0 ? 0 : rcw + 10);
  roleCard(roles[i][0], roles[i][1], ML, cy, rcw);
  if (roles[i + 1]) roleCard(roles[i + 1][0], roles[i + 1][1], ML + rcw + 10, cy, rcw);
  cy += 62;
}

cy = sectionHeader("AUTHENTICATION ARCHITECTURE", cy); cy += 10;

const authItems = [
  "OpenID Connect (OIDC) with PKCE — zero-password, passwordless login",
  "Session persisted server-side via signed cookies",
  "Automatic role assignment on first login (default: Investor)",
  "requireAuth middleware on all protected API routes",
  "requireRoles(...) middleware for fine-grained role gates",
  "KYC gate (requireKYCApproved) on investor transactional routes",
  "Fail-closed design — unauthenticated requests return 401/403",
  "Admin dashboard locked to staff roles only",
];
cy = twoBullets(authItems, cy);

cy = sectionHeader("MULTI-TENANCY & UNIVERSITY LINKING", cy); cy += 10;
cy = bodyText(
  "Each university account is isolated. Offerings, residences, and investor applications are scoped to a university, ensuring data separation. Super Admins can view and manage across all universities.",
  cy
);

pageNumber(2);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 3 — INVESTOR JOURNEY
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
filledRect(0, 0, PW, 56, BRAND_DARK);
doc.rect(0, 0, 6, 56).fill(BRAND_TEAL);
doc.fillColor(WHITE).fontSize(18).font("Helvetica-Bold").text("Investor Self-Service Journey", ML, 16, { width: CW });
cy = 72;

const steps = [
  ["1", "Register & Authenticate", "Visit the platform and log in using secure OIDC/PKCE single sign-on. A default Investor role is automatically assigned on first sign-in."],
  ["2", "Complete KYC", "Fill in personal details, upload identity documents, and submit a KYC application. A Finance Officer or Admin reviews and approves/rejects the submission."],
  ["3", "Browse Marketplace", "Explore active hostel investment offerings filtered by university, offering type, availability, and investment amount. Each listing shows return projections."],
  ["4", "Run Financial Simulation", "Open the simulator modal on any offering. Input bed-space count, select a payment plan, and instantly see projected total cost, ROI timeline, and installment breakdown."],
  ["5", "Submit Expression of Interest", "Select a number of beds, choose a payment plan, and submit an EOI. The system validates KYC approval, bed availability, and minimum investment threshold."],
  ["6", "Await Admin Review", "Property Managers and University Admins review EOI submissions. Applications can be Approved or Rejected with a reason note."],
  ["7", "Pay via Paystack", "Approved investors click Pay Now. The API initiates a Paystack transaction and redirects to the Paystack checkout page. Supports lump sum and installment plans."],
  ["8", "Track Progress", "The My Applications tab shows EOI status and installment progress. My Payments tab shows a complete payment history (pending / success / failed)."],
];

const stepW = (CW - 10) / 2;
for (let i = 0; i < steps.length; i++) {
  const col = i % 2;
  const row = Math.floor(i / 2);
  if (i % 2 === 0 && i > 0) cy += 0;
  const sx = ML + col * (stepW + 10);
  const sy2 = cy + Math.floor(i / 2) * 0;

  if (col === 0) {
    const rowCy = cy;
    const [n, title, desc] = steps[i];
    const [n2, title2, desc2] = steps[i + 1] || [];

    // left
    const lh = 68;
    filledRect(sx, rowCy, stepW, lh, "#f8fafc");
    doc.rect(sx, rowCy, stepW, lh).stroke("#e2e8f0");
    filledRect(sx, rowCy, 28, lh, BRAND_TEAL);
    doc.fillColor(WHITE).fontSize(14).font("Helvetica-Bold").text(n, sx, rowCy + 24, { width: 28, align: "center" });
    doc.fillColor(BRAND_DARK).fontSize(8.5).font("Helvetica-Bold").text(title, sx + 34, rowCy + 8, { width: stepW - 40 });
    doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica").text(desc, sx + 34, rowCy + 22, { width: stepW - 40, lineGap: 1.5 });

    // right
    if (n2) {
      const rx = ML + stepW + 10;
      filledRect(rx, rowCy, stepW, lh, "#f8fafc");
      doc.rect(rx, rowCy, stepW, lh).stroke("#e2e8f0");
      filledRect(rx, rowCy, 28, lh, BRAND_DARK);
      doc.fillColor(BRAND_TEAL).fontSize(14).font("Helvetica-Bold").text(n2, rx, rowCy + 24, { width: 28, align: "center" });
      doc.fillColor(BRAND_DARK).fontSize(8.5).font("Helvetica-Bold").text(title2, rx + 34, rowCy + 8, { width: stepW - 40 });
      doc.fillColor(BRAND_LIGHT).fontSize(8).font("Helvetica").text(desc2, rx + 34, rowCy + 22, { width: stepW - 40, lineGap: 1.5 });
    }

    cy += lh + 8;
  }
}

cy += 4;
cy = sectionHeader("KYC VERIFICATION MODULE", cy); cy += 10;

const kycItems = [
  "Investor submits full name, BVN/NIN, nationality, date of birth, address",
  "Document upload (ID card, passport, utility bill) stored securely",
  "Admin dashboard shows pending KYC queue with applicant details",
  "One-click Approve / Reject with optional rejection reason",
  "KYC status badge visible on investor profile and admin lists",
  "Approved status gates all transactional investor routes (EOI, payments)",
  "In-app notice sent to investor on status change",
  "Auditors can view KYC records in read-only mode",
];
cy = twoBullets(kycItems, cy);

pageNumber(3);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 4 — OFFERINGS & SIMULATION
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
filledRect(0, 0, PW, 56, BRAND_DARK);
doc.rect(0, 0, 6, 56).fill(BRAND_TEAL);
doc.fillColor(WHITE).fontSize(18).font("Helvetica-Bold").text("Offerings, Simulation & EOI Flow", ML, 16, { width: CW });
cy = 72;

// Offering types
cy = sectionHeader("OFFERING TYPES", cy); cy += 10;
const offeringTypes = [
  ["Equity", "Investors receive a proportional ownership stake in a hostel residence. Returns are tied to bed-space occupancy revenue and long-term capital appreciation."],
  ["Debt", "Investors provide debt capital at a fixed interest rate. Regular interest payments are made from rental income; principal is returned at maturity."],
  ["Hybrid", "Combines equity participation with a guaranteed minimum debt return, giving investors both upside potential and downside protection."],
  ["REIT-style", "Pooled investment in a portfolio of hostel residences. Distributions are paid quarterly from aggregated rental yields across all properties."],
];
const otW = (CW - 10) / 2;
for (let i = 0; i < offeringTypes.length; i++) {
  const col = i % 2;
  if (col === 0 && i > 0) cy += 0;
  const ox = ML + col * (otW + 10);
  if (col === 0) {
    const rowY = cy;
    const [t1, d1] = offeringTypes[i];
    const [t2, d2] = offeringTypes[i + 1] || [];
    const lh = 56;
    filledRect(ox, rowY, otW, lh, BRAND_BG);
    doc.rect(ox, rowY, otW, lh).stroke(BRAND_TEAL);
    doc.rect(ox, rowY, otW, 16).fill(BRAND_TEAL);
    doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text(t1, ox + 6, rowY + 4, { width: otW - 12 });
    doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(d1, ox + 6, rowY + 20, { width: otW - 12, lineGap: 1.5 });
    if (t2) {
      const rx = ML + otW + 10;
      filledRect(rx, rowY, otW, lh, BRAND_BG);
      doc.rect(rx, rowY, otW, lh).stroke(BRAND_TEAL);
      doc.rect(rx, rowY, otW, 16).fill(BRAND_DARK);
      doc.fillColor(BRAND_TEAL).fontSize(8.5).font("Helvetica-Bold").text(t2, rx + 6, rowY + 4, { width: otW - 12 });
      doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(d2, rx + 6, rowY + 20, { width: otW - 12, lineGap: 1.5 });
    }
    cy += lh + 8;
  }
}

cy = sectionHeader("FINANCIAL SIMULATION ENGINE", cy); cy += 10;
cy = bodyText(
  "Every offering listing includes an interactive simulator modal. Investors enter their desired number of bed spaces, choose a payment plan, and the engine instantly computes the complete financial picture:",
  cy
);
const simItems = [
  "Total investment amount (price per bed × quantity)",
  "Payment plan surcharge applied as a percentage markup",
  "Number of installments and amount per installment",
  "Final installment residual (exact to the cent, never over-charges)",
  "Projected annual return based on offering yield rate",
  "Break-even analysis and cumulative return over investment period",
  "Visual presentation with clear labels in Nigerian Naira (₦)",
  "Works for all 4 offering types and all 4 payment plans",
];
cy = twoBullets(simItems, cy);

cy = sectionHeader("EOI APPLICATION FLOW", cy); cy += 10;
cy = featureBox("📋", "Submission", ["Select beds to invest in (min 1, max available)", "Choose payment plan (lump sum / 3 / 6 / 12 installments)", "Confirm investment total before submitting", "System validates KYC approval and bed availability"], ML, cy, CW / 2 - 4);
const eoiY = cy - (cy - (cy - 4));
featureBox("✅", "Admin Review", ["EOI queue visible to University Admins and Property Managers", "Approve or reject with one click; rejection note recorded", "Status changes immediately reflected on investor dashboard", "Approved applications unlock Pay Now button"], ML + CW / 2 + 4, cy - (doc.y - (cy - 4)) - 4, CW / 2 - 4);

// Recalculate since featureBox returns next y
const eoiBoxH = 16 + 4 * 13 + 12 + 8;
cy = cy + 4;

cy = sectionHeader("PAYMENT PLAN CONFIGURATION", cy); cy += 10;
const plans = [
  ["Lump Sum", "Full amount paid at once. No surcharge applied."],
  ["3 Installments", "Spread over 3 equal payments. Surcharge adds to total."],
  ["6 Installments", "6 monthly-style payments with configurable surcharge rate."],
  ["12 Installments", "Longest tenure; highest surcharge rate. Makes large investments accessible."],
];
const planW = (CW - 30) / 4;
plans.forEach(([name, desc], i) => {
  const px = ML + i * (planW + 10);
  filledRect(px, cy, planW, 56, "#f8fafc");
  doc.rect(px, cy, planW, 56).stroke("#e2e8f0");
  filledRect(px, cy, planW, 16, i === 0 ? BRAND_TEAL : BRAND_DARK);
  doc.fillColor(WHITE).fontSize(7.5).font("Helvetica-Bold").text(name, px + 4, cy + 5, { width: planW - 8 });
  doc.fillColor(BRAND_LIGHT).fontSize(7.5).font("Helvetica").text(desc, px + 4, cy + 20, { width: planW - 8, lineGap: 1.5 });
});
cy += 66;

pageNumber(4);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 5 — PAYSTACK & ADMIN
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
filledRect(0, 0, PW, 56, BRAND_DARK);
doc.rect(0, 0, 6, 56).fill(BRAND_TEAL);
doc.fillColor(WHITE).fontSize(18).font("Helvetica-Bold").text("Payments, Admin & Reporting", ML, 16, { width: CW });
cy = 72;

cy = sectionHeader("PAYSTACK PAYMENT INTEGRATION", cy); cy += 10;
cy = bodyText(
  "ResidePro integrates Paystack for secure, bank-grade payment processing. The integration supports both one-time lump-sum payments and multi-installment plans with server-side tracking.",
  cy
);

const payItems = [
  ["Initiation", "POST /investor/payments/initiate validates the application, calculates the correct installment amount (Math.floor for all non-final; exact residual for the final installment to avoid over-charge), calls the Paystack Transactions API, and stores a pending payment row."],
  ["Redirect Checkout", "Investor is redirected to Paystack's hosted checkout page. No card data ever touches ResidePro servers."],
  ["Webhook Verification", "POST /webhooks/paystack receives raw request body and verifies HMAC-SHA512 signature using the Paystack secret key. Fail-closed: rejects if secret is missing."],
  ["Idempotent Processing", "Webhook transitions payments pending→success only once (conditional UPDATE with WHERE status='pending' + RETURNING check). Duplicate events are silently discarded."],
  ["Ownership Record", "On full payment completion, an ownership_records row is created (guarded against duplicates by checking existing records before insert). The investor receives an in-app notice."],
  ["Installment Tracking", "offering_applications.installments_paid and last_paid_at are updated on every successful charge, giving real-time installment progress visibility."],
  ["Failed / Dispute Handling", "charge.failed and dispute webhook events mark payment as failed and notify the investor via an in-app notice."],
  ["Race Condition Protection", "Partial unique index on payments(offering_application_id, installment_number) WHERE status='pending' prevents duplicate concurrent initiation for the same installment."],
];

for (const [label, desc] of payItems) {
  filledRect(ML, cy, CW, 1, "#e2e8f0");
  cy += 6;
  doc.fillColor(BRAND_TEAL).fontSize(8.5).font("Helvetica-Bold").text(label, ML, cy, { width: 90, continued: false });
  doc.fillColor(BRAND_MID).fontSize(8.5).font("Helvetica").text(desc, ML + 96, cy, { width: CW - 96, lineGap: 1.5 });
  cy = doc.y + 5;
}

cy += 8;
cy = sectionHeader("ADMIN DASHBOARD CAPABILITIES", cy); cy += 10;
const adminItems = [
  "Manage universities, residences, and hostel offerings",
  "Configure payment plans and per-plan surcharge rates",
  "Review and process KYC applications with full document view",
  "Approve or reject EOI applications with reason notes",
  "View all investor profiles and their application history",
  "Monitor payment status across all investors in real time",
  "Create and publish in-app notices (platform-wide or targeted)",
  "Financial reports: revenue, payment history, installment status",
  "Audit trail access for Auditor role (read-only across all data)",
  "Manage user roles and access permissions",
];
cy = twoBullets(adminItems, cy);

cy = sectionHeader("REPORTING & EXPORTS", cy); cy += 10;
const reports = [
  ["Payments Report", "Full payment ledger: investor, offering, amount, plan, status, date. Exportable to CSV."],
  ["EOI / Applications", "All expressions of interest with status breakdown. Filter by university or offering."],
  ["KYC Status Report", "Pending / approved / rejected KYC counts with drill-down."],
  ["Ownership Records", "Bed-space ownership registry with investor, property, and purchase details."],
];
const rw = (CW - 10) / 2;
for (let i = 0; i < reports.length; i += 2) {
  const rowY = cy;
  const [t1, d1] = reports[i];
  const [t2, d2] = reports[i + 1] || [];
  const lh = 44;
  filledRect(ML, rowY, rw, lh, BRAND_BG);
  doc.rect(ML, rowY, rw, lh).stroke(BRAND_TEAL);
  doc.fillColor(BRAND_TEAL).fontSize(8.5).font("Helvetica-Bold").text(t1, ML + 8, rowY + 8, { width: rw - 16 });
  doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(d1, ML + 8, rowY + 22, { width: rw - 16 });
  if (t2) {
    filledRect(ML + rw + 10, rowY, rw, lh, BRAND_BG);
    doc.rect(ML + rw + 10, rowY, rw, lh).stroke(BRAND_TEAL);
    doc.fillColor(BRAND_TEAL).fontSize(8.5).font("Helvetica-Bold").text(t2, ML + rw + 18, rowY + 8, { width: rw - 16 });
    doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(d2, ML + rw + 18, rowY + 22, { width: rw - 16 });
  }
  cy += lh + 8;
}

pageNumber(5);

// ═══════════════════════════════════════════════════════════════════════════
// PAGE 6 — SECURITY & CLOSING
// ═══════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
filledRect(0, 0, PW, 56, BRAND_DARK);
doc.rect(0, 0, 6, 56).fill(BRAND_TEAL);
doc.fillColor(WHITE).fontSize(18).font("Helvetica-Bold").text("Security, Infrastructure & Summary", ML, 16, { width: CW });
cy = 72;

cy = sectionHeader("SECURITY ARCHITECTURE", cy); cy += 10;
const secItems = [
  "All API routes protected by requireAuth middleware — unauthenticated requests return 401",
  "Role-based access control via requireRoles() layered on every sensitive route group",
  "Paystack webhook uses express.raw() before JSON parsing for correct HMAC-SHA512 body verification",
  "Fail-closed webhook: returns 400 and skips processing if PAYSTACK_SECRET_KEY is not set",
  "Payment state machine: only pending→success transitions allowed; retries are discarded",
  "Partial unique DB index prevents concurrent duplicate payment initiation for the same installment",
  "Duplicate ownership record creation guarded by pre-insert existence check",
  "KYC gate (requireKYCApproved) prevents unapproved investors from submitting EOI or making payments",
  "Sensitive secrets managed via environment variables — never hardcoded in source",
  "All inputs validated with Zod schemas on every API endpoint",
  "PostgreSQL with Drizzle ORM — parameterised queries only, no raw SQL interpolation",
  "Session data stored server-side; session IDs transmitted via signed HTTP-only cookies",
];
cy = twoBullets(secItems, cy);

cy = sectionHeader("INFRASTRUCTURE & DEPLOYMENT", cy); cy += 10;
const infra = [
  ["Database", "PostgreSQL (managed)\nDrizzle ORM + migrations\nUUID + serial primary keys"],
  ["API Server", "Express 5 + TypeScript\nESBuild bundled\nPino structured logging"],
  ["Frontend", "Vite 5 build pipeline\nOpenAPI → orval codegen\nTanStack Query caching"],
  ["Object Storage", "Cloud Object Storage\nKYC document uploads\nPublic + private buckets"],
];
const iw = (CW - 30) / 4;
infra.forEach(([title, body], i) => {
  const ix = ML + i * (iw + 10);
  const ih = 68;
  filledRect(ix, cy, iw, ih, "#f8fafc");
  doc.rect(ix, cy, iw, ih).stroke("#e2e8f0");
  filledRect(ix, cy, iw, 18, BRAND_TEAL);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(title, ix + 5, cy + 5, { width: iw - 10 });
  doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(body, ix + 5, cy + 22, { width: iw - 10, lineGap: 2.5 });
});
cy += 80;

cy = sectionHeader("FEATURE SUMMARY", cy); cy += 10;
const summary = [
  ["✓ Authentication", "OIDC/PKCE Secure SSO"],
  ["✓ 6 User Roles", "Super Admin to Auditor"],
  ["✓ KYC Module", "Upload, review, approve/reject"],
  ["✓ Marketplace", "Offering listings with filters"],
  ["✓ 4 Offering Types", "Equity, Debt, Hybrid, REIT-style"],
  ["✓ EOI Flow", "Submit → Review → Approve/Reject"],
  ["✓ Simulation Engine", "Real-time financial projection"],
  ["✓ Paystack Payments", "Initiate, verify, track, webhook"],
  ["✓ Installment Plans", "1, 3, 6, 12 with surcharges"],
  ["✓ Ownership Records", "Created on full payment completion"],
  ["✓ In-App Notices", "Targeted and broadcast"],
  ["✓ Admin Dashboard", "Full management suite"],
  ["✓ Reports & CSV Export", "Payments, KYC, EOI, Ownership"],
  ["✓ Audit Access", "Read-only compliance view"],
];
const cols = 2;
const fw2 = (CW - 10) / cols;
for (let i = 0; i < summary.length; i += cols) {
  const rowY = cy;
  for (let c = 0; c < cols; c++) {
    if (!summary[i + c]) break;
    const [label, val] = summary[i + c];
    const fx = ML + c * (fw2 + 10);
    filledRect(fx, rowY, fw2, 18, i % 4 < 2 ? "#f0fdfa" : "#f8fafc");
    doc.fillColor(BRAND_TEAL).fontSize(8).font("Helvetica-Bold").text(label, fx + 8, rowY + 5, { width: fw2 / 2 - 8, continued: false });
    doc.fillColor(BRAND_MID).fontSize(8).font("Helvetica").text(val, fx + fw2 / 2, rowY + 5, { width: fw2 / 2 - 4 });
  }
  cy += 20;
}

cy += 8;
// Closing banner
filledRect(ML, cy, CW, 44, BRAND_DARK);
doc.fillColor(BRAND_TEAL).fontSize(11).font("Helvetica-Bold")
  .text("ResidePro — Built for Scale, Designed for Trust", ML + 16, cy + 10, { width: CW - 32, align: "center" });
doc.fillColor("#94a3b8").fontSize(8.5).font("Helvetica")
  .text("Full-stack • Secure • Production-ready", ML + 16, cy + 28, { width: CW - 32, align: "center" });

pageNumber(6);

doc.end();

stream.on("finish", () => {
  console.log("PDF generated:", outputPath);
});
stream.on("error", (err) => {
  console.error("Error:", err);
  process.exit(1);
});
