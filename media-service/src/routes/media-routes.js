import { Router } from "express";
import multer from "multer";
import { authenticateRequest } from "../middleware/auth-middileware.js";
import { getAllMedia, uploadMedia } from "../controllers/media-controller.js";
import logger from "../utils/logger.js";

const mediaRouter = new Router();

// configure multer
const upload = multer({
	storage: multer.memoryStorage(),
	limit: {
		fileSize: 5 * 1024 * 1024, // 5MB
	},
}).single("file");

const uploadHandler = (req, res, next) => {
	upload(req, res, (err) => {
		if (err) {
			logger.error("error uploading media", err);

			return res.status(400).json({
				success: false,
				message: err.message,
			});
		} else if (err) {
			logger.error("error uploading media", err);

			return res.status(500).json({
				success: false,
				message: "something went wrong",
			});
		}
		if (!req.file) {
			logger.error("no file uploaded");

			return res.status(400).json({
				success: false,
				message: "no file uploaded",
			});
		}
		next();
	});
};

mediaRouter.post("/upload", authenticateRequest, uploadHandler, uploadMedia);
mediaRouter.get("/get-all", authenticateRequest, getAllMedia);

export { mediaRouter };
