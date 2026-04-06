import { createClerkClient } from "@clerk/backend";
import { db } from "@workspace/db";
import { usersTable, investorsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const DEMO_PASSWORD = "ResidePro2025!";

const DEMO_USERS = [
  {
    email: "demo.superadmin@residepro.app",
    firstName: "Super",
    lastName: "Admin",
    role: "super_admin",
    fullName: "Super Admin",
  },
  {
    email: "demo.uniadmin@residepro.app",
    firstName: "University",
    lastName: "Admin",
    role: "university_admin",
    fullName: "University Admin",
  },
  {
    email: "demo.manager@residepro.app",
    firstName: "Property",
    lastName: "Manager",
    role: "property_manager",
    fullName: "Property Manager",
  },
  {
    email: "demo.finance@residepro.app",
    firstName: "Finance",
    lastName: "Officer",
    role: "finance_officer",
    fullName: "Finance Officer",
  },
  {
    email: "demo.investor@residepro.app",
    firstName: "Kwame",
    lastName: "Mensah",
    role: "investor",
    fullName: "Kwame Mensah",
  },
  {
    email: "demo.auditor@residepro.app",
    firstName: "Audit",
    lastName: "Officer",
    role: "auditor",
    fullName: "Audit Officer",
  },
] as const;

async function seedDemoUsers() {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    console.error("❌  CLERK_SECRET_KEY environment variable is not set.");
    process.exit(1);
  }

  const clerk = createClerkClient({ secretKey });

  console.log("\n🌱  Seeding demo user accounts...\n");

  // Look up the investor record to link with the investor demo account
  const [kwameMensah] = await db
    .select()
    .from(investorsTable)
    .where(eq(investorsTable.fullName, "Kwame Mensah"))
    .limit(1);

  if (!kwameMensah) {
    console.warn(
      "⚠️   WARNING: Investor record for 'Kwame Mensah' not found in the database.\n" +
      "    The investor demo account will be created in Clerk but will NOT be linked to\n" +
      "    an investor portfolio. Run `pnpm seed` first to populate the investors table,\n" +
      "    then re-run this script."
    );
  }

  const results: { role: string; email: string; status: string; clerkUserId: string }[] = [];

  for (const demo of DEMO_USERS) {
    // Check if user already exists in Clerk by email
    const existing = await clerk.users.getUserList({ emailAddress: [demo.email] });

    let clerkUserId: string;

    if (existing.totalCount > 0) {
      const user = existing.data[0];
      clerkUserId = user.id;

      // Always refresh public_metadata to guarantee role is correct
      await clerk.users.updateUserMetadata(clerkUserId, {
        publicMetadata: { role: demo.role },
      });

      results.push({ role: demo.role, email: demo.email, status: "skipped", clerkUserId });
    } else {
      // Create the user in Clerk
      const created = await clerk.users.createUser({
        emailAddress: [demo.email],
        password: DEMO_PASSWORD,
        firstName: demo.firstName,
        lastName: demo.lastName,
        skipPasswordChecks: false,
        publicMetadata: { role: demo.role },
      });
      clerkUserId = created.id;
      results.push({ role: demo.role, email: demo.email, status: "created", clerkUserId });
    }

    // Upsert into the users DB table
    const existingDbUser = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, demo.email))
      .limit(1);

    if (existingDbUser.length > 0) {
      await db
        .update(usersTable)
        .set({ clerkUserId, role: demo.role, fullName: demo.fullName, isActive: true })
        .where(eq(usersTable.email, demo.email));
    } else {
      await db.insert(usersTable).values({
        clerkUserId,
        email: demo.email,
        fullName: demo.fullName,
        role: demo.role,
        isActive: true,
      });
    }

    // Link the investor demo account to the Kwame Mensah investor record via clerkUserId.
    // This is required for resolveInvestorByClerkId() in investor-portal routes to work.
    if (demo.role === "investor" && kwameMensah) {
      await db
        .update(investorsTable)
        .set({ clerkUserId, email: demo.email })
        .where(eq(investorsTable.id, kwameMensah.id));
    }
  }

  // Print credential summary
  const pad = (s: string, n: number) => s.padEnd(n);
  const line = "─".repeat(82);
  const created = results.filter((r) => r.status === "created").length;
  const skipped = results.filter((r) => r.status === "skipped").length;

  console.log(`\n✅  ${results.length}/6 accounts processed (${created} created, ${skipped} already existed)\n`);
  console.log(line);
  console.log(
    `${pad("Role", 22)} ${pad("Email", 34)} ${pad("Password", 16)} Status`
  );
  console.log(line);
  for (const r of results) {
    console.log(
      `${pad(r.role, 22)} ${pad(r.email, 34)} ${pad(DEMO_PASSWORD, 16)} ${r.status}`
    );
  }
  console.log(line);
  console.log(`\nAll accounts use the password: ${DEMO_PASSWORD}`);
  if (!kwameMensah) {
    console.log(`\n⚠️   Investor linkage SKIPPED — run \`pnpm seed\` first then re-run this script.`);
  } else {
    console.log(`✅  Investor demo account linked to Kwame Mensah (investors table).`);
  }
  console.log();

  process.exit(0);
}

seedDemoUsers().catch((e) => {
  console.error("❌  Seed failed:", e);
  process.exit(1);
});
