import { Router } from "express";
import { signup } from "./signup.controller.js";

const router = Router();
router.post("/", signup);

export default router;