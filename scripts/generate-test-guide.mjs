import PDFDocument from "pdfkit";
import { createWriteStream } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(__dirname, "../exports/ResidePro-Test-Guide.pdf");

// ── Palette ──────────────────────────────────────────────────────────────────
const TEAL   = "#0d9488";
const DARK   = "#0f172a";
const MID    = "#334155";
const LIGHT  = "#64748b";
const WHITE  = "#ffffff";
const GREEN  = "#16a34a";
const INDIGO = "#4f46e5";
const ROSE   = "#e11d48";
const AMBER  = "#d97706";
const YELLOW_BG = "#fffbeb";
const GREEN_BG  = "#f0fdf4";
const RED_BG    = "#fff1f2";
const BLUE_BG   = "#eff6ff";

const APP_URL   = "https://d5a787fd-d662-4b97-8a4a-55c889726c0f-00-1x3qfky3kbnl3.worf.replit.dev/hostel-platform";

const doc = new PDFDocument({
  size: "A4",
  autoFirstPage: false,
  info: {
    Title: "ResidePro — Test Guide",
    Author: "ResidePro",
    Subject: "Client Testing Guide with Demo Logins",
  },
});
const stream = createWriteStream(outputPath);
doc.pipe(stream);

const PW = 595.28;
const PH = 841.89;
const ML = 44;
const CW = PW - ML - 44;
const PAGE_BOTTOM = PH - 28;
const HEADER_H = 50;

let cy = 0;
let pageCount = 0;
let currentTitle = "";
let currentColor = DARK;

// ── Page management ───────────────────────────────────────────────────────────
function drawHeader(title, color) {
  doc.rect(0, 0, PW, HEADER_H).fill(color);
  doc.rect(0, 0, 5, HEADER_H).fill(TEAL);
  doc.fillColor(WHITE).fontSize(15).font("Helvetica-Bold").text(title, ML, 16, { width: CW });
}

function newPage(title, color = DARK) {
  doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
  pageCount++;
  currentTitle = title;
  currentColor = color;
  drawHeader(title, color);
  cy = HEADER_H + 14;
}

function need(h) {
  if (cy + h > PAGE_BOTTOM) {
    doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica")
      .text(String(pageCount), 0, PH - 18, { width: PW, align: "center" });
    doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
    pageCount++;
    drawHeader(currentTitle + " (cont.)", currentColor);
    cy = HEADER_H + 14;
  }
}

function finishPage() {
  doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica")
    .text(String(pageCount), 0, PH - 18, { width: PW, align: "center" });
}

// ── Drawing helpers ───────────────────────────────────────────────────────────
const fillRect = (x, y, w, h, color) => doc.rect(x, y, w, h).fill(color);

function sectionBar(text, color = TEAL) {
  need(28);
  fillRect(ML, cy, CW, 20, color);
  doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text(text, ML + 10, cy + 6, { width: CW - 20 });
  cy += 28;
}

function gap(n = 6) { cy += n; }

function bodyText(text, opts = {}) {
  need(28);
  doc.fillColor(MID).fontSize(8.5).font("Helvetica").text(text, ML, cy, { width: CW, lineGap: 2, ...opts });
  cy = doc.y + 5;
}

function labelValue(label, value, y, x = ML) {
  doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica-Bold").text(label, x, y, { width: 80 });
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(value, x + 82, y, { width: CW - 82 });
}

// Login card
function loginCard(name, role, email, color, x, y, w) {
  const h = 66;
  fillRect(x, y, w, h, color);
  doc.rect(x, y, w, h).lineWidth(0.5).stroke(color);
  fillRect(x, y, w, 20, color);
  doc.fillColor(WHITE).fontSize(9).font("Helvetica-Bold").text(name, x + 8, y + 6, { width: w - 16 });
  fillRect(x, y + 20, w, h - 20, WHITE);
  doc.rect(x, y, w, h).lineWidth(0.5).stroke(color);
  doc.fillColor(LIGHT).fontSize(7).font("Helvetica-Bold").text("ROLE", x + 8, y + 25);
  doc.fillColor(DARK).fontSize(8).font("Helvetica-Bold").text(role, x + 8, y + 34, { width: w - 16 });
  doc.fillColor(LIGHT).fontSize(7).font("Helvetica-Bold").text("EMAIL", x + 8, y + 47);
  doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(email, x + 8, y + 56, { width: w - 16 });
  return y + h;
}

