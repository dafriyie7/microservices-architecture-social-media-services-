import jwt from "jsonwebtoken";
import logger from "../utils/logger.js";

const validateToken = (req, res, next) => {
	const authHeader = req.headers.authorization;

	if (!authHeader || !authHeader.startsWith("Bearer ")) {
		logger.warn("access attempt without valid token!");
		return res.status(401).json({
			success: false,
			message: "authentication required",
		});
	}

	const token = authHeader.split(" ")[1];

	jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
		if (err) {
			logger.warn("access attempt with invalid token!");
			return res.status(403).json({
				success: false,
				message: "invalid token",
			});
		}

		req.user = user;
		next();
	});
};

export { validateToken };
