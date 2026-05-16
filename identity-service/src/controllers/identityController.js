import logger from "../utils/logger.js";
import { validateLogin, validateRegistration } from "../utils/validation.js";
import User from "../models/User.js"
import { generateTokens } from "../utils/generateToken.js";
import RefreshToken from "../models/refreshToken.js";

// user registration
const registerUser = async (req, res) => {
	logger.info("user registration hit...");

	try {
		// validate schema
		const { error } = validateRegistration(req.body);
		if (error) {
			logger.warn("validation error", error.details[0].message);
			return res.status(400).json({
				success: false,
				message: error.details[0].message,
			});
		}

		const { username, email, password } = req.body;

		let user = await User.findOne({ $or: [{ username }, { email }] });
		if (user) {
			logger.warn("user already exists");
			return res.status(400).json({
				success: false,
				message: "user already exists",
			});
		}

		user = new User({
			username,
			email,
			password,
		});

		await user.save();
		logger.info("user registered successfully", user._id);

		const { accessToken, refreshToken } = await generateTokens(user);

		return res.status(201).json({
			success: true,
			message: "user registered successfully",
			data: {
				accessToken,
				refreshToken,
			},
		});
	} catch (error) {
		logger.error("user registration error: ", error);
		return res.status(500).json({
			success: false,
			message: error.message
		});
	}
};

// user login
const loginUser = async (req, res) => {
	logger.info("user login hit...");

	try {
		const { error } = validateLogin(req.body)
		if (error) {
			logger.warn("validation error", error.details[0].message);

			return res.status(400).json({
				success: false,
				message: error.details[0].message})
		}

		const { email, password } = req.body;

		// email check from db
		const user = await User.findOne({ email });
		if (!user) { 
			logger.warn("user not found");
			return res.status(404).json({
				success: false,
				message: "user not found",
			});
		}
		
		// validate password
		const isMatch = await user.comparePassword(password);
		if (!isMatch) {
			logger.warn("invalid password");
			return res.status(401).json({
				success: false,
				message: "invalid password",
			});
		}

		const { accessToken, refreshToken } = await generateTokens(user);

		return res.status(200).json({
			success: true,
			message: "user logged in successfully",
			data: {
				accessToken,
				refreshToken,
				userId: user._id
			},
		});

	} catch (error) {
		logger.error("user login error: ", error);

		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
}

// refresh token
const getRefreshToken = async (req, res) => { 
	logger.info("get refresh token hit...");

	try {
		const { refreshToken } = req.body;

		if (!refreshToken) {
			logger.warn("refresh token not found");

			return res.status(400).json({
				success: false,
				message: "refresh token not found",
			});
		}

		const storedToken = await RefreshToken.findOne({
			token: refreshToken,
		});

		if (!storedToken || storedToken.expiresAt < new Date()) {
			logger.warn("invalid or expired refresh token");

			return res.status(400).json({
				success: false,
				message: "invalid or expired refresh token",
			});
		}

		const user = await User.findById(storedToken.user);
		if (!user) {
			logger.warn("user not found")
		}

		const { accessToken: newAccessToken, refreshToken: newRefreshToken } = await generateTokens(user);

		// delete old token
		await RefreshToken.deleteOne({ _id: storedToken._id })

		res.status(200).json({
			success: true,
			message: "token refreshed successfully",
			data: {
				accessToken: newAccessToken,
				refreshToken: newRefreshToken,
			},
		})
	} catch (error) {
		logger.error("refresh token error: ", error);

		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
}

// logout
const logout = async (req, res) => { 
	logger.info("logout hit...");

	try {

		const { refreshToken } = req.body;
		if (!refreshToken) {
			logger.warn("refresh token not found");
			return res.status(400).json({
				success: false,
				message: "refresh token not found",
			});
		}

		await RefreshToken.deleteOne({ token: refreshToken });

		res.status(200).json({
			success: true,
			message: "logged out successfully",
		});
		
	} catch (error) {
		logger.error("logout error: ", error);
		res.status(500).json({
			success: false,
			message: error.message,
		})
	}
}

export { registerUser, loginUser, getRefreshToken, logout}