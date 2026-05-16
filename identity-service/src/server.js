import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import logger from "./utils/logger.js";
import Redis from "ioredis";
import { RateLimiterRedis } from "rate-limiter-flexible";
import {rateLimit} from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { router as authRoutes } from "./routes/identity-service.js";
import errorHandler from "./middleWare/errorHandler.js";

const app = express();

// connect mongodb
await mongoose
	.connect(process.env.MONGO_URI)
	.then(() => logger.info("database connected"))
	.catch((err) => logger.error(err));

// new redis instance
const redisClient = new Redis(
	process.env.REDIS_URL
);

//DDos protection and rate limiting
const rateLimiter = new RateLimiterRedis({
	storeClient: redisClient,
	keyPrefix: "redis-rate-limiter",
	points: 10,
	duration: 1,
});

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

// rate-limiter middleware
app.use(async (req, res, next) => {
	try {
		await rateLimiter.consume(req.ip);
		next();
	} catch (error) {
		logger.error(`limit exceeded for ${req.ip}`);

		return res.status(429).json({
			success: false,
			message: "too many requests",
		});
	}
});

// ip based rate limiting for sensitive endpoints
const sensitiveEndpointLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 50, // limit each IP to
	standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers thus rate limit left
	legacyHeaders: false, // Disable

	handler: (req, res) => {
		logger.error(`limit exceeded for ${req.ip}`);

		return res.status(429).json({
			success: false,
			message: "too many requests",
		});
	},
	store: new RedisStore({
		sendCommand: async (...args) => redisClient.call(...args),
	}), // store ->
});

// apply the sensitive endpoint rate limiter
app.use("/api/auth/register", sensitiveEndpointLimiter);

// check server health
app.get("/health", (req, res) => {
	res.status(200).json({
		success: true,
		message: "server is healthy!",
	});
});

// routes
app.use("/api/auth", authRoutes);
app.use((req, res) => {
	res.status(404).json({
		success: false,
		message: "route not found",
	});
});


// error handler
app.use(errorHandler);

app.listen(process.env.PORT || 3001, () => {
	logger.info(`IDENTITY SERVICE running on port ${process.env.PORT}`);
});

process.on("unhandledRejection", (reason, promise) => {
	logger.error("unhandled rejection at: ", promise, "reason: ", reason);
	server.close(() => {
		process.exit(1);
	});
});
