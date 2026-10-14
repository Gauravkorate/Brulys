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
import { validateBody, validateParams } from "../middleware/validate.js";

import { validateQuery } from "../middleware/validate.js";
import { nearbyActivitiesQuerySchema } from "../validation/nearby-activities.schemas.js";

import {
  activityCreateBodySchema,
  activityIdParamsSchema,
  activityRequestParamsSchema,
} from "../validation/activity.schemas.js";

const router = Router();

// Create activity: authenticate, validate input, then run controller.
router.post(
  "/",
  requireAuth,
  validateBody(activityCreateBodySchema),
  createActivityController,
);

// Nearby search will receive its own query validation next.
router.get(
  "/nearby",
  validateQuery(nearbyActivitiesQuerySchema),
  nearbyActivitiesController,
);

// Withdraw a join request.
router.delete(
  "/:activityId/requests/me",
  requireAuth,
  validateParams(activityIdParamsSchema),
  withdrawJoinRequestController,
);

// Host dashboard.
router.get("/host-dashboard", requireAuth, getHostDashboardController);

// Submit a request to join an activity.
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

// Approve or reject a join request.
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
