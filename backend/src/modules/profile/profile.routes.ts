import { Router } from "express";
import { createProfileController } from "./profile.controller.js";

const router = Router();

router.post("/", createProfileController);

export default router;