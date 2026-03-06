const express = require('express');
const app = express();
const server = require('http').createServer(app);
const socketServer = require("socket.io")(server);
const userBase = require("./Dbase/users");
const messageBase = require("./Dbase/messages");
const authModule = require("./Dbase/auth");
const config = require('./config');
const fs = require('fs');
const path = require('path');

// Connect to MongoDB first
require('./Dbase/db');

// Middleware to parse JSON
app.use(express.json());

// Serve static files from public directory
app.use(express.static('public'));

// Explicitly serve files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, 'public/uploads/profiles');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log(`Created upload directory: ${uploadDir}`);
}

// Start server
server.listen(config.PORT , '0.0.0.0', () => {
    console.log(`Server running on port ${config.PORT}`);
});

app.get("/", (req, resp) => {
    resp.sendFile(__dirname + "/index.html");
});

app.get("/script.js",(req , resp)=>{
    resp.sendFile(__dirname+"/script.js");
});

app.get("/styles.css",(req , resp)=>{
    resp.sendFile(__dirname+"/styles.css");
});

// Serve login and signup pages
app.get("/login.html", (req, resp) => {
    resp.sendFile(__dirname + "/login.html");
});

app.get("/signup.html", (req, resp) => {
    resp.sendFile(__dirname + "/signup.html");
});

// Set up multer for file uploads
const multer = require('multer');
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Ensure upload directory exists
        const uploadPath = path.join(__dirname, 'public/uploads/profiles/');
        fs.mkdirSync(uploadPath, { recursive: true });
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Generate unique filename with original extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'profile-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept only image files
        const filetypes = /jpeg|jpg|png|gif/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }

        cb(new Error('Only image files are allowed!'));
    }
});

// Authentication routes
app.post("/api/auth/register", async (req, resp) => {
    try {
        const { userName, nickName, email, password, profilePicture } = req.body;

        // Validate required fields
        if (!userName || !nickName || !email || !password) {
            return resp.status(400).json({ message: "All fields are required" });
        }

        // Register user with selected profile picture
        const user = await authModule.registerUser({
            userName,
            nickName,
            email,
            password,
            profilePicture: profilePicture || '/images/avatars/avatar1.svg'
        });

        resp.status(201).json({
            message: "User registered successfully",
            user
        });
    } catch (error) {
        console.error("Registration error:", error);
        resp.status(400).json({ message: error.message || "Registration failed" });
    }
});

// Error handler middleware for multer
const handleMulterError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        // A Multer error occurred when uploading
        console.error("Multer error:", err);
        return res.status(400).json({
            message: err.message || "File upload error",
            code: err.code
        });
    } else if (err) {
        // An unknown error occurred
        console.error("Unknown upload error:", err);
        return res.status(500).json({ message: err.message || "File upload failed" });
    }
    next();
};

// Profile picture upload endpoint
app.post("/api/upload/profile", (req, res) => {
    // Set content type to JSON
    res.setHeader('Content-Type', 'application/json');

    try {
        // Handle the file upload
        upload.single('profilePicture')(req, res, (err) => {
            if (err) {
                console.error("Upload error:", err);
                return res.status(400).json({
                    success: false,
                    message: err.message || "File upload error"
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "No file uploaded"
                });
            }

            // Create the file URL
            const fileUrl = `/uploads/profiles/${req.file.filename}`;
            console.log(`File uploaded successfully: ${fileUrl}`);

            // Return success response
            return res.status(200).json({
                success: true,
                message: "File uploaded successfully",
                fileUrl
            });
        });
    } catch (error) {
        console.error("Unexpected error in file upload:", error);
        return res.status(500).json({
            success: false,
            message: "An unexpected error occurred during file upload"
        });
    }
});

app.post("/api/auth/login", async (req, resp) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return resp.status(400).json({ message: "Email and password are required" });
        }

        // Login user
        const user = await authModule.loginUser(email, password);

        resp.status(200).json({
            message: "Login successful",
            user
        });
    } catch (error) {
        console.error("Login error:", error);

        // Check for specific error messages
        if (error.message === 'User does not exist') {
            return resp.status(404).json({ message: error.message, errorType: 'user_not_found' });
        } else if (error.message === 'Invalid email or password') {
            return resp.status(401).json({ message: error.message, errorType: 'invalid_credentials' });
        }

        // Generic error
        resp.status(401).json({ message: error.message || "Login failed", errorType: 'unknown_error' });
    }
});

// Track connected users
const connectedUsers = new Map();

// Function to list all connected users
function listConnectedUsers() {
    console.log("\n===== Connected Users =====");
    if (connectedUsers.size === 0) {
        console.log("No users connected");
    } else {
        console.log(`Total users connected: ${connectedUsers.size}`);
        connectedUsers.forEach((user, socketId) => {
            console.log(`- ${user.userName} (${user.nickName}) - Email: ${user.email} - Socket: ${socketId}`);
        });
    }
    console.log("===========================\n");
}

