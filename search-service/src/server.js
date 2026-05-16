import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import Redis from "ioredis";
import express from "express";
import mongoose from "mongoose";
import logger from "./utils/logger.js";
import errorHandler from "./middleware/errorHandler.js";
import { connectRabbitMQ, consumeEvent } from "./utils/rabbitmq.js";
import searchRouter from "./routes/search-routes.js";
import { handlePostCreated, handlePostDeleted } from "./eventHanlders/event-handler.js";

const app = express()
const PORT = process.env.PORT || 3004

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

// routes
app.use("/api/search", searchRouter);

app.use((req, res) => {
	return res.status(404).json({
		success: false,
		message: `Route not found}`,
	});
});

// error middleware
app.use(errorHandler);

const startServer = async () => {
	try {
		await connectRabbitMQ();
		await consumeEvent("post.created", handlePostCreated);
		await consumeEvent("post.deleted", handlePostDeleted);
		app.listen(PORT, () => {
			logger.info(`SEARCH SERVICE running on port ${PORT}`);
		});
	} catch (error) {
		logger.error(error);
		process.exit(1);
	}
}

startServer()

process.on("unhandledRejection", (reason, promise) => {
	logger.error("unhandled rejection at: ", promise, "reason: ", reason);
});