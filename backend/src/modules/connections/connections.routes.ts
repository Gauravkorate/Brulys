
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

import {
  getConnectionsController,
  removeConnectionController,
} from "./connections.controller.js";

const router = Router();

router.get("/", requireAuth, getConnectionsController);

router.delete(
  "/:connectionId",
  requireAuth,
  removeConnectionController,
);

export default router;