socketServer.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Handle socket disconnection
    socket.on("disconnect", () => {
        // Find which user this socket belongs to
        const userInfo = connectedUsers.get(socket.id);
        if (userInfo) {
            console.log(`User disconnected: ${userInfo.userName} (${userInfo.nickName}) - Email: ${userInfo.email}`);
            connectedUsers.delete(socket.id);
            listConnectedUsers();
        } else {
            console.log(`Socket disconnected: ${socket.id} (No user associated)`);
        }
    });

    // Handle authenticated user connection
    socket.on("user connected", async (userData) => {
        try {
            // Store user info in our connected users map
            connectedUsers.set(socket.id, {
                userName: userData.userName,
                nickName: userData.nickName,
                email: userData.email
            });

            console.log(`User connected: ${userData.userName} (${userData.nickName}) - Email: ${userData.email}`);
            listConnectedUsers();

            // Store socket connection for this user
            const result = await userBase.setUser(socket, userData.userName, userData.nickName);

            if (result) {
                socket.emit("connection confirmed", {
                    status: "success",
                    message: "Connected as " + userData.nickName
                });
            }
        } catch (err) {
            console.error("Error handling user connection:", err);
        }
    });

    // Handle user profile update
    socket.on("update user", async (userData) => {
        try {
            const result = await userBase.setUser(socket, userData.userName, userData.nickName);
            if (result) {
                socket.emit("user updated", result.Data.nickName);
            }
        } catch (err) {
            console.error("Error updating user:", err);
        }
    });

    // Handle friend search
    socket.on("search friend", async (searchData) => {
        try {
            // Handle both string and object formats for backward compatibility
            const friendName = typeof searchData === 'string' ? searchData : searchData.userName;
            const isExplicitSearch = searchData.isExplicitSearch === true;

            // Get the current user's data from the socket
            const currentUser = Array.from(connectedUsers.entries())
                .find(([socketId, _]) => socketId === socket.id);

            // Check if searching for self
            if (currentUser && currentUser[1].userName === friendName) {
                console.log(`User ${friendName} searched for themselves`);
                // Return the user's own data to trigger the self-check in the client
                socket.emit("search friend", {
                    userName: currentUser[1].userName,
                    nickName: currentUser[1].nickName,
                    email: currentUser[1].email,
                    isExplicitSearch: isExplicitSearch
                });
                return;
            }

            await searchFriend(friendName, socket, isExplicitSearch);
        } catch (err) {
            console.error("Error searching for friend:", err);
            socket.emit("search friend", null);
        }
    });

    // Handle chat message
    socket.on('chat message', async (chatData) => {
        try {
            console.log("Message from client:", chatData);
            await handleChatMessage(chatData);

            // Save message to database
            if (chatData.msg && chatData.sendBy && chatData.friendName) {
                await messageBase.saveMessage(chatData.sendBy, chatData.friendName, chatData.msg);
            }
        } catch (err) {
            console.error("Error handling chat message:", err);
        }
    });

    // Handle conversation history request
    socket.on('get conversation', async (data) => {
        try {
            if (data.user1 && data.user2) {
                const messages = await messageBase.getConversation(data.user1, data.user2);
                socket.emit('conversation history', messages);
            }
        } catch (err) {
            console.error("Error getting conversation history:", err);
            socket.emit('conversation history', []);
        }
    });

    // Handle user conversations request
    socket.on('get user conversations', async (userName) => {
        try {
            const conversations = await messageBase.getUserConversations(userName);
            socket.emit('user conversations', conversations);
        } catch (err) {
            console.error("Error getting user conversations:", err);
            socket.emit('user conversations', []);
        }
    });

    // Handle user logout
    socket.on('user logout', (userData) => {
        try {
            console.log(`User logged out: ${userData.userName} (${userData.nickName}) - Email: ${userData.email}`);

            // Remove from connected users map
            connectedUsers.delete(socket.id);
            listConnectedUsers();

            // You could also broadcast to other users that this user has gone offline
            // socketServer.emit('user status', { userName: userData.userName, status: 'offline' });
        } catch (err) {
            console.error("Error handling user logout:", err);
        }
    });
});



// Search for a friend
async function searchFriend(friendName, socket, isExplicitSearch) {
    try {
        const friendData = await userBase.getUser(friendName);
        if (friendData?.Data) {
            // Add the isExplicitSearch flag to the response
            socket.emit("search friend", {
                ...friendData.Data,
                isExplicitSearch: isExplicitSearch
            });
        } else {
            socket.emit("search friend", null);
        }
    } catch (err) {
        console.error("Error in searchFriend:", err);
        socket.emit("search friend", null);
    }
}

// Handle chat message
async function handleChatMessage(ChatData) {
    try {
        const friendData = await userBase.getUser(ChatData.friendName);

        if (friendData && friendData.connection) {
            friendData.connection.emit('chat message', ChatData);
        } else {
            console.error(`Friend ${ChatData.friendName} not found or not connected`);
        }
    } catch (err) {
        console.error("Error in handleChatMessage:", err);
    }
}