// Step box  (numbered step)
function step(n, text, detail, color = TEAL) {
  need(34);
  const stepH = detail ? 38 : 26;
  fillRect(ML, cy, 22, stepH, color);
  doc.fillColor(WHITE).fontSize(11).font("Helvetica-Bold").text(String(n), ML, cy + (stepH - 14) / 2, { width: 22, align: "center" });
  fillRect(ML + 22, cy, CW - 22, stepH, "#f8fafc");
  doc.rect(ML + 22, cy, CW - 22, stepH).lineWidth(0.5).stroke("#e2e8f0");
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(text, ML + 30, cy + 7, { width: CW - 38 });
  if (detail) {
    doc.fillColor(LIGHT).fontSize(8).font("Helvetica").text(detail, ML + 30, cy + 20, { width: CW - 38 });
  }
  cy += stepH + 5;
}

// Expected result box
function expected(text, pass = true) {
  need(28);
  const bg   = pass ? GREEN_BG  : RED_BG;
  const border = pass ? GREEN    : ROSE;
  const label  = pass ? "✓  EXPECTED RESULT" : "✗  SHOULD BE BLOCKED";
  fillRect(ML, cy, CW, 1, border);
  fillRect(ML, cy + 1, CW, 24, bg);
  doc.fillColor(border).fontSize(7.5).font("Helvetica-Bold").text(label, ML + 8, cy + 5);
  doc.fillColor(pass ? "#166534" : "#9f1239").fontSize(8).font("Helvetica").text(text, ML + 8, cy + 15, { width: CW - 16 });
  cy = doc.y + 8;
}

// Note / tip box
function note(text) {
  need(34);
  fillRect(ML, cy, CW, 1, AMBER);
  fillRect(ML, cy + 1, CW, 26, YELLOW_BG);
  doc.fillColor(AMBER).fontSize(7.5).font("Helvetica-Bold").text("NOTE", ML + 8, cy + 5);
  doc.fillColor("#92400e").fontSize(8).font("Helvetica").text(text, ML + 8, cy + 15, { width: CW - 16 });
  cy = doc.y + 8;
}

// Test case header
function testCase(id, title, roleColor = TEAL) {
  need(30);
  cy += 4;
  fillRect(ML, cy, 38, 22, roleColor);
  doc.fillColor(WHITE).fontSize(7.5).font("Helvetica-Bold").text(id, ML + 3, cy + 7, { width: 32, align: "center" });
  fillRect(ML + 38, cy, CW - 38, 22, "#f0fdfa");
  doc.rect(ML + 38, cy, CW - 38, 22).lineWidth(0.5).stroke(roleColor);
  doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold").text(title, ML + 46, cy + 6, { width: CW - 52 });
  cy += 28;
}

// Two-column layout helper
function twoCol(leftFn, rightFn) {
  const savedCy = cy;
  const colW = (CW - 10) / 2;
  // We'll just do sequential — PDFKit doesn't do true columns easily
  leftFn();
  rightFn();
}

// ════════════════════════════════════════════════════════════════════════════
// PAGE 1 — COVER
// ════════════════════════════════════════════════════════════════════════════
doc.addPage({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 } });
pageCount++;

fillRect(0, 0, PW, 260, DARK);
doc.rect(0, 0, 5, 260).fill(TEAL);

doc.fillColor(TEAL).fontSize(38).font("Helvetica-Bold").text("ResidePro", ML, 50);
doc.fillColor(WHITE).fontSize(17).font("Helvetica").text("Client Test Guide", ML, 98);
doc.fillColor("#94a3b8").fontSize(9).font("Helvetica")
  .text("A step-by-step guide for testing every role and feature on the platform.\nNo technical knowledge required.", ML, 126, { width: CW, lineGap: 4 });

