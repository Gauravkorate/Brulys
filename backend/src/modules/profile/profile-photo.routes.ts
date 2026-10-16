import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { uploadProfilePhotos } from "./profile-photo.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const storage = multer.diskStorage({
  destination: "uploads/profile",
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname);

    cb(
      null,
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}${extension}`
    );
  },
});

const upload = multer({
  storage,
  limits: {
    files: 5,
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    cb(null, file.mimetype.startsWith("image/"));
  },
});


router.post(
  "/:profileId/photos",
  requireAuth,
  upload.array("photos", 5),
  uploadProfilePhotos
);

export default router;