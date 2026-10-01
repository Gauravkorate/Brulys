import { Router } from "express";
import { createActivityController } from "./activity.controller.js";

const router = Router();

router.post("/", createActivityController);

export default router;