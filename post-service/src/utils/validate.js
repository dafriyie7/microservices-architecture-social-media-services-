import joi from "joi";

const validatePost = (data) => {
	const schema = joi.object({
		content: joi.string().required(),
		media: joi.array().items(joi.string()),
	});

	return schema.validate(data);
};

export { validatePost };