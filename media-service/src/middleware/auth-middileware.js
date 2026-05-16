import logger from "../utils/logger.js";

const authenticateRequest = (req, res, next) => {
	const userId = req.headers["x-user-id"]

	if (!userId) {
		logger.warn("access attempted without a user ID")

		return res.status(401).json({
			success: false,
			message: "authentication required",
		})
	}

	req.user = { userId }
	next()
}

export { authenticateRequest }