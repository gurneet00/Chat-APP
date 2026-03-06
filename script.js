// Initialize socket connection
const socket = io();
let user;
let currentChat = null;
let contacts = {};
let unreadMessages = {}; // Track unread messages by username

// Get user data from localStorage
const userData = JSON.parse(localStorage.getItem('user'));
if (userData) {
  user = userData.userName;
}

// DOM Elements
const userNickNameLabel = document.getElementById('nickNameLabel');
const userAvatar = document.getElementById('user-avatar');
const logoutButton = document.getElementById('logout');
const searchFriendInput = document.getElementById('search-friend');
const searchButton = document.getElementById('search');
const friendNameLabel = document.getElementById('friendNameLabel');
const contactsList = document.getElementById('contacts-list');
const welcomeScreen = document.getElementById('welcome-screen');
const chatArea = document.getElementById('chat-area');
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendMessageButton = document.getElementById('send-message');
const chatClose = document.getElementById('chat-close');
const currentChatName = document.getElementById('current-chat-name');

// Display user's nickname and profile picture
if (userData) {
  userNickNameLabel.textContent = userData.nickName;

  // Display user's profile picture
  userAvatar.innerHTML = '';
  if (userData.profilePicture) {
    const avatarImg = document.createElement('img');
    avatarImg.src = userData.profilePicture;
    avatarImg.alt = userData.nickName;
    userAvatar.appendChild(avatarImg);
  } else {
    // Fallback to text avatar
    userAvatar.textContent = userData.nickName.charAt(0).toUpperCase();
  }
}

// Logout event
logoutButton.addEventListener('click', () => {
  // Notify server about logout
  if (userData) {
    socket.emit('user logout', userData);
  }

  // Clear user data and redirect
  localStorage.removeItem('user');
  window.location.href = '/login.html';
});

// Function to show custom alert
function showAlert(message, type = 'error', duration = 3000) {
  const alertElement = document.getElementById('search-alert');
  alertElement.textContent = message;
  alertElement.className = `alert alert-${type}`;

  // Show the alert
  alertElement.classList.remove('hidden');

  // Auto-hide after duration
  setTimeout(() => {
    alertElement.style.animation = 'fadeOut 0.3s ease-in-out';
    setTimeout(() => {
      alertElement.classList.add('hidden');
      alertElement.style.animation = '';
    }, 300);
  }, duration);
}

// Search for friend
searchButton.addEventListener('click', () => {
  const friendName = searchFriendInput.value.trim();
  if (friendName === '') {
    showAlert('Please enter a friend\'s username');
    searchFriendInput.focus();
    return;
  }

  // Check if searching for self
  if (friendName === user) {
    friendNameLabel.textContent = '';
    showAlert('You cannot chat with yourself', 'warning');
    return;
  }

  socket.emit('search friend', { userName: friendName, isExplicitSearch: true });
  friendNameLabel.textContent = 'Searching...';

  // Set a timeout to clear the "Searching..." message if no response is received
  setTimeout(() => {
    if (friendNameLabel.textContent === 'Searching...') {
      friendNameLabel.textContent = '';
      showAlert('Search timed out. Please try again.', 'warning');
    }
  }, 5000); // 5 seconds timeout
});

// Handle friend search results
socket.on('search friend', (friendData) => {
  if (friendData) {
    console.log('Friend found:', friendData);

    // Skip if this is the current user
    if (friendData.userName === user) {
      console.log('Skipping self from search results:', friendData.userName);
      friendNameLabel.textContent = '';

      // Only show alert for explicit searches
      if (friendData.isExplicitSearch) {
        showAlert('You cannot chat with yourself', 'warning');
      }
      return;
    }

    // Only update UI for explicit searches
    if (friendData.isExplicitSearch) {
      friendNameLabel.textContent = `Found: ${friendData.nickName}`;
      // Show success message only for explicit searches
      showAlert(`Found user: ${friendData.nickName}`, 'success');
    }

    // Add to contacts if not already there
    if (!contacts[friendData.userName]) {
      addContactToList(friendData);
    }
  } else {
    // Only update UI for explicit searches (null result means it was a search)
    friendNameLabel.textContent = '';
    showAlert('No user found with that username', 'warning');
  }
});

