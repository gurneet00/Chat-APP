const { User } = require('./db');

// In-memory storage for active connections
const activeConnections = {};

/**
 * Set user connection and update user data
 * @param {Object} socket - Socket.io socket object
 * @param {string} userName - User's username
 * @param {string} nickName - User's display name (optional)
 * @returns {Promise<Object>} - User data with connection
 */
module.exports.setUser = async function setUserNames(socket, userName, nickName) {
    try {
        // Store the connection in memory
        activeConnections[userName] = socket;

        // Check if user exists in database
        let user = await User.findOne({ userName });

        if (user && nickName && user.nickName !== nickName) {
            // Update nickname if it has changed
            user.nickName = nickName;
            await user.save();
            console.log(`User nickname updated: ${userName} -> ${nickName}`);
        }

        if (!user) {
            console.error(`User not found in database: ${userName}`);
            return null;
        }

        // Return user data with connection
        return {
            Data: {
                userName: user.userName,
                nickName: user.nickName,
                email: user.email
            },
            connection: socket
        };
    } catch (err) {
        console.error('Error setting user:', err);
        return null;
    }
};

/**
 * Get user by username
 * @param {string} userName - User's username
 * @returns {Promise<Object>} - User data with connection
 */
module.exports.getUser = async function getUser(userName) {
    try {
        // Get user from database
        const user = await User.findOne({ userName });

        if (!user) {
            return null;
        }

        // Get connection from memory
        const connection = activeConnections[userName];

        // Return user data with connection
        return {
            Data: {
                userName: user.userName,
                nickName: user.nickName,
                email: user.email
            },
            connection
        };
    } catch (err) {
        console.error('Error getting user:', err);
        return null;
    }
};

/**
 * Get user by email
 * @param {string} email - User's email
 * @returns {Promise<Object>} - User data with connection
 */
module.exports.getUserByEmail = async function getUserByEmail(email) {
    try {
        // Get user from database
        const user = await User.findOne({ email });

        if (!user) {
            return null;
        }

        // Get connection from memory
        const connection = activeConnections[user.userName];

        // Return user data with connection
        return {
            Data: {
                userName: user.userName,
                nickName: user.nickName,
                email: user.email
            },
            connection
        };
    } catch (err) {
        console.error('Error getting user by email:', err);
        return null;
    }
};

/**
 * Get all active users
 * @returns {Promise<Array>} - Array of active users
 */
module.exports.getActiveUsers = async function getActiveUsers() {
    try {
        const activeUserNames = Object.keys(activeConnections);
        const activeUsers = await User.find({ userName: { $in: activeUserNames } });

        return activeUsers.map(user => ({
            userName: user.userName,
            nickName: user.nickName,
            email: user.email
        }));
    } catch (err) {
        console.error('Error getting active users:', err);
        return [];
    }
};