// Quick stats
const qstats = [["6","Roles to Test"],["3","Live Offerings"],["8+","Test Scenarios"],["0","Setup Required"]];
const qsw = (CW - qstats.length * 6) / qstats.length;
qstats.forEach(([v, l], i) => {
  const x = ML + i * (qsw + 6);
  fillRect(x, 178, qsw, 42, "#1e293b");
  doc.fillColor(TEAL).fontSize(14).font("Helvetica-Bold").text(v, x + 3, 182, { width: qsw - 6, align: "center" });
  doc.fillColor("#94a3b8").fontSize(7).font("Helvetica").text(l, x + 3, 200, { width: qsw - 6, align: "center" });
});

fillRect(0, 260, PW, PH - 260, WHITE);
cy = 276;

// App URL box
fillRect(ML, cy, CW, 38, "#f0fdfa");
doc.rect(ML, cy, CW, 38).lineWidth(1).stroke(TEAL);
doc.fillColor(TEAL).fontSize(8).font("Helvetica-Bold").text("APPLICATION URL", ML + 12, cy + 8);
doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold").text(APP_URL, ML + 12, cy + 20, { width: CW - 24 });
cy += 48;

doc.fillColor(DARK).fontSize(11).font("Helvetica-Bold").text("How to Log In", ML, cy); cy += 16;
doc.fillColor(MID).fontSize(8.5).font("Helvetica")
  .text(
    "ResidePro uses one-click demo login — no passwords, no registration needed. " +
    "On the platform landing page, you will see six coloured buttons, one for each role. " +
    "Click any button to instantly log in as that role and explore the platform from their perspective. " +
    "You can switch roles at any time by clicking \"Log out\" and selecting a different role on the landing page.",
    ML, cy, { width: CW, lineGap: 2 }
  );
cy = doc.y + 14;

// Login cards — 3 per row
const cards = [
  ["Sandra Okafor",  "Super Admin",        "demo.superadmin@residepro.demo",  DARK],
  ["Kofi Mensah",    "University Admin",   "demo.uniadmin@residepro.demo",    INDIGO],
  ["Amara Diallo",   "Property Manager",  "demo.pm@residepro.demo",          AMBER],
  ["Chidi Eze",      "Finance Officer",   "demo.finance@residepro.demo",     GREEN],
  ["Ngozi Adeyemi",  "Investor",          "demo.investor@residepro.demo",    TEAL],
  ["Kwame Asante",   "Auditor",           "demo.auditor@residepro.demo",     ROSE],
];
const cardW = (CW - 10) / 3;
for (let i = 0; i < cards.length; i += 3) {
  need(72);
  for (let c = 0; c < 3; c++) {
    if (!cards[i + c]) continue;
    const [name, role, email, color] = cards[i + c];
    loginCard(name, role, email, color, ML + c * (cardW + 5), cy, cardW);
  }
  cy += 72;
}

cy += 6;
doc.fillColor(DARK).fontSize(10).font("Helvetica-Bold").text("What's Already in the System", ML, cy); cy += 14;
const seeded = [
  ["Baobab Towers", "600-bed residence · 540 beds available for investment · ₦19,500/bed · Status: OPEN"],
  ["Cedar Hall",    "180-bed residence · 100 beds available for investment · ₦14,500/bed · Status: OPEN"],
  ["Nile House",    "180-bed residence · Already closed — useful for viewing historical data"],
];
seeded.forEach(([name, desc]) => {
  need(20);
  fillRect(ML, cy, 4, 16, TEAL);
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(name, ML + 10, cy + 3, { continued: true });
  doc.fillColor(MID).fontSize(8).font("Helvetica").text("  —  " + desc, { continued: false });
  cy = doc.y + 5;
});
cy += 4;

doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica")
  .text("April 2026  ·  Confidential  ·  Page 1", ML, cy, { width: CW, align: "center" });
finishPage();

// ════════════════════════════════════════════════════════════════════════════
// PAGE 2 — SUPER ADMIN TEST SCENARIOS
// ════════════════════════════════════════════════════════════════════════════
newPage("Super Admin — Test Scenarios", DARK);

// Login reminder
fillRect(ML, cy, CW, 26, "#1e293b");
doc.fillColor(TEAL).fontSize(8).font("Helvetica-Bold").text("LOG IN AS: ", ML + 10, cy + 9, { continued: true });
doc.fillColor(WHITE).fontSize(8).font("Helvetica").text("Sandra Okafor (Super Admin)  ·  Click the dark \"Super Admin\" button on the landing page", { continued: false });
cy += 34;

