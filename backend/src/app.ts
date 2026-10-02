import express from "express";
import cors from "cors";
import signupRoutes from "./modules/signup/signup.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import profilePhotoRoutes from "./modules/profile/profile-photo.routes.js";
import activityRoutes from "./modules/activities/activity.routes.js";
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/signup", signupRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/profile", profilePhotoRoutes);
app.use("/api/activities", activityRoutes);


export default app;