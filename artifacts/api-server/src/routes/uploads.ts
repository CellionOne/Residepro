/**
 * Upload Routes
 *
 * - POST /uploads/kyc-id — multipart file upload for KYC identity documents.
 *   Accepts a single file under the field name "file".
 *   Returns { url } where url is the internal object path (e.g. /objects/...).
 *   Only authenticated users may upload; files are stored privately.
 */

import { Router, type Request, type Response } from "express";
import multer from "multer";
import { ObjectStorageService } from "../lib/objectStorage";

const router = Router();
const objectStorageService = new ObjectStorageService();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF"));
    }
  },
});

router.post(
  "/uploads/kyc-id",
  (req: Request, res: Response, next) => {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  },
  upload.single("file"),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      res.status(400).json({ error: "No file provided. Send a file under the 'file' field." });
      return;
    }

    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();

      const putResponse = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": req.file.mimetype },
        body: req.file.buffer,
        signal: AbortSignal.timeout(60_000),
      });

      if (!putResponse.ok) {
        req.log.error({ status: putResponse.status }, "Object storage PUT failed");
        res.status(502).json({ error: "Failed to store document" });
        return;
      }

      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.status(201).json({ url: objectPath });
    } catch (err) {
      req.log.error({ err }, "Error uploading KYC document");
      res.status(500).json({ error: "Internal server error" });
    }
  },
);

export default router;