testCase("SA-01", "View the admin dashboard and user list", DARK);
step(1, "After logging in, click \"Admin\" or \"Dashboard\" in the navigation");
step(2, "Navigate to the Users section");
step(3, "Confirm you can see all 6 demo users with their roles listed");
expected("All six demo accounts (Sandra, Kofi, Amara, Chidi, Ngozi, Kwame) visible with correct roles");
gap();

testCase("SA-02", "Change a user's role", DARK);
step(1, "Navigate to Users in the admin panel");
step(2, "Find \"Kwame Asante\" (currently Auditor)");
step(3, "Change their role to Finance Officer");
step(4, "Save the change, then change it back to Auditor");
expected("Role updates instantly. The user's new role is reflected in the table immediately.");
gap();

testCase("SA-03", "Create a new investment offering", DARK);
step(1, "Navigate to Offerings in the admin panel");
step(2, "Click \"New Offering\" or \"Create Offering\"");
step(3, "Fill in: Name = \"Test Hall 2025\", Type = Equity, Beds = 50, Price = ₦20,000");
step(4, "Set a close date one year from today and save");
expected("New offering appears in the offerings list and is visible in the investor marketplace");
gap();

testCase("SA-04", "Configure payment plan surcharges", DARK);
step(1, "Navigate to Settings → Payment Plans");
step(2, "Note the current surcharge rates (4-installment: 10%, 12-installment: 15%)");
step(3, "Change the 4-installment surcharge to 8%, then save");
step(4, "Navigate to the marketplace as an investor and open the simulator to verify the new rate is applied");
step(5, "Change it back to 10% when done");
expected("Simulator reflects the updated surcharge rate immediately after saving");
gap();

testCase("SA-05", "Review and approve a KYC application", DARK);
step(1, "Navigate to KYC / Registrations in the admin panel");
step(2, "If no applications are pending, first log in as Investor (Ngozi) and submit a KYC application, then return here");
step(3, "Find the pending KYC application and click to review it");
step(4, "Click \"Approve\"");
expected("KYC status changes to Approved. The investor (Ngozi) will be able to submit EOI applications.");
gap();

testCase("SA-06", "Send a platform-wide notice", DARK);
step(1, "Navigate to Notices in the admin panel");
step(2, "Click \"Create Notice\"");
step(3, "Set Title = \"Welcome to ResidePro\", write a short message, set Target = All Users");
step(4, "Publish the notice");
step(5, "Log in as any other role and verify the notice appears in their inbox");
expected("Notice is visible to all users across all roles in their notification area");

finishPage();

// ════════════════════════════════════════════════════════════════════════════
// PAGE 3 — UNIVERSITY ADMIN & PROPERTY MANAGER
// ════════════════════════════════════════════════════════════════════════════
newPage("University Admin & Property Manager — Test Scenarios", INDIGO);

// Uni Admin
fillRect(ML, cy, CW, 26, INDIGO);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text("UNIVERSITY ADMIN  ·  Log in as: Kofi Mensah  ·  Click the indigo button on the landing page", ML + 10, cy + 9, { width: CW - 20 });
cy += 34;

testCase("UA-01", "View university offerings", INDIGO);
step(1, "Log in as Kofi Mensah (University Admin)");
step(2, "Navigate to Offerings in the dashboard");
step(3, "Confirm you can see Baobab Towers and Cedar Hall offerings");
expected("Offerings scoped to the university are visible. No access to other universities' data.");
gap();

testCase("UA-02", "Review and approve an EOI application", INDIGO);
step(1, "Navigate to Applications / EOI in the admin dashboard");
step(2, "If no applications exist, first submit one as Investor Ngozi (see Investor tests)");
step(3, "Find a pending application and click to review it");
step(4, "Verify you can see: investor name, KYC status, beds requested, payment plan, and total investment");
step(5, "Click \"Approve\"");
expected("Application status changes to Approved. Investor's Pay Now button becomes active.");
gap();

testCase("UA-03", "Reject an EOI application with a reason", INDIGO);
step(1, "Find another pending EOI application (or submit a new one as Investor)");
step(2, "Click to review and then click \"Reject\"");
step(3, "Enter a reason: \"Bed allocation limit reached for this offering\"");
step(4, "Confirm the rejection");
expected("Application status changes to Rejected. Rejection reason is stored and visible on the investor's dashboard.");
gap();

