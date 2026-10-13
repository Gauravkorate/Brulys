
import type { RequestHandler, Response } from "express";
import { z } from "zod";

type ValidationIssue = {
  path: readonly (string | number)[];
  message: string;
};

function sendValidationError(
  res: Response,
  source: "body" | "params" | "query",
  issues: readonly ValidationIssue[]
) {
  return res.status(400).json({
    success: false,
    message: "Validation failed",
    errors: issues.map((issue) => ({
      field: [
        source,
        ...issue.path.map((part) => String(part)),
      ].join("."),
      message: issue.message,
    })),
  });
}

export function validateBody<T extends z.ZodType>(
  schema: T
): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return sendValidationError(
        res,
        "body",
        result.error.issues
      );
    }

    // Controllers receive the validated and parsed body.
    req.body = result.data;
    next();
  };
}

export function validateParams<T extends z.ZodType>(
  schema: T
): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      return sendValidationError(
        res,
        "params",
        result.error.issues
      );
    }

    // Route parameters are validated before the controller runs.
    req.params = result.data as typeof req.params;
    next();
  };
}

export function validateQuery<T extends z.ZodType>(
  schema: T
): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return sendValidationError(
        res,
        "query",
        result.error.issues
      );
    }

    // Express 5 exposes req.query through a getter.
    // Keep parsed query data in res.locals for the controller.
    res.locals.validatedQuery = result.data;
    next();
  };
}
