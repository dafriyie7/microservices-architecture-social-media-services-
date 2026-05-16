import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import Redis from "ioredis";
import express from "express";
import mongoose from "mongoose";
import logger from "./utils/logger.js";
import postRouter from "./routes/post-routes.js";
import errorHandler from "./middleware/errorHandler.js";
import { connectRabbitMQ } from "./utils/rabbitmq.js";

const app = express();

// connect mongodb
await mongoose
	.connect(process.env.MONGO_URI)
	.then(() => logger.info("database connected"))
	.catch((err) => logger.error(err));

// new redis instance
const redisClient = new Redis(process.env.REDIS_URL);

// middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// request logging
app.use((req, res, next) => {
	logger.info(`received ${req.method} request to ${req.url}`);
	logger.info(`request body, ${JSON.stringify(req.body) || null}`);
	next();
});

// *** To Do: implement rate limiter
//=====================================

// health
app.get("/api/posts/health", (req, res) => {
	return res.status(200).json({
		success: true,
		message: "healthy",
	});
});
// routes
app.use(
	"/api/posts",
	(req, res, next) => {
		req.redisClient = redisClient;
		next();
	},
	postRouter,
);

app.use(errorHandler);

async function startServer() {
	try {
		await connectRabbitMQ();
		app.listen(process.env.PORT || 3002, () => {
			logger.info(`POST SERVICE running on port ${process.env.PORT}`);
		});
	} catch (error) {
		logger.error(error);
	}
}

startServer();

process.on("unhandledRejection", (reason, promise) => {
	logger.error("unhandled rejection at: ", promise, "reason: ", reason);
});