testCase("UA-04", "Attempt to access another university's data", INDIGO);
step(1, "While logged in as University Admin, try manually navigating to another university's offering");
step(2, "Attempt to edit a residence not belonging to your university");
expected("Access is denied. Only data scoped to the assigned university is accessible.", false);
gap(8);

// Property Manager
fillRect(ML, cy, CW, 26, AMBER);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text("PROPERTY MANAGER  ·  Log in as: Amara Diallo  ·  Click the amber button on the landing page", ML + 10, cy + 9, { width: CW - 20 });
cy += 34;

testCase("PM-01", "View and process the EOI application queue", AMBER);
step(1, "Log in as Amara Diallo (Property Manager)");
step(2, "Navigate to Applications in the dashboard");
step(3, "Review the pending applications queue");
step(4, "Open an application — confirm you can see investor name, KYC status, beds, plan, and total amount");
expected("Application details visible. Approve/Reject buttons are present and functional.");
gap();

testCase("PM-02", "Check bed availability and occupancy", AMBER);
step(1, "Navigate to Residences or Properties in the dashboard");
step(2, "View Baobab Towers — note the total bed count (600) and saleable beds (560)");
step(3, "Confirm bed availability figures update as applications are approved and paid");
expected("Bed availability figures are accurate and reflect approved/paid applications.");
gap();

testCase("PM-03", "View investor payment progress", AMBER);
step(1, "Navigate to an approved investor application");
step(2, "Check the installment progress field — should show how many installments have been paid");
step(3, "Confirm last payment date is shown for investors who have made payments");
expected("Installment progress (e.g., 2 of 4) and last paid date are visible on the application record.");

finishPage();

// ════════════════════════════════════════════════════════════════════════════
// PAGE 4 — FINANCE OFFICER
// ════════════════════════════════════════════════════════════════════════════
newPage("Finance Officer — Test Scenarios", GREEN);

fillRect(ML, cy, CW, 26, GREEN);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text("FINANCE OFFICER  ·  Log in as: Chidi Eze  ·  Click the green button on the landing page", ML + 10, cy + 9, { width: CW - 20 });
cy += 34;

testCase("FO-01", "Review and approve a KYC application", GREEN);
step(1, "Log in as Chidi Eze (Finance Officer)");
step(2, "Navigate to KYC / Registrations");
step(3, "Find a pending KYC application (if none, submit one first as Investor Ngozi)");
step(4, "Review the applicant's personal details and documents");
step(5, "Click \"Approve\" to verify the investor");
expected("KYC status changes to Approved. The investor is now able to submit EOI applications and make payments.");
gap();

testCase("FO-02", "Reject a KYC application", GREEN);
step(1, "Find another pending KYC application");
step(2, "Click \"Reject\" and enter a reason: \"ID document unclear — please resubmit\"");
step(3, "Confirm rejection");
expected("KYC status changes to Rejected. The investor receives an in-app notice with the rejection reason.");
gap();

testCase("FO-03", "Adjust payment plan surcharge rates", GREEN);
step(1, "Navigate to Settings → Payment Plans");
step(2, "Review the current surcharge rates");
step(3, "Update the 12-installment surcharge from 15% to 12%");
step(4, "Save changes");
step(5, "Log in as Investor and open the simulator — verify the new rate is reflected");
expected("Simulator shows updated surcharge immediately. Existing approved applications are not affected.");
gap();

testCase("FO-04", "View the payments report", GREEN);
step(1, "Navigate to Reports → Payments");
step(2, "Verify the report shows all payment transactions across all investors");
step(3, "Check that each row shows: investor name, offering, amount, installment number, plan, status, and date");
step(4, "Click \"Export CSV\" to download the report");
expected("Report displays all transactions. CSV file downloads successfully with all columns populated.");
gap();

testCase("FO-05", "Check the KYC status report", GREEN);
step(1, "Navigate to Reports → KYC");
step(2, "Verify counts are shown for: Pending, Approved, and Rejected KYC applications");
step(3, "Drill into individual records to see full KYC details");
expected("KYC report shows correct counts. Individual records are accessible and show complete submission details.");
gap();

