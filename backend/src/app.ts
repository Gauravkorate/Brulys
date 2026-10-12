import express from "express";
import cors from "cors";
import signupRoutes from "./modules/signup/signup.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";
import profilePhotoRoutes from "./modules/profile/profile-photo.routes.js";
import activityRoutes from "./modules/activities/activity.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import connectionsRouter from "./modules/connections/connections.routes.js";
import notificationsRouter from "./modules/notifications/notifications.routes.js";
import safetyRouter from "./modules/safety/safety.routes.js";
import chatRouter from "./modules/chat/chat.routes.js";
const app = express();

app.use(cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use("/api/signup", signupRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/profile", profilePhotoRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/connections", connectionsRouter);
app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationsRouter);
app.use("/api/safety", safetyRouter);
app.use("/api/chat", chatRouter);

export default app;