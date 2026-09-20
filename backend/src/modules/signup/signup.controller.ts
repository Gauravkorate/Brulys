import type { Request, Response } from "express";
import { createSignup } from "./signup.service.js";

export async function signup(req: Request, res: Response) {
  try {
    res.status(201).json(await createSignup(req.body));
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
}