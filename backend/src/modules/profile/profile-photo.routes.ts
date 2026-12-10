import { Router } from "express";
import multer from "multer";

import { uploadProfilePhotos } from "./profile-photo.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const MAX_PHOTOS = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    files: MAX_PHOTOS,
    fileSize: MAX_FILE_SIZE,
    parts: MAX_PHOTOS,
    fieldNameSize: 100,
  },

  fileFilter: (_req, file, callback) => {
    const isAllowedImage = Object.hasOwn(
      allowedImageTypes,
      file.mimetype,
    );

    if (!isAllowedImage) {
      return callback(
        new Error("Only JPEG, PNG, and WebP images are allowed"),
      );
    }

    return callback(null, true);
  },
});

router.post(
  "/:profileId/photos",
  requireAuth,
  upload.array("photos", MAX_PHOTOS),
  uploadProfilePhotos,
);

export default router;
