 import {Router} from "express"
import { authRouter } from "./app/auth/auth.route"
import { userRouter } from "./app/user/user.route"
import { postRouter } from "./app/post/post.route"
import { GraphqlHandler } from "./app/graphql"





const appRouter = Router()
appRouter.use("/auth",authRouter)
appRouter.use("/user",userRouter)
appRouter.use("/post",postRouter)
appRouter.all("/graphql",GraphqlHandler)


export default appRouter
