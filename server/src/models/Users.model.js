import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['ADMIN', 'WRITER'],
        default: 'WRITER',
        required: true
    },
}, { timestamps: true })

const Users = mongoose.model('Users', userSchema)
export default Users
