 import {Router} from "express"
import { authRouter } from "./app/auth/auth.route"
import { userRouter } from "./app/user/user.route"
import { postRouter } from "./app/post/post.route"


const appRouter = Router()
appRouter.use("/auth",authRouter)
appRouter.use("/user",userRouter)
appRouter.use("/post",postRouter)


export default appRouter
