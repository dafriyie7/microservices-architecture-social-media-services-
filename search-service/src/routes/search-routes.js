import { Router } from "express";
import { searchPostController } from "../controllers/search-controller.js";
import {authenticateRequest} from "../middleware/auth-middileware.js"

const searchRouter = Router()

searchRouter.use(authenticateRequest)
searchRouter.get("/posts", searchPostController)

export default searchRouter