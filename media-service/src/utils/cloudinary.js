import { v2 as cloudinary } from "cloudinary";
import logger from "./logger.js";

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadMediaToCloudinary = (file) => {
	return new Promise((resolve, reject) => {
		const uploadStream = cloudinary.uploader.upload_stream(
			{
				resource_type: "auto",
			},
			(error, result) => {
				if (error) {
					logger.error(
						"error uploading media to cloudinary: ",
						error,
					);
					reject(error);
				} else {
					logger.info("media uploaded to cloudinary: ", result);
					resolve(result);
				}
			},
		);
		uploadStream.end(file.buffer);
	});
};

const deleteMediaFromCloudinary = (publicId) => { 
	try {
		const result = cloudinary.uploader.destroy(publicId);
		logger.info("media deleted from cloudinary: ", result);
		return result;
		
	} catch (error) {
		logger.error("error deleting media from cloudinary: ", error);
		throw error;
	}
}

export {uploadMediaToCloudinary, deleteMediaFromCloudinary}