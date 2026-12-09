
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateBody, validateParams } from "../middleware/validate.js";
import {
  blockUserParamsSchema,
  safetyReportBodySchema,
} from "../validation/safety.schemas.js";

import {
  blockUserController,
  unblockUserController,
  getBlockedUsersController,
  createSafetyReportController,
} from "./safety.controller.js";

const router = Router();

router.get("/blocks", requireAuth, getBlockedUsersController);

router.post(
  "/blocks/:userId",
  requireAuth,
  validateParams(blockUserParamsSchema),
  blockUserController,
);

router.delete(
  "/blocks/:userId",
  requireAuth,
  validateParams(blockUserParamsSchema),
  unblockUserController,
);

router.post(
  "/reports",
  requireAuth,
  validateBody(safetyReportBodySchema),
  createSafetyReportController,
);

export default router;
