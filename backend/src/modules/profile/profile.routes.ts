
import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import { createProfileController } from "./profile.controller.js";

import {
  getProfileLocation,
  updateProfileLocation,
} from "./profile-location.controller.js";

import {
  getNotificationPreference,
  updateNotificationPreference,
} from "./profile-notification.controller.js";

const router = Router();

router.post("/", requireAuth, createProfileController);

router.get("/location", requireAuth, getProfileLocation);
router.post("/location", requireAuth, updateProfileLocation);

router.get("/notifications", requireAuth, getNotificationPreference);
router.post("/notifications", requireAuth, updateNotificationPreference);

export default router;
