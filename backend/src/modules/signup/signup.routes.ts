import { Router } from "express";

import { signup } from "./signup.controller.js";
import { verifyOtpController } from "./verify-otp.controller.js";

import {
  signupBodySchema,
  verifyOtpBodySchema,
} from "../validation/auth.schemas.js";

import { validateBody } from "../middleware/validate.js";

const router = Router();

// Validate signup data before running the signup controller.
router.post("/", validateBody(signupBodySchema), signup);

// Validate the OTP request before verifying the code.
router.post(
  "/verify-otp",
  validateBody(verifyOtpBodySchema),
  verifyOtpController,
);

export default router;
