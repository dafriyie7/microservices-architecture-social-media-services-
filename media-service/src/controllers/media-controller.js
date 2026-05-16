import { uploadMediaToCloudinary } from "../utils/cloudinary.js"
import logger from "../utils/logger.js"
import Media from "../models/Media.js"

const uploadMedia = async (req, res) => {
	logger.info("upload media hit...")

	try {
		if (!req.file) {
			return res.status(400).json({
				success: false,
				message: "no file uploaded",
			})
		}

		const { originalname, mimetype, buffer } = req.file
		const userId = req.user.userId

		logger.info(`file details: name ${originalname}, type: ${mimetype}`)
		logger.info("cloudinary media upload started...")

		const result = await uploadMediaToCloudinary(req.file)
		logger.info("cloudinary media upload completed...")

		const newMedia = new Media({
			publicId: result.public_id,
			originalName: originalname,
			mimeType: mimetype,
			url: result.secure_url,
			user: userId,
		})

		await newMedia.save()
		res.status(201).json({
			success: true,
			message: "media uploaded successfully",
			data: newMedia,
		})
	} catch (error) {
		logger.error("error uploading media", error)
		res.status(500).json({
			success: false,
			message: `error uploading media: ${error.message}` || "something went wrong",
		})
	}	
}

const getAllMedia = async (req, res) => { 
	logger.info("get all media hit...")
	try {
		const media = await Media.find()
		res.status(200).json({
			success: true,
			data: media,
		})
	} catch (error) {
		logger.error("error getting all media", error)
		res.status(500).json({
			success: false,
			message: `error getting all media: ${error.message}` || "something went wrong",
		})
	}
}

export {uploadMedia, getAllMedia}