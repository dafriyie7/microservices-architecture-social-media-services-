import mongoose from "mongoose";

const searchPostSchema = new mongoose.Schema({
	postId: {
		type: String,
		required: true,
		unique: true
	},
	user: {
		type: String,
		required: true,
		index: true
	},
	content: {
		type: String,
		required: true
	},
	createdAt: {
		type: Date,
		default: Date.now
	}
}, { timestamps: true })

searchPostSchema.index({ content: "text" })
searchPostSchema.index({ createdAt: -1 })

export default mongoose.model("Search", searchPostSchema)