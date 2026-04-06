import { db } from "@workspace/db";
import {
  usersTable,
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
  systemSettingsTable,
  type Residence,
  type FinancialPeriod,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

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
  await db.delete(usersTable);
  await db.delete(systemSettingsTable);

  // ─── SYSTEM SETTINGS ─────────────────────────────────────────────────────────
  await db.insert(systemSettingsTable).values([
    {
      key: "installment_surcharge_4x",
      value: "10",
      description: "Surcharge percentage for 4-installment payment plan",
      category: "payment_plans",
      updatedBy: "system",
    },
    {
      key: "installment_surcharge_12x",
      value: "15",
      description: "Surcharge percentage for 12-installment payment plan",
      category: "payment_plans",
      updatedBy: "system",
    },
  ]);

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
        replitUserId: "demo_investor",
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
        trinityQuota: 30,
        publicQuota: 90,
        bedsPerRoomRef: 6,
        offeringType: "outright",
        unitPricePlaceholder: "15000",
        status: "closed",
        openingDate: "2024-02-01",
        closingDate: "2024-03-31",
      },
      {
        name: "Cedar Hall 2024/25 Round",
        residenceId: cedarHall.id,
        totalBedSpacesAvailable: 100,
        trinityQuota: 20,
        publicQuota: 80,
        bedsPerRoomRef: 6,
        offeringType: "lease",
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

  // ─── BAOBAB TOWERS (Yaba, Lagos) ─────────────────────────────────────────────
  const [baobabTowers] = await db
    .insert(residencesTable)
    .values({
      name: "Baobab Towers",
      code: "BAO",
      campus: "Yaba Campus",
      address: "7 Baobab Boulevard, Yaba, Lagos",
      buildingName: "Baobab Towers",
      description: "Premium on-campus hostel in Yaba, Lagos — 600 bed spaces across 5 floors with Trinity Group and public investment tracks",
      numberOfFloors: 5,
      totalRooms: 100,
      bedsPerRoom: 6,
      totalBedSpaces: 600,
      saleableBedSpaces: 560,
      reservedBedSpaces: 40,
      genderDesignation: "mixed",
      residenceType: "on-campus",
      status: "active",
      enableRoomEquivalentView: true,
      managementCompany: "Lagos UniProp Ltd",
      openingDate: "2022-09-01",
      amenities: "WiFi, 24h Power, Gym, Rooftop Lounge, Study Hall",
    })
    .returning();

  // Floors, rooms & bed spaces for Baobab Towers (5 floors × 20 rooms × 6 beds)
  for (let f = 1; f <= 5; f++) {
    const [baoFloor] = await db
      .insert(floorsTable)
      .values({ residenceId: baobabTowers.id, floorNumber: f, name: `Floor ${f}` })
      .returning();

    for (let r = 1; r <= 20; r++) {
      const roomNum = `${f}${String(r).padStart(2, "0")}`;
      const [baoRoom] = await db
        .insert(roomsTable)
        .values({
          residenceId: baobabTowers.id,
          floorId: baoFloor.id,
          roomNumber: roomNum,
          bedCount: 6,
          status: "available",
          occupancyCount: 0,
        })
        .returning();

      for (let b = 1; b <= 6; b++) {
        const bedLabel = String.fromCharCode(64 + b);
        // ~85% occupancy → beds A–E occupied, F vacant
        await db.insert(bedSpacesTable).values({
          residenceId: baobabTowers.id,
          roomId: baoRoom.id,
          internalCode: `BAO-${roomNum}-${bedLabel}`,
          displayLabel: `Room ${roomNum} Bed ${bedLabel}`,
          status: b <= 5 ? "occupied" : "vacant",
          isSaleable: true,
          isReserved: false,
          isUnderMaintenance: false,
        });
      }
    }
  }

  // Financial periods for Baobab Towers
  const [baoP2023, baoP2024] = await db
    .insert(financialPeriodsTable)
    .values([
      {
        residenceId: baobabTowers.id,
        periodLabel: "2023/2024 Academic Year",
        startDate: "2023-09-01",
        endDate: "2024-08-31",
        status: "closed",
      },
      {
        residenceId: baobabTowers.id,
        periodLabel: "2024/2025 Academic Year",
        startDate: "2024-09-01",
        endDate: "2025-08-31",
        status: "active",
      },
    ])
    .returning();

  // Revenue — 2023/24 (closed)
  for (const rv of [
    { category: "rental", amount: "520000.00", recordDate: "2023-10-01" },
    { category: "rental", amount: "520000.00", recordDate: "2024-01-10" },
    { category: "catering", amount: "21000.00", recordDate: "2024-03-15" },
    { category: "events", amount: "10000.00", recordDate: "2024-05-20" },
  ]) {
    await db.insert(revenueRecordsTable).values({
      residenceId: baobabTowers.id,
      periodId: baoP2023.id,
      sourceType: "manual",
      status: "confirmed",
      ...rv,
    });
  }

  // Revenue — 2024/25 (active)
  for (const rv of [
    { category: "rental", amount: "600000.00", recordDate: "2024-10-01" },
    { category: "rental", amount: "600000.00", recordDate: "2025-01-10" },
    { category: "catering", amount: "28000.00", recordDate: "2025-02-15" },
    { category: "events", amount: "15000.00", recordDate: "2025-03-20" },
  ]) {
    await db.insert(revenueRecordsTable).values({
      residenceId: baobabTowers.id,
      periodId: baoP2024.id,
      sourceType: "manual",
      status: "confirmed",
      ...rv,
    });
  }

  // Expenses — 2024/25
  for (const ex of [
    { category: "maintenance", amount: "42000.00", recordDate: "2024-10-15", approvalStatus: "approved", approvedBy: "System Admin" },
    { category: "utilities", amount: "24000.00", recordDate: "2024-11-01", approvalStatus: "approved", approvedBy: "System Admin" },
    { category: "security", amount: "16000.00", recordDate: "2024-12-01", approvalStatus: "approved", approvedBy: "System Admin" },
    { category: "admin", amount: "11000.00", recordDate: "2025-01-20", approvalStatus: "pending" },
  ]) {
    await db.insert(expenseRecordsTable).values({
      residenceId: baobabTowers.id,
      periodId: baoP2024.id,
      ...ex,
    });
  }

  // Occupancy snapshots for Baobab Towers
  await db.insert(occupancySnapshotsTable).values([
    { residenceId: baobabTowers.id, reportingPeriod: "2024-Q1", occupiedFlag: true, occupiedCount: 504, vacantCount: 96, sourceType: "manual" },
    { residenceId: baobabTowers.id, reportingPeriod: "2024-Q2", occupiedFlag: true, occupiedCount: 552, vacantCount: 48, sourceType: "manual" },
    { residenceId: baobabTowers.id, reportingPeriod: "2024-Q3", occupiedFlag: true, occupiedCount: 528, vacantCount: 72, sourceType: "manual" },
  ]);

  // ─── BAOBAB TOWERS — NEW INVESTORS ───────────────────────────────────────────
  // Trinity Group investors (tagged sourceType: "trinity" on ownership records)
  const baoInvestors = await db
    .insert(investorsTable)
    .values([
      // Trinity Group track
      { fullName: "Prof. Nana Darko", email: "n.darko@yabauni.edu.ng", phone: "+234 801 100 0010", investorType: "individual", address: "3 University Road, Yaba, Lagos", isTrinityMember: true, notes: "Trinity Group member" },
      { fullName: "Dr. Akosua Frimpong", email: "a.frimpong@yabauni.edu.ng", phone: "+234 802 200 0020", investorType: "individual", address: "15 Faculty Lane, Yaba, Lagos", isTrinityMember: true, notes: "Trinity Group member" },
      { fullName: "Emmanuel Acheampong", email: "e.acheampong@uniboard.ng", phone: "+234 803 300 0030", investorType: "individual", address: "22 Council Close, Lagos Island", isTrinityMember: true, notes: "Trinity Group member" },
      { fullName: "Grace Owusu-Agyei", email: "g.owusu@adminoffice.ng", phone: "+234 804 400 0040", investorType: "individual", address: "8 Admin Court, Yaba, Lagos", isTrinityMember: true, notes: "Trinity Group member" },
      // PUBLIC track
      { fullName: "Horizon Capital Ltd", email: "invest@horizoncapital.ng", phone: "+234 805 500 0050", investorType: "organisation", organisationName: "Horizon Capital Ltd", address: "40 Marina Street, Lagos Island" },
      { fullName: "Silas Adu-Boahen", email: "s.aduboahen@privateinv.ng", phone: "+234 806 600 0060", investorType: "individual", address: "17 Palm Grove, Surulere, Lagos" },
      { fullName: "Portia Annan", email: "portia.annan@investors.ng", phone: "+234 807 700 0070", investorType: "individual", address: "5 Bode Thomas Street, Lagos" },
      { fullName: "Kofi Essien & Partners", email: "info@essienpartners.ng", phone: "+234 808 800 0080", investorType: "organisation", organisationName: "Kofi Essien & Partners", address: "12 Broad Street, Lagos Island" },
      { fullName: "Yaw Darko-Mensah", email: "yaw.darkm@capitalng.com", phone: "+234 809 900 0090", investorType: "individual", address: "29 Ikorodu Road, Lagos" },
    ])
    .returning();

  const [profDarko, drFrimpong, acheampong, graceOwusu, horizonCapital, silasAdu, portiaAnnan, kofiEssien, yawDarko] = baoInvestors;

  // Baobab Towers offering
  const [baoOffering] = await db
    .insert(offeringsTable)
    .values({
      name: "Baobab Towers 2025 Investment Round",
      residenceId: baobabTowers.id,
      totalBedSpacesAvailable: 540,
      trinityQuota: 150,
      publicQuota: 390,
      bedsPerRoomRef: 6,
      offeringType: "outright",
      unitPricePlaceholder: "19500",
      status: "open",
      openingDate: "2025-01-15",
      closingDate: "2025-06-30",
      notes: "Trinity Group rate: NGN 14,000 per bed space (surcharge exempt). Public market rate: NGN 19,500 per bed space.",
    })
    .returning();

  // ─── OWNERSHIP RECORDS ────────────────────────────────────────────────────────
  // Kwame Mensah is investors[0] from the main seed above. Fetch via typed query
  // using fullName — email may differ if seed:demo-users ran and updated it.
  const [kwame] = await db
    .select()
    .from(investorsTable)
    .where(eq(investorsTable.fullName, "Kwame Mensah"))
    .limit(1);

  // Trinity Group ownership records (sourceType: "trinity", discounted price NGN 14,000/bed)
  const trinityOwnership = [
    { investorId: profDarko.id, bedSpacesOwned: 30, amount: "420000.00", purchaseDate: "2025-02-01" },
    { investorId: drFrimpong.id, bedSpacesOwned: 30, amount: "420000.00", purchaseDate: "2025-02-03" },
    { investorId: acheampong.id, bedSpacesOwned: 45, amount: "630000.00", purchaseDate: "2025-02-05" },
    { investorId: graceOwusu.id, bedSpacesOwned: 30, amount: "420000.00", purchaseDate: "2025-02-07" },
    ...(kwame ? [{ investorId: kwame.id, bedSpacesOwned: 15, amount: "210000.00", purchaseDate: "2025-02-10" }] : []),
  ];
  for (const o of trinityOwnership) {
    await db.insert(ownershipRecordsTable).values({
      ...o,
      residenceId: baobabTowers.id,
      offeringId: baoOffering.id,
      sourceType: "trinity",
      status: "active",
    });
  }

  // PUBLIC ownership records (sourceType: "offering", market price NGN 19,500/bed)
  const publicOwnership = [
    { investorId: horizonCapital.id, bedSpacesOwned: 60, amount: "1170000.00", purchaseDate: "2025-02-15" },
    { investorId: silasAdu.id, bedSpacesOwned: 60, amount: "1170000.00", purchaseDate: "2025-02-18" },
    { investorId: portiaAnnan.id, bedSpacesOwned: 48, amount: "936000.00", purchaseDate: "2025-02-20" },
    { investorId: kofiEssien.id, bedSpacesOwned: 72, amount: "1404000.00", purchaseDate: "2025-02-22" },
    { investorId: yawDarko.id, bedSpacesOwned: 36, amount: "702000.00", purchaseDate: "2025-02-25" },
    ...(kwame ? [{ investorId: kwame.id, bedSpacesOwned: 30, amount: "585000.00", purchaseDate: "2025-03-01" }] : []),
  ];
  for (const o of publicOwnership) {
    await db.insert(ownershipRecordsTable).values({
      ...o,
      residenceId: baobabTowers.id,
      offeringId: baoOffering.id,
      sourceType: "offering",
      status: "active",
    });
  }

  // ─── INVESTOR STATEMENTS — BAOBAB TOWERS 2024/25 ─────────────────────────────
  // grossRevenue = 600000 + 600000 + 28000 + 15000 = 1,243,000
  // totalDeductions = 42000 + 24000 + 16000 + 11000 = 93,000
  // netDistributable = 1,150,000
  // denominator = saleableBedSpaces = 560
  const baoGrossRevenue = 1243000;
  const baoDeductions = 93000;
  const baoNet = baoGrossRevenue - baoDeductions;
  const baoDenominator = 560;

  const allBaoOwnership = [
    ...trinityOwnership.map((o) => ({ ...o, sourceType: "trinity" })),
    ...publicOwnership.map((o) => ({ ...o, sourceType: "offering" })),
  ];

  for (const o of allBaoOwnership) {
    const sharePercent = o.bedSpacesOwned / baoDenominator;
    await db.insert(investorStatementsTable).values({
      investorId: o.investorId,
      residenceId: baobabTowers.id,
      periodId: baoP2024.id,
      bedSpacesOwned: o.bedSpacesOwned,
      roomEquivalentOwned: (o.bedSpacesOwned / 6).toString(),
      ownershipSharePercent: sharePercent.toString(),
      occupancyRate: "0.88",
      grossRevenue: baoGrossRevenue.toString(),
      totalDeductions: baoDeductions.toString(),
      netDistributable: baoNet.toString(),
      investorAmount: (baoNet * sharePercent).toString(),
      status: "published",
    });
  }

  await db.insert(auditLogsTable).values([
    { entityType: "residence", entityId: String(nileHouse.id), action: "create", summary: "Created residence Nile House" },
    { entityType: "residence", entityId: String(cedarHall.id), action: "create", summary: "Created residence Cedar Hall" },
    { entityType: "residence", entityId: String(baobabTowers.id), action: "create", summary: "Created residence Baobab Towers, Yaba Lagos" },
    { entityType: "offering", entityId: String(nileOffering.id), action: "create", summary: "Created offering: Nile House 2024 Investment Round" },
    { entityType: "offering", entityId: String(baoOffering.id), action: "create", summary: "Created offering: Baobab Towers 2025 Investment Round (Trinity Group + Public split)" },
    { entityType: "ownership", entityId: "1", action: "create", summary: "Investor Kwame Mensah acquired 12 bed spaces in Nile House" },
    { entityType: "ownership", entityId: "bao-trinity", action: "create", summary: "4 Trinity Group investors + Kwame Mensah acquired 150 bed spaces in Baobab Towers (Trinity Group track)" },
    { entityType: "ownership", entityId: "bao-public", action: "create", summary: "5 public investors + Kwame Mensah acquired 306 bed spaces in Baobab Towers (public track)" },
    { entityType: "statement", entityId: "1", action: "generate", summary: "Generated investor statements for Nile House 2024/25" },
    { entityType: "statement", entityId: "bao", action: "generate", summary: "Generated investor statements for Baobab Towers 2024/25 (Trinity Group + public)" },
    { entityType: "expense", entityId: "1", action: "approve", summary: "Approved maintenance expense for Nile House" },
  ]);

  // ─── DEMO USERS (pre-seed so all 6 role buttons work instantly) ───────────────
  await db.insert(usersTable).values([
    { replitUserId: "demo_super_admin",      email: "demo.superadmin@residepro.demo",  firstName: "Sandra",  lastName: "Okafor",  fullName: "Sandra Okafor",  role: "super_admin" },
    { replitUserId: "demo_university_admin", email: "demo.uniadmin@residepro.demo",    firstName: "Kofi",    lastName: "Mensah",  fullName: "Kofi Mensah",    role: "university_admin" },
    { replitUserId: "demo_property_manager", email: "demo.pm@residepro.demo",          firstName: "Amara",   lastName: "Diallo",  fullName: "Amara Diallo",   role: "property_manager" },
    { replitUserId: "demo_finance_officer",  email: "demo.finance@residepro.demo",     firstName: "Chidi",   lastName: "Eze",     fullName: "Chidi Eze",      role: "finance_officer" },
    { replitUserId: "demo_investor",         email: "demo.investor@residepro.demo",    firstName: "Ngozi",   lastName: "Adeyemi", fullName: "Ngozi Adeyemi",  role: "investor" },
    { replitUserId: "demo_auditor",          email: "demo.auditor@residepro.demo",     firstName: "Kwame",   lastName: "Asante",  fullName: "Kwame Asante",   role: "auditor" },
  ]);

  console.log("Seed complete!");
}

// Allow direct CLI execution: `pnpm run seed`
if (process.argv[1] && process.argv[1].includes("seed")) {
  seed()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

export { seed };
