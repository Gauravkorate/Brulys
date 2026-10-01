import { Router } from "express";
import { createActivityController } from "./activity.controller.js";
import { nearbyActivitiesController } from "./nearby-activities.controller.js";

const router = Router();

router.post("/", createActivityController);
router.get("/nearby", nearbyActivitiesController);

export default router;