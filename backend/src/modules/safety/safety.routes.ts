
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

import {
  blockUserController,
  unblockUserController,
  getBlockedUsersController,
  createSafetyReportController,
} from "./safety.controller.js";

const router = Router();

router.get("/blocks", requireAuth, getBlockedUsersController);

router.post("/blocks/:userId", requireAuth, blockUserController);

router.delete("/blocks/:userId", requireAuth, unblockUserController);

router.post("/reports", requireAuth, createSafetyReportController);

export default router;
