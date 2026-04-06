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

  // Look up first seeded investor to link with the investor demo account
  const [kwameMensah] = await db
    .select()
    .from(investorsTable)
    .where(eq(investorsTable.fullName, "Kwame Mensah"))
    .limit(1);

  const results: { role: string; email: string; status: string; clerkUserId: string }[] = [];

  for (const demo of DEMO_USERS) {
    // Check if user already exists in Clerk by email
    const existing = await clerk.users.getUserList({ emailAddress: [demo.email] });

    let clerkUserId: string;

    if (existing.totalCount > 0) {
      const user = existing.data[0];
      clerkUserId = user.id;

      // Update public_metadata to ensure role is correct
      await clerk.users.updateUserMetadata(clerkUserId, {
        publicMetadata: { role: demo.role },
      });

      results.push({ role: demo.role, email: demo.email, status: "updated", clerkUserId });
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

    // If this is the investor account, link the investor record via clerkUserId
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
  console.log(`\n✅  Demo accounts ready!\n`);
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
  console.log(`\nAll accounts use the password: ${DEMO_PASSWORD}\n`);

  process.exit(0);
}

seedDemoUsers().catch((e) => {
  console.error("❌  Seed failed:", e);
  process.exit(1);
});
