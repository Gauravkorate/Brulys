import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getConnectionsController } from "./connections.controller.js";


const router = Router();

router.get("/", requireAuth, getConnectionsController);

export default router;