testCase("FO-06", "View the ownership registry", GREEN);
step(1, "Navigate to Reports → Ownership Records");
step(2, "Review the list of investors who have completed payments and hold ownership");
step(3, "Confirm each record shows: investor name, residence, bed-spaces owned, amount, and acquisition date");
expected("Ownership registry is populated for any investor who has fully paid their investment.");
gap();

testCase("FO-07", "Attempt to approve an EOI application", GREEN);
step(1, "Navigate to Applications / EOI as Finance Officer");
step(2, "Try to approve a pending EOI application");
expected("Finance Officer cannot approve EOI applications — this is the Property Manager's / University Admin's responsibility.", false);

finishPage();

// ════════════════════════════════════════════════════════════════════════════
// PAGE 5 — INVESTOR TEST SCENARIOS
// ════════════════════════════════════════════════════════════════════════════
newPage("Investor — Test Scenarios", TEAL);

fillRect(ML, cy, CW, 26, TEAL);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text("INVESTOR  ·  Log in as: Ngozi Adeyemi  ·  Click the teal button on the landing page", ML + 10, cy + 9, { width: CW - 20 });
cy += 34;

note("The investor journey is gated — KYC must be approved before submitting an EOI. Complete FO-01 first (Finance Officer approves KYC) or have Super Admin (SA-05) approve the KYC before testing TC-03 onwards.");

gap(4);

testCase("INV-01", "Register and submit a KYC application", TEAL);
step(1, "Log in as Ngozi Adeyemi (Investor)");
step(2, "If prompted, navigate to the KYC / Registration section");
step(3, "Fill in all fields: full name, date of birth (e.g., 15/03/1990), nationality (Nigerian), BVN (12345678901), NIN (98765432101), address (14 Adeola Odeku St, Lagos)");
step(4, "Upload any image file as the identity document (a photo or PDF works for testing)");
step(5, "Submit the KYC application");
expected("KYC application submitted successfully. Status shows as Pending. A notice confirms submission.");
gap();

testCase("INV-02", "Attempt to submit EOI before KYC is approved", TEAL);
step(1, "While KYC is still Pending, navigate to the Marketplace");
step(2, "Try to submit an expression of interest on any offering");
expected("System blocks submission with a clear message that KYC approval is required first.", false);
gap();

testCase("INV-03", "Browse the offering marketplace", TEAL);
step(1, "Navigate to the Marketplace tab");
step(2, "Confirm you can see at least two open offerings: Baobab Towers and Cedar Hall");
step(3, "Click on Baobab Towers to view the full detail: ₦19,500 per bed, 540 beds available");
step(4, "Click on Cedar Hall: ₦14,500 per bed, 100 beds available");
expected("Both offerings are visible with correct details. Offering type, yield rate, and close date are shown.");
gap();

testCase("INV-04", "Run the financial simulator", TEAL);
step(1, "Open the Baobab Towers offering detail");
step(2, "Click \"Simulate\" or open the simulator modal");
step(3, "Set beds = 5, payment plan = Lump Sum — confirm total = ₦97,500 with no surcharge");
step(4, "Switch to 4-installment plan — confirm total includes the 10% surcharge (= ₦107,250), each installment ≈ ₦26,812.50");
step(5, "Switch to 12-installment plan — confirm 15% surcharge applied, installments shown correctly");
expected("Simulator updates in real time. Totals, surcharges, and installment amounts are mathematically correct.");
gap();

testCase("INV-05", "Submit an Expression of Interest (EOI)", TEAL);
note("KYC must be approved (by Finance Officer or Super Admin) before this test.");
step(1, "Open the Baobab Towers offering");
step(2, "Click \"Express Interest\" or \"Apply\"");
step(3, "Enter beds = 3, select the 4-installment plan");
step(4, "Review the investment summary: 3 × ₦19,500 = ₦58,500 base, +10% surcharge = ₦64,350 total");
step(5, "Confirm and submit the EOI");
expected("EOI submitted. Application appears in My Applications tab with status: Pending.");
gap();

testCase("INV-06", "Track application status and await approval", TEAL);
step(1, "Navigate to My Applications tab");
step(2, "Confirm your Baobab Towers application shows as Pending");
step(3, "Have a University Admin or Property Manager approve the application (see UA-02 or PM-01)");
step(4, "Return to My Applications — status should now show Approved");
expected("Application status updates to Approved. The Pay Now button becomes visible.");
gap();

