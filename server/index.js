import dotEnv from 'dotenv'
dotEnv.config()
import app from './src/app.js'
import connectDB from './src/config/db.js'
import { startServer } from './src/config/redis.js'

// connectDB call
const PORT = process.env.PORT || 5001

connectDB().then(()=>{
    startServer().then(()=>{
        app.listen(PORT, ()=>{
            console.log(`server is running on http://localhost:${PORT}`);
        })
    })
}).catch((error)=>{
    console.log('server connection failed: ',error);
})