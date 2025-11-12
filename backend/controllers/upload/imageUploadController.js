const path = require('path');

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Construct the full URL for the uploaded file
    // const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = `uploads/${req.file.filename}`;
    
    res.status(200).json({
      message: 'File uploaded successfully',
      imagePath: imageUrl
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ message: 'Error uploading file' });
  }
};

exports.uploadMultipleImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    // Construct the full URLs for the uploaded files
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrls = req.files.map(file => `${baseUrl}/uploads/${file.filename}`);
    
    res.status(200).json({
      message: 'Files uploaded successfully',
      imagePaths: imageUrls
    });
  } catch (error) {
    console.error('Error uploading files:', error);
    res.status(500).json({ message: 'Error uploading files' });
  }
}; 