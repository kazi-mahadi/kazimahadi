import express, { urlencoded } from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import errorHandler from './helpers/ErrorHandler.js'
import ApiErrors from './helpers/ApiErrors.js'
import authRoutes from './routes/auth.routes.js'
import blogRoutes from './routes/blog.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import writerRoutes from './routes/writer.routes.js'
import topicRoutes from './routes/topic.routes.js'
import mongoose from 'mongoose'
import connectDB from './config/db.js'
import { ensureDB } from './middlewares/ensureDB.js'

const app = express()

//setting request URL
app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))

// sent and read cookies
app.use(cookieParser())

//public files
app.use(express.static('public'))

//setting for req.body
app.use(urlencoded({ extended: false }))
app.use(express.json())

//is server working check
app.get('/', (req, res) => {
    res.send('kazimahadi server is running ...')
})


app.get("/health", async (req, res) => {
    const states = {
        0: "disconnected",
        1: "connected",
        2: "connecting",
        3: "disconnecting",
    }

    let dbErrorMessage = null

    if (mongoose.connection.readyState !== 1) {
        try {
            await connectDB()
        } catch (error) {
            dbErrorMessage = error instanceof Error ? error.message : String(error)
        }
    }

    const readyState = mongoose.connection.readyState

    if (readyState !== 1 || !mongoose.connection.db) {
        return res.status(503).json({
            success: false,
            status: "unhealthy",
            db: states[readyState] ?? "unknown",
            error: dbErrorMessage || "Database is not connected",
            timestamp: new Date().toISOString(),
        })
    }

    try {
        await mongoose.connection.db.admin().ping()

        return res.status(200).json({
            success: true,
            status: "healthy",
            db: "connected",
            timestamp: new Date().toISOString(),
        })
    } catch (error) {
        return res.status(503).json({
            success: false,
            status: "unhealthy",
            db: states[readyState] ?? "error",
            error: error instanceof Error ? error.message : String(error),
            timestamp: new Date().toISOString(),
        })
    }
})

app.use(ensureDB)

// API routes
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/blogs', blogRoutes)
app.use('/api/v1/dashboard', dashboardRoutes)
app.use('/api/v1/writers', writerRoutes)
app.use('/api/v1/topics', topicRoutes)

// unknown route
app.use((req, res, next) => next(new ApiErrors(404, 'Route not found')))

//Global error handler
app.use(errorHandler)

export default app