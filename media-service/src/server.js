import "dotenv/config";
import logger from "./utils/logger.js";
import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import errorHandler from "./middleware/errorHandler.js";
import { mediaRouter } from "./routes/media-routes.js";
import { connectRabbitMQ, consumeEvent } from "./utils/rabbitmq.js";
import { handlePostDeleted } from "./eventHandlers/media-event-handlers.js";

const app = express();

// connect mongodb
await mongoose
	.connect(process.env.MONGO_URI)
	.then(() => logger.info("database connected"))
	.catch((err) => logger.error(err));

// new redis instance
// const redisClient = new Redis(
// 	process.env.REDIS_URL
// );

// middlewares
app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// request logging
app.use((req, res, next) => {
	logger.info(`received ${req.method} request to ${req.url}`);
	logger.info(`request body, ${JSON.stringify(req.body) || null}`);
	next();
});

//*** home work: ip based rate limiting */

app.use("/api/media", mediaRouter)

// 404 handler
app.use((req, res) => {
	return res.status(404).json({
		success: false,
		message: `Route not found}`,
	});
});

app.use(errorHandler);

async function startServer() {
	try {
		await connectRabbitMQ();
		await consumeEvent("post.deleted", handlePostDeleted);

		app.listen(process.env.PORT || 3002, () => {
			logger.info(`POST SERVICE running on port ${process.env.PORT}`);
		});
	} catch (error) {
		logger.error(error);
	}
}

startServer()

process.on("unhandledRejection", (reason, promise) => {
	logger.error("unhandled rejection at: ", promise, "reason: ", reason);
});