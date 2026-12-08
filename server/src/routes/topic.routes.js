import { Router } from 'express'
import auth from '../middlewares/auth.js'
import authorize from '../middlewares/role.js'
import { getTopics, getManageTopics, createTopic, updateTopic, deleteTopic } from '../controllers/topic.controller.js'

const router = Router()

router.get('/', getTopics)

router.get('/manage', auth, authorize('ADMIN'), getManageTopics)
router.post('/', auth, authorize('ADMIN'), createTopic)
router.patch('/:id', auth, authorize('ADMIN'), updateTopic)
router.delete('/:id', auth, authorize('ADMIN'), deleteTopic)

export default router