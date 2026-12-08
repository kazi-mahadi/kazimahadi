import { Router } from 'express'
import auth from '../middlewares/auth.js'
import { getStats } from '../controllers/dashboard.controller.js'

const router = Router()

router.get('/stats', auth, getStats)

export default router
