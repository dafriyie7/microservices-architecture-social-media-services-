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

async function consumeEvent(routingKey, callback) {
	if (!channel) {
		channel = await connectRabbitMQ();
	}

	const q = await channel.assertQueue("", { exclusive: true });
	channel.bindQueue(q.queue, EXCHANGE_NAME, routingKey);
	channel.consume(q.queue, (msg) => {
		if (msg !== null) {
			const content = JSON.parse(msg.content.toString());
			callback(content);
			channel.ack(msg);
		}
	});

	logger.info(`event consumed: ${routingKey}`);
}

export { connectRabbitMQ, consumeEvent };
