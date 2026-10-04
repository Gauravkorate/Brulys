import { Router } from "express";

import {
  loginController,
  logoutController,
  meController,
} from "./auth.controller.js";

import { requireAuth } from "../../middleware/auth.js";

const router = Router();

router.post("/login", loginController);

router.get(
  "/me",
  requireAuth,
  meController
);

router.post(
  "/logout",
  requireAuth,
  logoutController
);

export default router;