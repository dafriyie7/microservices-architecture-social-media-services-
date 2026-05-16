import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import errorHandler from "./middleware/errorHandler.js";
import Redis from "ioredis";
import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import logger from "./utils/logger.js";
import proxy from "express-http-proxy";
import { validateToken } from "./middleware/auth-middleware.js";

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.REDIS_URL) {
	throw new Error("REDIS_URL is missing");
}

if (!process.env.IDENTITY_SERVICE_URL) {
	throw new Error("IDENTITY_SERVICE_URL is missing");
}

const redisClient = new Redis(process.env.REDIS_URL);

// redis connection
redisClient.on("connect", () => {
	logger.info("redis connected");
});

// redis error
redisClient.on("error", (err) => {
	logger.error(`redis error: ${err.message}`);
});

// ip based rate limiting for sensitive endpoints
const rateLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 100, // limit each IP to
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

// middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// request logging
app.use((req, res, next) => {
	logger.info(`received ${req.method} request to ${req.url}`);

	if (Object.keys(req.body || {}).length > 0) {
		logger.info(`request body: ${JSON.stringify(req.body)}`);
	}

	next();
});

app.use(rateLimiter);

const proxyOptions = {
	proxyReqPathResolver: (req) => {
		return req.originalUrl.replace(/^\/v1/, "/api");
	},

	proxyErrorHandler: (err, res) => {
		logger.error(`proxy error: ${err.message}`);

		return res.status(500).json({
			success: false,
			message: "something went wrong",
			error: err.message,
		});
	},
};

//set up proxy for identity service
app.use(
	"/v1/auth",
	proxy(process.env.IDENTITY_SERVICE_URL, {
		...proxyOptions,

		proxyReqOptDecorator: (proxyReqOpts) => {
			proxyReqOpts.headers["Content-Type"] = "application/json";

			return proxyReqOpts;
		},

		userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
			logger.info(
				`received response from identity service: ${proxyRes.statusCode}`,
			);

			return proxyResData;
		},
	}),
);

// proxy setup for post service
app.use(
	"/v1/posts",
	validateToken,
	proxy(process.env.POST_SERVICE_URL, {
		...proxyOptions,

		proxyReqOptDecorator: (proxyReqOpts, req) => {
			proxyReqOpts.headers["Content-Type"] = "application/json";
			proxyReqOpts.headers["x-user-id"] = req.user.userId;

			return proxyReqOpts;
		},

		userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
			logger.info(
				`received response from post service: ${proxyRes.statusCode}`,
			);

			return proxyResData;
		},
	}),
);

// setup for media service
app.use(
	"/v1/media",
	validateToken,
	proxy(process.env.MEDIA_SERVICE_URL, {
		...proxyOptions,

		proxyReqOptDecorator: (proxyReqOpts, req) => {
			const contentType = req.headers["content-type"] || ""
			
			proxyReqOpts.headers["x-user-id"] = req.user.userId;
			if (
				!contentType.startsWith("multipart/form-data")
			) {
				proxyReqOpts.headers["Content-Type"] = "application/json";
			}

			return proxyReqOpts;
		},

		userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
			logger.info(
				`received response from media service: ${proxyRes.statusCode}`,
			);

			return proxyResData;
		},
		parseReqBody: false,
	}),
);

// proxy setup for search service
app.use(
	"/v1/search",
	validateToken,
	proxy(process.env.SEARCH_SERVICE_URL, {
		...proxyOptions,

		proxyReqOptDecorator: (proxyReqOpts, req) => {
			proxyReqOpts.headers["Content-Type"] = "application/json";
			proxyReqOpts.headers["x-user-id"] = req.user.userId;

			return proxyReqOpts;
		},

		userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
			logger.info(
				`received response from search service: ${proxyRes.statusCode}`,
			);

			return proxyResData;
		},
	}),
);

// 404 handler
app.use((req, res) => {
	return res.status(404).json({
		success: false,
		message: `Route not found`,
	});
});

app.use(errorHandler);

app.listen(PORT, () => {
	logger.info(`API GATEWAY running on port ${PORT}`);
	logger.info(`identity SERVICE url: ${process.env.IDENTITY_SERVICE_URL}`);
	logger.info(`POST SERVICE url: ${process.env.POST_SERVICE_URL}`);
	logger.info(`MEDIA SERVICE url: ${process.env.MEDIA_SERVICE_URL}`);
	logger.info(`SEARCH SERVICE url: ${process.env.SEARCH_SERVICE_URL}`);
	logger.info(`REDIS url: ${process.env.REDIS_URL}`);
});
