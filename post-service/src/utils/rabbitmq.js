import amqp from "amqplib";
import logger from "../utils/logger.js";

let connection = null;
let channel = null;
const EXCHANGE_NAME = "media-events";

async function connectRabbitMQ() {
	try {
		connection = await amqp.connect(process.env.RABBITMQ_URL);
		channel = await connection.createChannel();
		await channel.assertExchange(EXCHANGE_NAME, "topic", {
			durable: false,
		});
		logger.info("connected to rabbitmq");

		return channel;
	} catch (error) {
		logger.error("error connecting to rabbitmq", error);
		process.exit(1);
	}
}

async function publishEvent(routingKey, message) {
	if (!channel) {
		channel = await connectRabbitMQ();
	}

	channel.publish(EXCHANGE_NAME, routingKey, Buffer.from(JSON.stringify(message)));
	logger.info(`event published: ${routingKey}`)
}

export { connectRabbitMQ, publishEvent };