import { Router } from "express";
import { getAuth } from "@clerk/express";

const router = Router();

router.get("/auth/me", (req, res): void => {
  const auth = getAuth(req);
  const claims = auth.sessionClaims;
  const metadata =
    (claims?.["public_metadata"] as Record<string, unknown> | undefined) ??
    (claims?.["metadata"] as Record<string, unknown> | undefined) ??
    {};

  res.json({
    userId: auth.userId,
    role: typeof metadata["role"] === "string" ? metadata["role"] : null,
    sessionId: auth.sessionId,
  });
});

export default router;
