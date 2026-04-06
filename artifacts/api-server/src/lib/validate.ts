/**
 * Route input validation helpers using Zod.
 * Provides a consistent pattern for validating request body, params, and query.
 */

import type { Request, Response } from "express";
import { z } from "zod/v4";

/**
 * Validates request body against a Zod schema.
 * Returns the parsed data or sends a 400 response and returns null.
 */
export function validateBody<T>(
  req: Request,
  res: Response,
  schema: z.ZodType<T>
): T | null {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({
      error: "Validation error",
      details: result.error.issues,
    });
    return null;
  }
  return result.data;
}

/**
 * Validates request query params against a Zod schema.
 * Returns the parsed data or sends a 400 response and returns null.
 */
export function validateQuery<T>(
  req: Request,
  res: Response,
  schema: z.ZodType<T>
): T | null {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    res.status(400).json({
      error: "Validation error",
      details: result.error.issues,
    });
    return null;
  }
  return result.data;
}

/**
 * Validates a numeric route param (e.g. :id).
 * Returns the parsed integer or sends a 400 response and returns null.
 */
export function validateIntParam(
  req: Request,
  res: Response,
  param: string
): number | null {
  const raw = Array.isArray(req.params[param]) ? req.params[param][0] : req.params[param];
  const parsed = parseInt(raw ?? "", 10);
  if (isNaN(parsed) || parsed <= 0) {
    res.status(400).json({ error: `Invalid ${param}: must be a positive integer` });
    return null;
  }
  return parsed;
}