testCase("INV-07", "Initiate a payment via Paystack", TEAL);
step(1, "On an Approved application, click \"Pay Now\" or \"Pay Installment 1\"");
step(2, "You will be redirected to Paystack's checkout page");
step(3, "Use Paystack's test card: 4084 0840 8408 4081 · Expiry: any future date · CVV: 408");
step(4, "Complete the payment");
step(5, "Return to the platform and check My Applications — installments paid should update (e.g., 1 of 4)");
expected("Payment processes successfully. Installments paid counter updates. My Payments tab shows the transaction as Success.");
gap();

testCase("INV-08", "View payment history in My Payments tab", TEAL);
step(1, "Navigate to the My Payments tab");
step(2, "Confirm the completed payment appears with: offering name, amount, installment number (1 of 4), status (Success), and date");
step(3, "If a payment failed previously, confirm failed entries also appear");
expected("Payment history shows all attempts with correct status labels and installment numbering.");

finishPage();

// ════════════════════════════════════════════════════════════════════════════
// PAGE 6 — AUDITOR + CROSS-ROLE + TIPS
// ════════════════════════════════════════════════════════════════════════════
newPage("Auditor, Cross-Role Checks & Testing Tips", ROSE);

fillRect(ML, cy, CW, 26, ROSE);
doc.fillColor(WHITE).fontSize(8.5).font("Helvetica-Bold").text("AUDITOR  ·  Log in as: Kwame Asante  ·  Click the rose/red button on the landing page", ML + 10, cy + 9, { width: CW - 20 });
cy += 34;

testCase("AUD-01", "View financial reports (read-only)", ROSE);
step(1, "Log in as Kwame Asante (Auditor)");
step(2, "Navigate to Reports");
step(3, "Open the Payments Report — verify you can see all transactions across all investors");
step(4, "Open the KYC Report — verify all application statuses are visible");
step(5, "Open the Ownership Registry — verify all ownership records are listed");
step(6, "Download a CSV export from any report");
expected("All reports load successfully. CSV exports download. No write operations are available.");
gap();

testCase("AUD-02", "Confirm Auditor cannot modify any data", ROSE);
step(1, "As Auditor, attempt to navigate to KYC review and approve or reject an application");
step(2, "Attempt to approve or reject an EOI application");
step(3, "Attempt to access Settings or payment plan configuration");
expected("All write/modify operations are blocked. Auditor sees read-only views throughout.", false);
gap();

testCase("AUD-03", "Verify audit trail completeness", ROSE);
step(1, "Navigate to Reports and open the KYC Audit Trail");
step(2, "Verify KYC approvals and rejections show reviewer name and timestamp");
step(3, "Open EOI Applications report and confirm status history is recorded");
expected("All status changes include timestamps and reviewer identifiers for full traceability.");
gap(8);

// Cross-role checks
sectionBar("CROSS-ROLE & SECURITY CHECKS", DARK);
gap(4);

testCase("SEC-01", "Role isolation — investors cannot see other investors", DARK);
step(1, "Log in as Investor (Ngozi)");
step(2, "Try to access /api/reports/payments or any admin report URL directly");
expected("Request is blocked with HTTP 403 Forbidden. Investors cannot access admin reports.", false);
gap();

testCase("SEC-02", "Unauthenticated access blocked", DARK);
step(1, "Log out of the platform completely");
step(2, "Try to access a protected page (e.g., the investor dashboard) directly via URL");
expected("Redirected to login page. No protected content is accessible without authentication.", false);
gap();

testCase("SEC-03", "KYC gate is enforced on payment routes", DARK);
step(1, "Log in as Investor with KYC still in Pending or Rejected status");
step(2, "Attempt to initiate a payment on an approved EOI");
expected("Payment initiation is blocked. Clear message shown that KYC approval is required.", false);
gap(6);

sectionBar("PAYSTACK TEST CARD DETAILS", TEAL);
gap(4);
fillRect(ML, cy, CW, 90, BLUE_BG);
doc.rect(ML, cy, CW, 90).lineWidth(0.5).stroke("#93c5fd");
doc.fillColor(DARK).fontSize(9).font("Helvetica-Bold").text("Use these card details on the Paystack checkout page during payment testing:", ML + 10, cy + 8, { width: CW - 20 });