// Add contact to the sidebar list
function addContactToList(friendData) {
  // Skip if this is the current user
  if (friendData.userName === user) {
    console.log('Skipping self from contacts list:', friendData.userName);
    return;
  }

  // Store contact data
  contacts[friendData.userName] = friendData;

  // Create contact element
  const contactItem = document.createElement('div');
  contactItem.className = 'contact-item';
  contactItem.dataset.username = friendData.userName;
  contactItem.id = `contact-${friendData.userName}`; // Add ID for easy reference

  const contactAvatar = document.createElement('div');
  contactAvatar.className = 'contact-avatar';

  // Check if user has a profile picture
  if (friendData.profilePicture) {
    const avatarImg = document.createElement('img');
    avatarImg.src = friendData.profilePicture;
    avatarImg.alt = friendData.nickName;
    contactAvatar.appendChild(avatarImg);
  } else {
    // Fallback to text avatar
    contactAvatar.textContent = friendData.nickName.charAt(0).toUpperCase();
  }

  const contactInfo = document.createElement('div');
  contactInfo.className = 'contact-info';

  const contactName = document.createElement('div');
  contactName.className = 'contact-name';
  contactName.textContent = friendData.nickName;

  contactInfo.appendChild(contactName);
  contactItem.appendChild(contactAvatar);
  contactItem.appendChild(contactInfo);

  // Add unread message counter if there are unread messages
  if (unreadMessages[friendData.userName] && unreadMessages[friendData.userName] > 0) {
    const unreadCounter = document.createElement('div');
    unreadCounter.className = 'unread-counter';
    unreadCounter.textContent = unreadMessages[friendData.userName] > 99 ? '99+' : unreadMessages[friendData.userName];
    unreadCounter.id = `unread-${friendData.userName}`;
    contactItem.appendChild(unreadCounter);
  }

  // Add click event to open chat
  contactItem.addEventListener('click', () => {
    // Reset unread counter when opening chat
    unreadMessages[friendData.userName] = 0;
    updateUnreadCounter(friendData.userName);
    openChat(friendData);
  });

  contactsList.appendChild(contactItem);
}

// Open chat with a contact
function openChat(friendData) {
  currentChat = friendData;

  // Update UI
  welcomeScreen.classList.add('hidden');
  chatArea.classList.remove('hidden');

  // Set chat header
  currentChatName.textContent = friendData.nickName;
  const chatHeaderAvatar = document.querySelector('.chat-header-avatar');
  chatHeaderAvatar.innerHTML = ''; // Clear previous content

  // Check if user has a profile picture
  if (friendData.profilePicture) {
    const avatarImg = document.createElement('img');
    avatarImg.src = friendData.profilePicture;
    avatarImg.alt = friendData.nickName;
    chatHeaderAvatar.appendChild(avatarImg);
  } else {
    // Fallback to text avatar
    chatHeaderAvatar.textContent = friendData.nickName.charAt(0).toUpperCase();
  }

  // Clear previous messages
  chatMessages.innerHTML = '';

  // Load conversation history
  if (user && friendData.userName) {
    socket.emit('get conversation', {
      user1: user,
      user2: friendData.userName
    });
  }
}

// Close chat
chatClose.addEventListener('click', () => {
  chatArea.classList.add('hidden');
  welcomeScreen.classList.remove('hidden');
  currentChat = null;
});

// Send message
sendMessageButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

function sendMessage() {
  if (!currentChat) return;

  const messageText = messageInput.value.trim();
  if (messageText === '') return;

  // Send message to server
  socket.emit('chat message', {
    msg: messageText,
    friendName: currentChat.userName,
    sendBy: user
  });

  // Add message to UI
  addMessageToChat(messageText, 'sent');

  // Clear input
  messageInput.value = '';
}

