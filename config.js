module.exports = {
    // MongoDB connection string
    // For local development: mongodb://localhost:27017/whatsapp_chat
    // For MongoDB Atlas: mongodb+srv://<username>:<password>@<cluster>.mongodb.net/whatsapp_chat?retryWrites=true&w=majority
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp_chat',

    // Server port
    PORT: process.env.PORT || 3000
};
