/**
 * KYC / Investor Registration Routes
 *
 * Investor self-service registration and KYC management.
 *
 * Primary paths (used by frontend):
 * - POST  /investor/register         — investor submits registration + KYC doc
 * - GET   /investor/me/registration  — investor checks their registration status
 * - GET   /kyc/applications          — admin lists all KYC applications
 * - PATCH /kyc/applications/:id      — admin reviews (approve/reject) a KYC application
 *
 * API contract aliases (task specification compatibility):
 * - POST  /investor-registration      — same as /investor/register
 * - GET   /investor-registration/me   — same as /investor/me/registration
 * - GET   /kyc-applications           — same as /kyc/applications
 * - PUT   /kyc-applications/:id/approve — approve a specific application
 * - PUT   /kyc-applications/:id/reject  — reject a specific application (kycNotes required)
 */

import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  investorRegistrationsTable,
  investorsTable,
  usersTable,
  noticesTable,
  insertInvestorRegistrationSchema,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";
import { z } from "zod/v4";

const router = Router();

const submitRegistrationSchema = insertInvestorRegistrationSchema.extend({
  replitUserId: z.string().optional(),
});

const reviewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), kycNotes: z.string().optional() }),
  z.object({ action: z.literal("reject"), kycNotes: z.string().min(1, "Rejection reason is required") }),
]);

// ─── Shared handler implementations ──────────────────────────────────────────

async function submitRegistration(req: Request, res: Response): Promise<void> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const body = validateBody(req, res, submitRegistrationSchema.omit({ replitUserId: true }));
  if (!body) return;

  // Ensure the document path is from our private storage — prevents path spoofing
  if (!body.idDocumentPath.startsWith("/objects/")) {
    res.status(400).json({ error: "Invalid document path. Please upload your document through the provided upload form." });
    return;
  }

  try {
    const existing = await db
      .select({ id: investorRegistrationsTable.id, kycStatus: investorRegistrationsTable.kycStatus })
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.replitUserId, req.user.id))
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].kycStatus === "pending") {
        res.status(409).json({ error: "You already have a pending registration application." });
        return;
      }
      if (existing[0].kycStatus === "verified") {
        res.status(409).json({ error: "Your registration has already been verified and approved." });
        return;
      }
      // rejected — allow resubmission by updating existing record
      const updated = await db
        .update(investorRegistrationsTable)
        .set({
          ...body,
          replitUserId: req.user.id,
          kycStatus: "pending",
          reviewedBy: null,
          reviewedAt: null,
          kycNotes: null,
          updatedAt: new Date(),
        })
        .where(eq(investorRegistrationsTable.id, existing[0].id))
        .returning();
      res.json(updated[0]);
      return;
    }

    const inserted = await db
      .insert(investorRegistrationsTable)
      .values({ ...body, replitUserId: req.user.id })
      .returning();

    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
}

async function getMyRegistration(req: Request, res: Response): Promise<void> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const rows = await db
      .select()
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.replitUserId, req.user.id))
      .orderBy(desc(investorRegistrationsTable.createdAt))
      .limit(1);

    if (!rows.length) {
      res.status(404).json({ error: "No registration found" });
      return;
    }

    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
}

async function listKycApplications(req: Request, res: Response): Promise<void> {
  try {
    const kycStatus = req.query.status as string | undefined;

    let query = db
      .select()
      .from(investorRegistrationsTable)
      .orderBy(desc(investorRegistrationsTable.createdAt))
      .$dynamic();

    if (kycStatus) {
      query = query.where(eq(investorRegistrationsTable.kycStatus, kycStatus));
    }

    res.json(await query);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
}

async function reviewKycApplication(req: Request, res: Response): Promise<void> {
  const id = validateIntParam(req, res, "id");
  if (!id) return;

  const body = validateBody(req, res, reviewSchema);
  if (!body) return;

  try {
    const existing = await db
      .select()
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.id, id))
      .limit(1);

    if (!existing.length) {
      res.status(404).json({ error: "Registration not found" });
      return;
    }

    const reg = existing[0];
    const newStatus = body.action === "approve" ? "verified" : "rejected";

    const updated = await db
      .update(investorRegistrationsTable)
      .set({
        kycStatus: newStatus,
        reviewedBy: req.user?.id ?? null,
        reviewedAt: new Date(),
        kycNotes: body.kycNotes ?? null,
        updatedAt: new Date(),
      })
      .where(eq(investorRegistrationsTable.id, id))
      .returning();

    if (body.action === "approve") {
      // 1. Ensure the user row has role = 'investor'
      await db
        .update(usersTable)
        .set({ role: "investor", updatedAt: new Date() })
        .where(eq(usersTable.replitUserId, reg.replitUserId));

      // 2. Auto-create investor record if one does not exist
      const existingInvestor = await db
        .select({ id: investorsTable.id })
        .from(investorsTable)
        .where(eq(investorsTable.replitUserId, reg.replitUserId))
        .limit(1);

      if (!existingInvestor.length) {
        await db.insert(investorsTable).values({
          fullName: reg.fullName,
          email: reg.email,
          phone: reg.phone ?? undefined,
          address: reg.address ?? undefined,
          investorType: reg.investorType,
          organisationName: reg.organisationName ?? undefined,
          replitUserId: reg.replitUserId,
          isTrinityMember: false,
        });
      }

      // 3. Create a notice targeted specifically to this investor
      await db.insert(noticesTable).values({
        title: "Your KYC Application Has Been Approved",
        content: `Congratulations, ${reg.fullName}! Your investor registration (KYC) has been reviewed and approved. You now have full access to the investment marketplace and can begin exploring available investment opportunities.`,
        targetUserId: reg.replitUserId,
        status: "published",
        publishedAt: new Date().toISOString(),
      });
    }

    res.json(updated[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
}

async function approveOrRejectById(req: Request, res: Response, action: "approve" | "reject"): Promise<void> {
  req.body = { ...req.body, action };
  return reviewKycApplication(req, res);
}

// ─── Primary routes ───────────────────────────────────────────────────────────

router.post("/investor/register",        submitRegistration);
router.get("/investor/me/registration",  getMyRegistration);
router.get("/kyc/applications",          listKycApplications);
router.patch("/kyc/applications/:id",    reviewKycApplication);

// ─── API contract compatibility aliases ──────────────────────────────────────

router.post("/investor-registration",     submitRegistration);
router.get("/investor-registration/me",   getMyRegistration);
router.get("/kyc-applications",           listKycApplications);
router.put("/kyc-applications/:id/approve", (req, res) => approveOrRejectById(req, res, "approve"));
router.put("/kyc-applications/:id/reject",  (req, res) => approveOrRejectById(req, res, "reject"));

export default router;
