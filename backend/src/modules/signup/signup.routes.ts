import { Router } from "express";

import { resendOtpController, signup } from "./signup.controller.js";
import { verifyOtpController } from "./verify-otp.controller.js";

import {
  resendOtpBodySchema,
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

// Resend a verification OTP for a pending signup.
router.post(
  "/resend-otp",
  validateBody(resendOtpBodySchema),
  resendOtpController,
);

export default router;
