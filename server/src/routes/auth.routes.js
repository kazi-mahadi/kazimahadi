import { Router } from 'express'
import { login, logOut, me } from '../controllers/auth.controller.js'
import auth from '../middlewares/auth.js'

const router = Router()

router.post('/login', login)
router.post('/logout', logOut)
router.get('/me', auth, me)

export default router
