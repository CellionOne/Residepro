import { db } from "@workspace/db";
import {
  residencesTable,
  floorsTable,
  roomsTable,
  bedSpacesTable,
  investorsTable,
  offeringsTable,
  ownershipRecordsTable,
  occupancySnapshotsTable,
  financialPeriodsTable,
  revenueRecordsTable,
  expenseRecordsTable,
  investorStatementsTable,
  noticesTable,
  auditLogsTable,
  type Residence,
  type FinancialPeriod,
} from "@workspace/db/schema";
import { sql } from "drizzle-orm";

type PeriodEntry = { residence: Residence; p2023: FinancialPeriod; p2024: FinancialPeriod };

async function seed() {
  console.log("Seeding database...");

  // Clear existing data in reverse FK order
  await db.delete(investorStatementsTable);
  await db.delete(expenseRecordsTable);
  await db.delete(revenueRecordsTable);
  await db.delete(occupancySnapshotsTable);
  await db.delete(ownershipRecordsTable);
  await db.delete(offeringsTable);
  await db.delete(investorsTable);
  await db.delete(bedSpacesTable);
  await db.delete(roomsTable);
  await db.delete(floorsTable);
  await db.delete(financialPeriodsTable);
  await db.delete(residencesTable);
  await db.delete(noticesTable);
  await db.delete(auditLogsTable);

  // ─── RESIDENCES ──────────────────────────────────────────────────────────────
  const [nileHouse, cedarHall] = await db
    .insert(residencesTable)
    .values([
      {
        name: "Nile House",
        code: "NIL",
        campus: "Main Campus",
        address: "12 University Drive, Accra",
        buildingName: "Nile House",
        description: "Premier on-campus accommodation block, 3 floors",
        numberOfFloors: 3,
        totalRooms: 30,
        bedsPerRoom: 6,
        totalBedSpaces: 180,
        saleableBedSpaces: 162,
        reservedBedSpaces: 18,
        genderDesignation: "mixed",
        residenceType: "on-campus",
        status: "active",
        enableRoomEquivalentView: true,
        managementCompany: "UniProp Ltd",
        openingDate: "2020-01-15",
        amenities: "WiFi, Laundry, Cafeteria, Study Rooms",
      },
      {
        name: "Cedar Hall",
        code: "CDR",
        campus: "North Campus",
        address: "48 Cedar Avenue, Kumasi",
        buildingName: "Cedar Hall",
        description: "Modern off-campus hostel facility, 3 floors",
        numberOfFloors: 3,
        totalRooms: 30,
        bedsPerRoom: 6,
        totalBedSpaces: 180,
        saleableBedSpaces: 150,
        reservedBedSpaces: 30,
        genderDesignation: "female",
        residenceType: "off-campus",
        status: "active",
        enableRoomEquivalentView: true,
        managementCompany: "Cedar Properties Ghana",
        openingDate: "2021-08-20",
        amenities: "WiFi, Generator, 24h Security, Common Room",
      },
    ])
    .returning();

  // ─── FLOORS, ROOMS & BED SPACES ──────────────────────────────────────────────
  const RESIDENCES = [nileHouse, cedarHall];
  const allPeriods: PeriodEntry[] = [];

  for (const residence of RESIDENCES) {
    for (let f = 1; f <= 3; f++) {
      const [floor] = await db
        .insert(floorsTable)
        .values({ residenceId: residence.id, floorNumber: f, name: `Floor ${f}` })
        .returning();

      for (let r = 1; r <= 10; r++) {
        const roomNum = `${f}${String(r).padStart(2, "0")}`;
        const [room] = await db
          .insert(roomsTable)
          .values({
            residenceId: residence.id,
            floorId: floor.id,
            roomNumber: roomNum,
            bedCount: 6,
            status: "available",
            occupancyCount: 0,
          })
          .returning();

        for (let b = 1; b <= 6; b++) {
          const bedLabel = String.fromCharCode(64 + b);
          await db.insert(bedSpacesTable).values({
            residenceId: residence.id,
            roomId: room.id,
            internalCode: `${residence.code}-${roomNum}-${bedLabel}`,
            displayLabel: `Room ${roomNum} Bed ${bedLabel}`,
            status: b <= 4 ? "occupied" : "vacant",
            isSaleable: true,
            isReserved: false,
            isUnderMaintenance: false,
          });
        }
      }
    }

    // ─── FINANCIAL PERIODS ──────────────────────────────────────────────────────
    const [p2023, p2024] = await db
      .insert(financialPeriodsTable)
      .values([
        {
          residenceId: residence.id,
          periodLabel: "2023/2024 Academic Year",
          startDate: "2023-09-01",
          endDate: "2024-08-31",
          status: "closed",
        },
        {
          residenceId: residence.id,
          periodLabel: "2024/2025 Academic Year",
          startDate: "2024-09-01",
          endDate: "2025-08-31",
          status: "active",
        },
      ])
      .returning();
    allPeriods.push({ residence, p2023, p2024 });

    // ─── REVENUE ────────────────────────────────────────────────────────────────
    const revenueData2023 = [
      { category: "rental", amount: "420000.00", recordDate: "2023-10-01" },
      { category: "rental", amount: "420000.00", recordDate: "2024-01-15" },
      { category: "laundry", amount: "12000.00", recordDate: "2024-03-01" },
      { category: "parking", amount: "8500.00", recordDate: "2024-04-15" },
    ];
    const revenueData2024 = [
      { category: "rental", amount: "480000.00", recordDate: "2024-10-01" },
      { category: "rental", amount: "480000.00", recordDate: "2025-01-20" },
      { category: "laundry", amount: "15000.00", recordDate: "2025-02-01" },
      { category: "catering", amount: "22000.00", recordDate: "2025-03-10" },
    ];
    for (const rv of revenueData2023) {
      await db.insert(revenueRecordsTable).values({
        residenceId: residence.id,
        periodId: p2023.id,
        sourceType: "manual",
        status: "confirmed",
        ...rv,
      });
    }
    for (const rv of revenueData2024) {
      await db.insert(revenueRecordsTable).values({
        residenceId: residence.id,
        periodId: p2024.id,
        sourceType: "manual",
        status: "confirmed",
        ...rv,
      });
    }

    // ─── EXPENSES ───────────────────────────────────────────────────────────────
    const expenseData = [
      { category: "maintenance", amount: "35000.00", recordDate: "2024-11-05", approvalStatus: "approved", approvedBy: "System Admin" },
      { category: "utilities", amount: "18000.00", recordDate: "2024-11-20", approvalStatus: "approved", approvedBy: "System Admin" },
      { category: "security", amount: "12000.00", recordDate: "2024-12-01", approvalStatus: "approved", approvedBy: "System Admin" },
      { category: "cleaning", amount: "8500.00", recordDate: "2025-01-15", approvalStatus: "pending" },
      { category: "repairs", amount: "22000.00", recordDate: "2025-02-10", approvalStatus: "pending" },
    ];
    for (const ex of expenseData) {
      await db.insert(expenseRecordsTable).values({
        residenceId: residence.id,
        periodId: p2024.id,
        ...ex,
      });
    }

    // ─── OCCUPANCY SNAPSHOTS ────────────────────────────────────────────────────
    await db.insert(occupancySnapshotsTable).values([
      {
        residenceId: residence.id,
        reportingPeriod: "2024-Q1",
        occupiedFlag: true,
        occupiedCount: 144,
        vacantCount: 36,
        sourceType: "manual",
      },
      {
        residenceId: residence.id,
        reportingPeriod: "2024-Q2",
        occupiedFlag: true,
        occupiedCount: 162,
        vacantCount: 18,
        sourceType: "manual",
      },
      {
        residenceId: residence.id,
        reportingPeriod: "2024-Q3",
        occupiedFlag: true,
        occupiedCount: 150,
        vacantCount: 30,
        sourceType: "manual",
      },
    ]);
  }

  // ─── INVESTORS ───────────────────────────────────────────────────────────────
  const investors = await db
    .insert(investorsTable)
    .values([
      {
        fullName: "Kwame Mensah",
        email: "kwame.mensah@ghanaprops.com",
        phone: "+233 24 100 0001",
        address: "14 Independence Ave, Accra",
        investorType: "individual",
      },
      {
        fullName: "Abena Osei",
        email: "a.osei@asantecapital.gh",
        phone: "+233 20 200 0002",
        investorType: "individual",
        address: "8 Ashanti Ring Road, Kumasi",
      },
      {
        fullName: "UniVentures Ltd",
        email: "investments@univentures.com.gh",
        phone: "+233 30 300 0003",
        investorType: "organisation",
        organisationName: "UniVentures Ltd",
        address: "25 Commerce House, Accra",
      },
      {
        fullName: "Frederick Asare",
        email: "fred.asare@privatemail.gh",
        phone: "+233 24 400 0004",
        investorType: "individual",
        address: "7 Palm Street, Tamale",
      },
      {
        fullName: "Ama Boateng Properties",
        email: "ama@boatengprop.gh",
        phone: "+233 20 500 0005",
        investorType: "organisation",
        organisationName: "Ama Boateng Properties",
        address: "32 Labadi Road, Accra",
      },
    ])
    .returning();

  // ─── OFFERINGS ───────────────────────────────────────────────────────────────
  const [nileOffering, cedarOffering] = await db
    .insert(offeringsTable)
    .values([
      {
        name: "Nile House 2024 Investment Round",
        residenceId: nileHouse.id,
        totalBedSpacesAvailable: 120,
        excoQuota: 30,
        publicQuota: 90,
        bedsPerRoomRef: 6,
        unitPricePlaceholder: "15000",
        status: "closed",
        openingDate: "2024-02-01",
        closingDate: "2024-03-31",
      },
      {
        name: "Cedar Hall 2024/25 Round",
        residenceId: cedarHall.id,
        totalBedSpacesAvailable: 100,
        excoQuota: 20,
        publicQuota: 80,
        bedsPerRoomRef: 6,
        unitPricePlaceholder: "14500",
        status: "open",
        openingDate: "2024-09-01",
        closingDate: "2025-01-31",
      },
    ])
    .returning();

  // ─── OWNERSHIP RECORDS ───────────────────────────────────────────────────────
  const ownershipData = [
    { investorId: investors[0].id, residenceId: nileHouse.id, offeringId: nileOffering.id, bedSpacesOwned: 12, purchaseDate: "2024-03-10", sourceType: "offering", amount: "180000.00", status: "active" },
    { investorId: investors[1].id, residenceId: nileHouse.id, offeringId: nileOffering.id, bedSpacesOwned: 18, purchaseDate: "2024-03-15", sourceType: "offering", amount: "270000.00", status: "active" },
    { investorId: investors[2].id, residenceId: nileHouse.id, offeringId: nileOffering.id, bedSpacesOwned: 24, purchaseDate: "2024-03-18", sourceType: "offering", amount: "360000.00", status: "active" },
    { investorId: investors[3].id, residenceId: cedarHall.id, offeringId: cedarOffering.id, bedSpacesOwned: 6, purchaseDate: "2024-10-05", sourceType: "offering", amount: "87000.00", status: "active" },
    { investorId: investors[4].id, residenceId: cedarHall.id, offeringId: cedarOffering.id, bedSpacesOwned: 30, purchaseDate: "2024-10-12", sourceType: "offering", amount: "435000.00", status: "active" },
    { investorId: investors[0].id, residenceId: cedarHall.id, offeringId: cedarOffering.id, bedSpacesOwned: 12, purchaseDate: "2024-11-01", sourceType: "offering", amount: "174000.00", status: "active" },
  ];
  await db.insert(ownershipRecordsTable).values(ownershipData);

  // ─── INVESTOR STATEMENTS ─────────────────────────────────────────────────────
  const p2024Nile = allPeriods.find((p) => p.residence.id === nileHouse.id)?.p2024;
  if (p2024Nile) {
    const nileSaleable = 162;
    for (const o of ownershipData.filter((o) => o.residenceId === nileHouse.id)) {
      const sharePercent = o.bedSpacesOwned / nileSaleable;
      const grossRevenue = 997000;
      const expenses = 65000;
      const netDistributable = grossRevenue - expenses;
      const investorAmount = netDistributable * sharePercent;
      await db.insert(investorStatementsTable).values({
        investorId: o.investorId,
        residenceId: nileHouse.id,
        periodId: p2024Nile.id,
        bedSpacesOwned: o.bedSpacesOwned,
        roomEquivalentOwned: (o.bedSpacesOwned / 6).toString(),
        ownershipSharePercent: sharePercent.toString(),
        occupancyRate: "0.9",
        grossRevenue: grossRevenue.toString(),
        totalDeductions: expenses.toString(),
        netDistributable: netDistributable.toString(),
        investorAmount: investorAmount.toString(),
        status: "published",
      });
    }
  }

  // ─── NOTICES ─────────────────────────────────────────────────────────────────
  await db.insert(noticesTable).values([
    {
      title: "2024/25 Investment Returns — Q1 Update",
      content: "Investor distributions for Q1 2024/25 are now available. Kindly review your investor statement.",
      targetRole: "investor",
      status: "published",
      publishedAt: "2025-01-15T09:00:00Z",
    },
    {
      title: "Nile House — Maintenance Shutdown",
      content: "Nile House will undergo scheduled maintenance from March 15-18, 2025. Generator servicing and roof repairs.",
      targetRole: "all",
      status: "published",
      publishedAt: "2025-02-20T10:00:00Z",
    },
    {
      title: "Cedar Hall Offering Still Open",
      content: "The Cedar Hall 2024/25 investment round is still accepting subscriptions. Closing date: Jan 31, 2025.",
      targetRole: "investor",
      status: "draft",
    },
  ]);

  // ─── AUDIT LOGS ──────────────────────────────────────────────────────────────
  await db.insert(auditLogsTable).values([
    { entityType: "residence", entityId: String(nileHouse.id), action: "create", summary: "Created residence Nile House" },
    { entityType: "residence", entityId: String(cedarHall.id), action: "create", summary: "Created residence Cedar Hall" },
    { entityType: "offering", entityId: String(nileOffering.id), action: "create", summary: "Created offering: Nile House 2024 Investment Round" },
    { entityType: "ownership", entityId: "1", action: "create", summary: "Investor Kwame Mensah acquired 12 bed spaces in Nile House" },
    { entityType: "statement", entityId: "1", action: "generate", summary: "Generated investor statements for Nile House 2024/25" },
    { entityType: "expense", entityId: "1", action: "approve", summary: "Approved maintenance expense for Nile House" },
  ]);

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