const cardFields = [
  ["Card Number",   "4084 0840 8408 4081"],
  ["Expiry Date",   "Any future month/year  (e.g., 12/26)"],
  ["CVV",           "408"],
  ["Card PIN",      "0000  (if prompted)"],
  ["OTP",           "123456  (if prompted)"],
];
let cardY = cy + 22;
cardFields.forEach(([label, val]) => {
  doc.fillColor(LIGHT).fontSize(7.5).font("Helvetica-Bold").text(label + ":", ML + 10, cardY, { width: 80 });
  doc.fillColor(DARK).fontSize(8.5).font("Helvetica-Bold").text(val, ML + 95, cardY, { width: CW - 105 });
  cardY += 13;
});
cy += 100;

note("Paystack test mode only — no real money is charged. All transactions are simulated.");
gap(6);

sectionBar("TESTING TIPS", DARK);
gap(4);
const tips = [
  "Start with the recommended order: Super Admin → Finance Officer (approve KYC) → Investor → Property Manager → Auditor.",
  "You can have multiple browser tabs open with different roles logged in simultaneously to test cross-role interactions.",
  "The simulator works without logging in — explore Baobab Towers (₦19,500/bed) to see installment breakdowns.",
  "If a test scenario requires data that doesn't exist yet (e.g., a KYC application), complete the prerequisite step first.",
  "After approving a KYC as Finance Officer, switch to the Investor tab and refresh — the gate should lift immediately.",
  "Paystack webhook events are processed automatically in the background — wait 5–10 seconds after payment before checking installment progress.",
  "To reset and start fresh, log out and log back in as any role — demo accounts persist their data between sessions.",
  "The Auditor role is best tested last, after other roles have generated data (KYC submissions, EOI applications, payments).",
];
tips.forEach((tip, i) => {
  need(22);
  fillRect(ML, cy, 20, 16, i % 2 === 0 ? TEAL : DARK);
  doc.fillColor(WHITE).fontSize(8).font("Helvetica-Bold").text(String(i + 1), ML, cy + 4, { width: 20, align: "center" });
  doc.fillColor(MID).fontSize(8).font("Helvetica").text(tip, ML + 26, cy + 4, { width: CW - 26 });
  cy = doc.y + 6;
});
gap(6);

// Summary table
need(170);
sectionBar("TEST SCENARIO SUMMARY", DARK);
gap(4);
const scenarios = [
  ["SA-01 – SA-06",  "Super Admin",      "User mgmt, offerings, plans, KYC, notices",         DARK],
  ["UA-01 – UA-04",  "University Admin", "Offerings, EOI review, approve/reject, data scope",  INDIGO],
  ["PM-01 – PM-03",  "Property Manager", "Application queue, bed availability, payment check", AMBER],
  ["FO-01 – FO-07",  "Finance Officer",  "KYC approval, surcharge config, reports, CSV",       GREEN],
  ["INV-01 – INV-08","Investor",         "KYC, marketplace, simulator, EOI, Paystack payment", TEAL],
  ["AUD-01 – AUD-03","Auditor",          "Read-only reports, access blocking, audit trail",    ROSE],
  ["SEC-01 – SEC-03","Security Checks",  "Role isolation, auth gate, KYC gate",                MID],
];
scenarios.forEach(([id, role, desc, color], i) => {
  need(18);
  fillRect(ML, cy, CW, 17, i % 2 === 0 ? "#f8fafc" : WHITE);
  fillRect(ML, cy, 3, 17, color);
  doc.fillColor(DARK).fontSize(7.5).font("Helvetica-Bold").text(id, ML + 8, cy + 4, { width: 78 });
  doc.fillColor(color).fontSize(7.5).font("Helvetica-Bold").text(role, ML + 90, cy + 4, { width: 90 });
  doc.fillColor(MID).fontSize(7.5).font("Helvetica").text(desc, ML + 185, cy + 4, { width: CW - 190 });
  cy += 17;
});

finishPage();

doc.end();
stream.on("finish", () => console.log(`PDF generated: ${outputPath} (${pageCount} pages)`));
stream.on("error", err => { console.error(err); process.exit(1); });
