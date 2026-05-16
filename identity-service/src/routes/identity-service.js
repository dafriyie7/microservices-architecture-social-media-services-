import Router from "express";
import { registerUser, loginUser, getRefreshToken, logout } from "../controllers/identityController.js";

const router = Router();

router.post("/register", registerUser);
router.post("/login", loginUser)
router.post("/refresh-token", getRefreshToken)
router.post("/logout", logout)

export { router };
