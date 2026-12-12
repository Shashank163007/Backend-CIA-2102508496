import multer from "multer";
import { check } from "../utils/errors.js";
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 512 },
  fileFilter(req, file, done) {
    done(
      null,
      ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype),
    );
  },
}).single("image");
export function upload(req, res, next) {
  parse(req, res, (err) => {
    if (!err) return next();
    try {
      check(
        false,
        err.code === "LIMIT_FILE_SIZE" ? 413 : 422,
        "INVALID_UPLOAD",
      );
    } catch (e) {
      next(e);
    }
  });
}
