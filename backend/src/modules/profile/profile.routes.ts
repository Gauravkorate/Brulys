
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

// Existing profile creation route: preserved to avoid breaking onboarding.
router.post("/", createProfileController);

// Location settings: read and update the authenticated user's settings.
router.get("/location", requireAuth, getProfileLocation);
router.post("/location", requireAuth, updateProfileLocation);

// Notification settings: read and update the authenticated user's preferences.
router.get("/notifications", requireAuth, getNotificationPreference);
router.post("/notifications", requireAuth, updateNotificationPreference);

export default router;
