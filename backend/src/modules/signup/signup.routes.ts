import { Router } from "express";
import { signup } from "./signup.controller.js";
import { verifyOtpController } from "./verify-otp.controller.js";

const router = Router();
router.post("/", signup);
router.post("/verify-otp", verifyOtpController);

export default router;