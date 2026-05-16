import Router from "express";
import { authenticateRequest } from "../middleware/auth-middileware.js";
import { createPost, deletePost, getAllPosts, getPost } from "../controllers/post-controller.js";

const postRouter = new Router();

postRouter.use(authenticateRequest);

postRouter.post("/create-post", createPost);
postRouter.get("/all-posts", getAllPosts);
postRouter.get("/get-post/:postId", getPost)
postRouter.delete("/delete-post/:postId", deletePost)

export default postRouter;
