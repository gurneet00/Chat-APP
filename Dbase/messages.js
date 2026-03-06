const { Message } = require('./db');

// Save a new message to the database
module.exports.saveMessage = async function(sender, receiver, messageText) {
    try {
        const message = new Message({
            sender,
            receiver,
            message: messageText
        });

        await message.save();
        console.log(`Message saved: ${sender} -> ${receiver}`);
        return message;
    } catch (err) {
        console.error('Error saving message:', err);
        return null;
    }
};

// Get conversation history between two users
module.exports.getConversation = async function(user1, user2, limit = 50) {
    try {
        // Find messages where either user is sender and the other is receiver
        const messages = await Message.find({
            $or: [
                { sender: user1, receiver: user2 },
                { sender: user2, receiver: user1 }
            ]
        })
        .sort({ timestamp: -1 }) // Sort by newest first
        .limit(limit);

        return messages.reverse(); // Return in chronological order
    } catch (err) {
        console.error('Error getting conversation:', err);
        return [];
    }
};

// Get all conversations for a user
module.exports.getUserConversations = async function(userName) {
    try {
        // Find all unique users this user has exchanged messages with
        const sentMessages = await Message.distinct('receiver', { sender: userName });
        const receivedMessages = await Message.distinct('sender', { receiver: userName });

        // Combine and remove duplicates and filter out self-conversations
        const contacts = [...new Set([...sentMessages, ...receivedMessages])].filter(contact => contact !== userName);

        // For each contact, get the most recent message
        const conversations = await Promise.all(contacts.map(async (contact) => {
            const lastMessage = await Message.findOne({
                $or: [
                    { sender: userName, receiver: contact },
                    { sender: contact, receiver: userName }
                ]
            })
            .sort({ timestamp: -1 })
            .limit(1);

            return {
                contact,
                lastMessage
            };
        }));

        // Sort by most recent message
        return conversations.sort((a, b) =>
            b.lastMessage.timestamp - a.lastMessage.timestamp
        );
    } catch (err) {
        console.error('Error getting user conversations:', err);
        return [];
    }
};
