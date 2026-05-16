import logger from "../utils/logger.js";
import Search from "../models/Search.js";

const searchPostController = async (req, res) => {
	logger.info("search endpoint hit");

	try {
		const { query } = req.query;

		const results = await Search.find(
			{
				$text: { $search: query },
			},
			{
				score: { $meta: "textScore" },
			},
		)
			.sort({ score: { $meta: "textScore" } })
			.limit(10);

		return res.status(200).json({
			success: true,
			data: results,
		});
	} catch (error) {
		logger.error("error searching posts", error);

		return res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

export { searchPostController };
