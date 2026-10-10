
import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";

import {
  getNotificationsController,
  markAllNotificationsAsReadController,
  markNotificationAsReadController,
} from "./notifications.controller.js";

const router = Router();

router.get("/", requireAuth, getNotificationsController);

router.patch(
  "/read-all",
  requireAuth,
  markAllNotificationsAsReadController,
);

router.patch(
  "/:notificationId/read",
  requireAuth,
  markNotificationAsReadController,
);

export default router;
