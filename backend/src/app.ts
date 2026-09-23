import express from "express";
import cors from "cors";
import signupRoutes from "./modules/signup/signup.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/signup", signupRoutes);
app.use("/api/profile", profileRoutes);

export default app;