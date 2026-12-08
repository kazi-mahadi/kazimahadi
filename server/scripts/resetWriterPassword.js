// Usage: npm run reset-writer-password -- writer@example.com
// Generates a new temporary password, saves its hash and prints the plaintext ONCE in this terminal.
import dotenv from 'dotenv'
dotenv.config()
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import Users from '../src/models/Users.model.js'
import generateTempPassword from '../src/utils/tempPassword.js'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
    console.error('Usage: npm run reset-writer-password -- <email>')
    process.exit(1)
}

try {
    await mongoose.connect(`${process.env.MONGODB_URL}/kazimahadi`)
    const user = await Users.findOne({ email })
    if (!user) throw new Error(`No user found with email ${email}`)

    const tempPassword = generateTempPassword()
    user.password = await bcrypt.hash(tempPassword, 10)
    await user.save()

    console.log(`\nNew temporary password for ${email}: ${tempPassword}\n`)
    console.log('Give it to the user over a private channel.')
} catch (err) {
    console.error(err.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
