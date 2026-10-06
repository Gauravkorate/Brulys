import { Router } from "express";
import { createActivityController } from "./activity.controller.js";
import { nearbyActivitiesController } from "./nearby-activities.controller.js";
import { getActivityRequestsController, joinActivityController, reviewActivityRequestController} from "./activity-join.controller.js";
import { getHostDashboardController } from "./host-dashboard.controller.js";
import { getActivityDetailsController } from "./activity-detail.controller.js";

const router = Router();

router.post("/", createActivityController);
router.get("/nearby", nearbyActivitiesController);
router.get("/:activityId", getActivityDetailsController);
router.get("/host-dashboard", getHostDashboardController);
router.post("/:activityId/join", joinActivityController);

router.get("/:activityId/requests", getActivityRequestsController);

router.post("/:activityId/join", joinActivityController);

router.get("/:activityId/requests", getActivityRequestsController);

router.patch("/:activityId/requests/:requestId", reviewActivityRequestController);

router.get("/nearby", nearbyActivitiesController);

router.get(
  "/host-dashboard",
  requireAuth,
  getHostDashboardController
);

router.post(
  "/",
  requireAuth,
  createActivityController
);

router.post(
  "/:activityId/join",
  requireAuth,
  joinActivityController
);

router.get(
  "/:activityId/requests",
  requireAuth,
  getActivityRequestsController
);

router.patch(
  "/:activityId/requests/:requestId",
  requireAuth,
  reviewActivityRequestController
);

router.get(
  "/:activityId",
  requireAuth,
  getActivityDetailsController
);


export default router;
