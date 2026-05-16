import Media from "../models/Media.js";
import { deleteMediaFromCloudinary } from "../utils/cloudinary.js";
import logger from "../utils/logger.js";

const handlePostDeleted = async (event) => {
	logger.info("post deleted event received", event);

	const { postId, media } = event;
	
	try {
		const foundMedia = await Media.find({ _id: { $in: media } });
		for (const media of foundMedia) {
			await deleteMediaFromCloudinary(media.publicId)
			await Media.findByIdAndDelete(media._id);
			logger.info("post deleted event handled successfully: ", media._id);
		}

		logger.info(`post deleted event handled successfully: ${postId}`);
	} catch (error) {
		logger.error("error handling post deleted event", error);
	}
};

export { handlePostDeleted };
