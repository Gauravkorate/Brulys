import { Router } from "express";

import { createActivityController } from "./activity.controller.js";
import { nearbyActivitiesController } from "./nearby-activities.controller.js";
import {
  getActivityRequestsController,
  joinActivityController,
  reviewActivityRequestController,
  withdrawJoinRequestController,
} from "./activity-join.controller.js";
import { getHostDashboardController } from "./host-dashboard.controller.js";
import { getActivityDetailsController } from "./activity-detail.controller.js";

import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/", requireAuth, createActivityController);

router.get("/nearby", nearbyActivitiesController);
router.delete(
  "/:activityId/requests/me",
  requireAuth,
  withdrawJoinRequestController,
);

router.get("/host-dashboard", requireAuth, getHostDashboardController);

router.post("/:activityId/join", requireAuth, joinActivityController);

router.get("/:activityId/requests", requireAuth, getActivityRequestsController);

router.patch(
  "/:activityId/requests/:requestId",
  requireAuth,
  reviewActivityRequestController,
);

router.get("/:activityId", requireAuth, getActivityDetailsController);

export default router;
