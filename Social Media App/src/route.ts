 import {Router} from "express"
import { authRouter } from "./app/auth/auth.route"


const appRouter = Router()
appRouter.use("/auth",authRouter)


export default appRouter