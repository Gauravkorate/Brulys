import express from "express";
import cors from "cors";
import signupRoutes from "./modules/signup/signup.routes.js";
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/signup", signupRoutes);

export default app;