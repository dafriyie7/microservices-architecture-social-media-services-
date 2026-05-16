import logger from "../utils/logger.js";
import Search from "../models/Search.js";

async function handlePostCreated(event) {
	try {
		const newSearch = new Search({
			postId: event.postId,
			user: event.user,
			content: event.content,
			createdAt: event.createdAt,
		});

		await newSearch.save();

		logger.info(
			`post created event handled: new search created: ${event.postId}`,
		);
	} catch (error) {
		logger.error("error handling post created event", error);
	}
}

async function handlePostDeleted(event) { 
	try {
		const post = await Search.findOneAndDelete({ postId: event.postId })

		logger.info(
			`post deleted event handled: search deleted: ${post.postId}`,
		);
	} catch (error) {
		logger.error("error handling post deleted event", error);
	}
}

export { handlePostCreated, handlePostDeleted };