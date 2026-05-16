import winston from "winston";

const logger = winston.createLogger({
	level: process.env.NODE_ENV === "production" ? "info" : "debug",

	// format style for logger
	format: winston.format.combine(
		winston.format.timestamp(),
		winston.format.errors({ stack: true }), // show error stack if there is
		winston.format.splat(), // enables printf-style
		winston.format.json(), // in json format
	),

	// meta-data to show where the log is from
	defaultMeta: { service: "identity-service" },

	// locations to deliver the logs
	transports: [
		new winston.transports.Console({
			format: winston.format.combine(
				winston.format.colorize(),
				winston.format.simple(),
			),
		}),
		new winston.transports.File({ filename: "error.log", level: "error" }),
		new winston.transports.File({ filename: "combined.log" }),
	],
});

export default logger;