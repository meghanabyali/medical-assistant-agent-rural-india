const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
}

const src = String.raw`C:\Users\abhis\.gemini\antigravity\brain\19c5aeb2-430e-43db-8794-30564216d872\robot_avatar_1765473070168.png`;
const dest = path.join(dir, 'robot.png');

try {
    fs.copyFileSync(src, dest);
    console.log('Image copied successfully to ' + dest);
} catch (err) {
    console.error('Error copying image:', err);
}
