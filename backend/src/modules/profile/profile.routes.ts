import { Router } from "express";
import { createProfileController } from "./profile.controller.js";
import { updateProfileLocation } from "./profile-location.controller.js";
import { updateNotificationPreference } from "./profile-notification.controller.js";
const router = Router();

router.post("/", createProfileController);
router.post("/location", updateProfileLocation);
router.post("/notifications", updateNotificationPreference);

export default router;