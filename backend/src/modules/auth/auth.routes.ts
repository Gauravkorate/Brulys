import { Router } from "express";

import {
  loginController,
  logoutController,
  meController,
} from "./auth.controller.js";

import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginBodySchema } from "../validation/auth.schemas.js";

const router = Router();

// Validate login credentials before checking authentication.
router.post("/login", validateBody(loginBodySchema), loginController);

// Return the currently authenticated user.
router.get("/me", requireAuth, meController);

// End the authenticated user's session.
router.post("/logout", requireAuth, logoutController);

export default router;
