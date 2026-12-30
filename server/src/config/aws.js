const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const uploadToLocal = async (file, bucket, key) => {
  // Create subdirectories if needed (e.g., 'listings/' from key)
  const relativeDir = path.dirname(key);
  const fullDir = path.join(uploadsDir, relativeDir);
  
  if (!fs.existsSync(fullDir)) {
    fs.mkdirSync(fullDir, { recursive: true });
  }
  
  const filePath = path.join(uploadsDir, key);
  
  // Write file to disk
  fs.writeFileSync(filePath, file.buffer);
  
  // Return S3-compatible response with full URL
  const serverUrl = process.env.SERVER_URL || 'http://localhost:5000';
  return {
    Location: `${serverUrl}/uploads/${key}`,
    key: key,
    bucket: bucket
  };
};

module.exports = { uploadToLocal };
