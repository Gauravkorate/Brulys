import { Router } from "express";

import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  profileCreateBodySchema,
  profileUpdateBodySchema,
} from "../validation/profile-create.schemas.js";

import {
  createProfileController,
  getMyProfileController,
  updateMyProfileController,
} from "./profile.controller.js";

import {
  getProfileLocation,
  updateProfileLocation,
} from "./profile-location.controller.js";

import {
  getNotificationPreference,
  updateNotificationPreference,
} from "./profile-notification.controller.js";

import {
  profileLocationBodySchema,
  notificationPreferenceBodySchema,
} from "../validation/profile.schemas.js";

const router = Router();

router.get("/me", requireAuth, getMyProfileController);

router.patch(
  "/me",
  requireAuth,
  validateBody(profileUpdateBodySchema),
  updateMyProfileController,
);

router.post(
  "/",
  requireAuth,
  validateBody(profileCreateBodySchema),
  createProfileController,
);

router.get("/location", requireAuth, getProfileLocation);
router.post(
  "/location",
  requireAuth,
  validateBody(profileLocationBodySchema),
  updateProfileLocation,
);

router.get("/notifications", requireAuth, getNotificationPreference);
router.post(
  "/notifications",
  requireAuth,
  validateBody(notificationPreferenceBodySchema),
  updateNotificationPreference,
);

export default router;