// Receive messages
socket.on('chat message', (chatData) => {
  console.log('Received message:', chatData);

  // If chat with sender is not open or not the current focus, increment unread counter
  if (!currentChat || currentChat.userName !== chatData.sendBy) {
    // Increment unread counter
    if (!unreadMessages[chatData.sendBy]) {
      unreadMessages[chatData.sendBy] = 0;
    }
    unreadMessages[chatData.sendBy]++;

    // Update the UI counter
    updateUnreadCounter(chatData.sendBy);

    // Find contact data
    const friendData = contacts[chatData.sendBy];
    if (friendData) {
      // Don't automatically open chat, just update the counter
      // openChat(friendData);
    } else {
      // If contact not in list, request their data
      socket.emit('search friend', { userName: chatData.sendBy, isExplicitSearch: false });
    }
  }

  // Add message to UI
  addMessageToChat(chatData.msg, 'received');
});

// Add message to chat UI
function addMessageToChat(text, type) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message message-${type}`;
  messageDiv.textContent = text;

  chatMessages.appendChild(messageDiv);

  // Scroll to bottom
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Update unread message counter for a contact
function updateUnreadCounter(userName) {
  const contactElement = document.getElementById(`contact-${userName}`);
  if (!contactElement) return;

  // Remove existing counter if any
  const existingCounter = document.getElementById(`unread-${userName}`);
  if (existingCounter) {
    existingCounter.remove();
  }

  // Add new counter if there are unread messages
  if (unreadMessages[userName] && unreadMessages[userName] > 0) {
    const unreadCounter = document.createElement('div');
    unreadCounter.className = 'unread-counter';
    unreadCounter.textContent = unreadMessages[userName] > 99 ? '99+' : unreadMessages[userName];
    unreadCounter.id = `unread-${userName}`;
    contactElement.appendChild(unreadCounter);
  }
}

// Connection events
socket.on('connect', () => {
  console.log('Connected to server');

  // If user is logged in, connect to socket with user data
  if (userData) {
    // Clear any existing contacts and chats
    contactsList.innerHTML = '';
    chatMessages.innerHTML = '';
    contacts = {};
    unreadMessages = {}; // Reset unread messages
    currentChat = null;

    // Connect to socket with user data
    socket.emit('user connected', userData);

    // Load user conversations
    socket.emit('get user conversations', userData.userName);
  }
});

// Receive conversation history
socket.on('conversation history', (messages) => {
  console.log('Received conversation history:', messages);

  // Clear chat messages first
  chatMessages.innerHTML = '';

  // Add each message to the UI
  messages.forEach(msg => {
    const isSent = msg.sender === user;
    addMessageToChat(msg.message, isSent ? 'sent' : 'received');
  });
});

// Receive user conversations list
socket.on('user conversations', (conversations) => {
  console.log('Received user conversations:', conversations);

  // Clear contacts list first
  contactsList.innerHTML = '';

  // Add each conversation to the contacts list
  conversations.forEach(conv => {
    if (conv.contact && conv.lastMessage) {
      // Request user data to display in contacts list
      socket.emit('search friend', { userName: conv.contact, isExplicitSearch: false });
    }
  });
});

// User updated event
socket.on('user updated', (nickName) => {
  console.log('User updated:', nickName);
  if (!nickName) {
    const newNickName = prompt('Enter your display name:');
    if (newNickName) {
      user = userNameInput.value;
      socket.emit('update user', {
        nickName: newNickName,
        userName: userNameInput.value
      });
    }
  } else {
    user = userNameInput.value;
    userNickNameLabel.textContent = nickName;

    // Update UI to show logged in state
    userNameInput.disabled = true;
    submitButton.disabled = true;

    // Load user conversations
    socket.emit('get user conversations', user);
  }
});