import cloudinary from "../config/cloudinary.js"

const deleteFromCloudinary = async (publicId) => {
    if (!publicId) return
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
    } catch (err) {
        console.error(`Cloudinary delete failed for ${publicId}:`, err.message)
    }
}

export default deleteFromCloudinary
