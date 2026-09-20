import type { Request, Response } from "express";
import { createSignup } from "./signup.service.js";

export async function signup(req: Request, res: Response) {
  const result = await createSignup(req.body);
  res.status(201).json(result);
}