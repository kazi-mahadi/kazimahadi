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
app.use(urlencoded({extended: false}))
app.use(express.json())

//is server working check
app.get('/', (req, res)=>{
    res.send('kazimahadi server is running ...')
})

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