import { Router } from 'express'
import auth from '../middlewares/auth.js'
import authorize from '../middlewares/role.js'
import { addWriter, getWriters } from '../controllers/writer.controller.js'

const router = Router()

router.use(auth, authorize('ADMIN'))

router.post('/', addWriter)
router.get('/', getWriters)

export default router
