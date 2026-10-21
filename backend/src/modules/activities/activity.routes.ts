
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
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validate.js";

import { nearbyActivitiesQuerySchema } from "../validation/nearby-activities.schemas.js";
import {
  activityCreateBodySchema,
  activityIdParamsSchema,
  activityRequestParamsSchema,
} from "../validation/activity.schemas.js";

const router = Router();

// Create an activity.
router.post(
  "/",
  requireAuth,
  validateBody(activityCreateBodySchema),
  createActivityController,
);

// Find nearby activities.
router.get(
  "/nearby",
  validateQuery(nearbyActivitiesQuerySchema),
  nearbyActivitiesController,
);

// Withdraw the current user's join request.
router.delete(
  "/:activityId/requests/me",
  requireAuth,
  validateParams(activityIdParamsSchema),
  withdrawJoinRequestController,
);

// View the host dashboard.
router.get(
  "/host-dashboard",
  requireAuth,
  getHostDashboardController,
);

// Request to join an activity.
router.post(
  "/:activityId/join",
  requireAuth,
  validateParams(activityIdParamsSchema),
  joinActivityController,
);

// View requests for an activity.
router.get(
  "/:activityId/requests",
  requireAuth,
  validateParams(activityIdParamsSchema),
  getActivityRequestsController,
);

// Approve or decline a join request.
router.patch(
  "/:activityId/requests/:requestId",
  requireAuth,
  validateParams(activityRequestParamsSchema),
  reviewActivityRequestController,
);

// View activity details.
router.get(
  "/:activityId",
  requireAuth,
  validateParams(activityIdParamsSchema),
  getActivityDetailsController,
);

export default router;
