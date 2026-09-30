import { Router } from "express";
import { createProfileController } from "./profile.controller.js";
import { updateProfileLocation } from "./profile-location.controller.js";

const router = Router();

router.post("/", createProfileController);
router.post("/location", updateProfileLocation);

export default router;