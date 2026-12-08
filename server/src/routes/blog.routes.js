import { Router } from 'express'
import auth from '../middlewares/auth.js'
import upload from '../middlewares/upload.js'
import {
    getPublishedBlogs, getPublishedBlogBySlug,
    getManageBlogs, getManageBlogById,
    createBlog, updateBlog, deleteBlog
} from '../controllers/blog.controller.js'

const router = Router()

// public
router.get('/', getPublishedBlogs)

router.get('/manage', auth, getManageBlogs)
router.get('/manage/:id', auth, getManageBlogById)

router.get('/:slug', getPublishedBlogBySlug)

router.post('/', auth, upload, createBlog)
router.patch('/:id', auth, upload, updateBlog)
router.delete('/:id', auth, deleteBlog)

export default router
