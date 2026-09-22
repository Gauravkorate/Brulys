import type { Request, Response } from "express";
import { verifyOtp } from "./verify-otp.service.js";

export async function verifyOtpController(req: Request, res: Response) {
  try {
    const result = await verifyOtp(req.body.userId, req.body.otp);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({
      message: (error as Error).message,
    });
  }
}