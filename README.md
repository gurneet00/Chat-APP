# WhatsApp-like Chat Application

A real-time chat application with a WhatsApp-like UI built using Node.js, Express, Socket.IO, and MongoDB.

## Features

- WhatsApp-like UI
- Real-time messaging
- User authentication
- Contact search
- Conversation history
- MongoDB database for persistent storage

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)

## Installation

1. Clone the repository:
```
git clone <repository-url>
cd chat-app
```

2. Install dependencies:
```
npm install
```

3. Configure MongoDB:
   - For local MongoDB, make sure MongoDB is running on your machine
   - For MongoDB Atlas, update the connection string in `config.js`

## Configuration

Edit the `config.js` file to set your MongoDB connection string:

```javascript
module.exports = {
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/whatsapp_chat',
    PORT: process.env.PORT || 3000
};
```

## Running the Application

1. Start the server:
```
node sockets.js
```

2. Open your browser and navigate to:
```
http://localhost:3000
```

## Usage

1. Enter a username and click "Login"
2. Enter a nickname when prompted
3. Search for other users by their username
4. Click on a contact to start chatting

## Project Structure

- `sockets.js`: Main server file
- `index.html`: Main HTML file
- `script.js`: Client-side JavaScript
- `styles.css`: CSS styles for WhatsApp-like UI
- `Dbase/`: Database-related files
  - `db.js`: MongoDB connection and schema definitions
  - `users.js`: User management functions
  - `messages.js`: Message storage and retrieval functions
- `config.js`: Application configuration

## License

MIT
