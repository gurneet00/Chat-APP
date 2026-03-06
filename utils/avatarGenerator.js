const { getRandomAvatar } = require('react-nice-avatar');
const fs = require('fs');
const path = require('path');

/**
 * Generate a random avatar SVG based on a username
 * @param {string} username - Username to generate avatar for
 * @returns {string} - SVG string of the avatar
 */
function generateAvatar(username) {
    // Use username as seed for consistent avatar generation
    const seed = username.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    // Generate random avatar config with seed
    const config = getRandomAvatar(seed);
    
    // Convert config to SVG string
    const svgString = generateSVG(config);
    
    return svgString;
}

/**
 * Generate SVG string from avatar config
 * @param {Object} config - Avatar configuration
 * @returns {string} - SVG string
 */
function generateSVG(config) {
    // This is a simplified version - in a real app, you'd use the actual SVG generation
    // from react-nice-avatar, but for our purposes, we'll create a simple SVG
    
    const colors = {
        bgColor: config.bgColor || '#ffad08',
        faceColor: config.faceColor || '#f8d25c',
        hairColor: config.hairColor || '#8c5e58',
        shirtColor: config.shirtColor || '#9287ff'
    };
    
    // Create a simple SVG with the colors from the config
    return `<svg width="120" height="120" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <circle cx="60" cy="60" r="60" fill="${colors.bgColor}" />
        <circle cx="60" cy="50" r="30" fill="${colors.faceColor}" />
        <rect x="30" y="80" width="60" height="40" fill="${colors.shirtColor}" />
        <ellipse cx="60" cy="30" rx="25" ry="15" fill="${colors.hairColor}" />
    </svg>`;
}

/**
 * Save avatar as SVG file
 * @param {string} username - Username to generate avatar for
 * @returns {string} - Path to the saved avatar file
 */
function saveAvatarForUser(username) {
    const svgString = generateAvatar(username);
    const fileName = `${username}-${Date.now()}.svg`;
    const filePath = path.join(__dirname, '..', 'uploads', 'profiles', fileName);
    
    fs.writeFileSync(filePath, svgString);
    
    // Return the path relative to the server root
    return `/uploads/profiles/${fileName}`;
}

module.exports = {
    generateAvatar,
    saveAvatarForUser
};
