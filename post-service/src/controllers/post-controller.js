import Post from "../models/Post.js";
import logger from "../utils/logger.js";
import { publishEvent } from "../utils/rabbitmq.js";
import { validatePost } from "../utils/validate.js";

async function invalidatePostCache(req, postId) {
	logger.info("invalidating post cache...");

	// delete all paginated post lists
	const keys = await req.redisClient.keys("posts:*");

	if (keys.length > 0) {
		await req.redisClient.del(...keys);
	}

	// delete single post cache
	if (postId) {
		await req.redisClient.del(`post:${postId}`);
	}
}

const createPost = async (req, res) => {
	logger.info("create post hit...");

	try {
		const { error } = validatePost(req.body);

		if (error) {
			return res.status(400).json({
				success: false,
				message: error.details[0].message,
			});
		}

		if (!req.user) {
			return res.status(401).json({
				success: false,
				message: "unauthorized",
			});
		}

		const { content, media } = req.body;

		const newPost = new Post({
			user: req.user.userId,
			content,
			media: media || [],
		});

		await newPost.save();

		await publishEvent("post.created", {
			postId: newPost._id.toString(),
			user: req.user.userId,
			content,
			createdAt: newPost.createdAt,
		})

		await invalidatePostCache(req);

		logger.info("post created successfully", {
			postId: newPost._id,
			user: req.user.userId,
		});

		return res.status(201).json({
			success: true,
			message: "post created successfully",
			data: newPost,
		});
	} catch (error) {
		logger.error("error creating post", error);

		return res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

const getAllPosts = async (req, res) => {
	logger.info("get all posts hit...");

	try {
		const page = parseInt(req.query.page) || 1;
		const limit = parseInt(req.query.limit) || 10;
		const startIndex = (page - 1) * limit;

		const cacheKey = `posts:${page}:${limit}`;
		const cachedPosts = await req.redisClient.get(cacheKey);

		if (cachedPosts) {
			const posts = JSON.parse(cachedPosts);
			return res.status(200).json({
				success: true,
				data: posts,
			});
		}

		const posts = await Post.find()
			.sort({ createdAt: -1 })
			.skip(startIndex)
			.limit(limit);

		const total = await Post.countDocuments();

		const result = {
			posts,
			currentPage: page,
			totalPages: Math.ceil(total / limit),
			totalPosts: total,
		};

		// cache posts
		await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

		res.status(200).json({
			success: true,
			data: result,
		});
	} catch (error) {
		logger.error("error fetching posts", error);

		res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

const getPost = async (req, res) => {
	logger.info("get post hit...");

	try {
		const { postId } = req.params;

		const cacheKey = `post:${postId}`;

		const cachedPost = await req.redisClient.get(cacheKey);

		if (cachedPost) {
			logger.info("post cache hit", { cacheKey });

			return res.status(200).json({
				success: true,
				data: JSON.parse(cachedPost),
			});
		}

		logger.info("post cache miss", { cacheKey });

		const post = await Post.findById(postId).lean();

		if (!post) {
			return res.status(404).json({
				success: false,
				message: "post not found",
			});
		}

		await req.redisClient.set(cacheKey, JSON.stringify(post), "EX", 300);

		return res.status(200).json({
			success: true,
			data: post,
		});
	} catch (error) {
		logger.error("error fetching post", error);

		return res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

const updatePost = async (req, res) => {
	try {
	} catch (error) {
		logger.error("error updating post", error);

		res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

const deletePost = async (req, res) => {
	logger.info("delete post hit...", req.params);
	try {
		const { postId } = req.params;

		const post = await Post.findByIdAndDelete(postId);
		if (!post) {
			return res.status(404).json({
				success: false,
				message: "post not found",
			});
		}

		await invalidatePostCache(req, postId);
		await publishEvent("post.deleted", {
			postId: post._id.toString(),
			userId: req.user.userId,
			media: post.media,
		});

		res.status(200).json({
			success: true,
			message: "post deleted successfully",
		});
	} catch (error) {
		logger.error("error deleting post", error);

		res.status(500).json({
			success: false,
			message: error.message || "something went wrong",
		});
	}
};

export { createPost, getAllPosts, getPost, updatePost, deletePost };
