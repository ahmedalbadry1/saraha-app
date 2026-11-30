import express from "express"
import configservice from "./config/config.service.js"
import { DBConnection } from "./DB/connection.js"
import { errorHandler, createRateLimiter, exeption } from "./common/index.js"
import { authRouter, userRouter, messageRouter } from "./modules/index.js"
import "./DB/redis.connection.js"
import helmet from "helmet"
import cors from "cors";
import morgan from "morgan";

const app = express()


app.use(express.json())

await DBConnection()
app.use(helmet())
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"))

app.use(cors({
    origin: function (origin, cb) {
        if (!configservice.ORIGINS.includes(origin) && origin !== undefined) {
            try {
                exeption.Unauthorized("Not allowed by CORS")
            } catch (err) {
                return cb(err)
            }
        }

        cb(null, true)
    }
}))

app.use(createRateLimiter({
    windowMs: 60 * 1000,
    limit: 60,
    prefix: "rl:global"
}))

app.use("/auth", authRouter)
app.use("/user", userRouter)
app.use("/message", messageRouter)


app.use(errorHandler)


app.listen(configservice.port, () => console.log(`saraha app listening on port ${configservice.port}!`))
