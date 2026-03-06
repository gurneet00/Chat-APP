const bcrypt = require('bcrypt');
const { User } = require('./db');

// Number of salt rounds for bcrypt
const SALT_ROUNDS = 10;

/**
 * Register a new user
 * @param {Object} userData - User data including userName, nickName, email, password, profilePicture
 * @returns {Promise<Object>} - Registered user object (without password)
 */
async function registerUser(userData) {
    try {
        // Check if email already exists
        const existingEmail = await User.findOne({ email: userData.email });
        if (existingEmail) {
            throw new Error('Email already in use');
        }

        // Check if username already exists
        const existingUsername = await User.findOne({ userName: userData.userName });
        if (existingUsername) {
            throw new Error('Username already taken');
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(userData.password, SALT_ROUNDS);

        // Create new user with hashed password
        const newUser = new User({
            userName: userData.userName,
            nickName: userData.nickName,
            email: userData.email,
            password: hashedPassword,
            profilePicture: userData.profilePicture || '/images/avatars/avatar1.svg'
        });

        // Save user to database
        await newUser.save();

        // Return user data without password
        const userResponse = newUser.toObject();
        delete userResponse.password;

        return userResponse;
    } catch (error) {
        console.error('Error registering user:', error);
        throw error;
    }
}

/**
 * Authenticate a user
 * @param {string} email - User's email
 * @param {string} password - User's password
 * @returns {Promise<Object>} - Authenticated user object (without password)
 */
async function loginUser(email, password) {
    try {
        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            throw new Error('User does not exist');
        }

        // Compare passwords
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new Error('Invalid email or password');
        }

        // Return user data without password
        const userResponse = user.toObject();
        delete userResponse.password;

        return userResponse;
    } catch (error) {
        console.error('Error logging in user:', error);
        throw error;
    }
}

/**
 * Get user by email
 * @param {string} email - User's email
 * @returns {Promise<Object>} - User object (without password)
 */
async function getUserByEmail(email) {
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return null;
        }

        // Return user data without password
        const userResponse = user.toObject();
        delete userResponse.password;

        return userResponse;
    } catch (error) {
        console.error('Error getting user by email:', error);
        throw error;
    }
}

module.exports = {
    registerUser,
    loginUser,
    getUserByEmail
};
