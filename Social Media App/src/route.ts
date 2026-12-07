 import {Router} from "express"
import { authRouter } from "./app/auth/auth.route"
import { userRouter } from "./app/user/user.route"


const appRouter = Router()
appRouter.use("/auth",authRouter)
appRouter.use("/user",userRouter)


export default appRouter