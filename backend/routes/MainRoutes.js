const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadImage, uploadMultipleImages } = require('../controllers/upload/imageUploadController');
const bookingRead = require('../controllers/read/bookingRead');
const bookingUpdate = require('../controllers/update/bookingUpdate');
const Booking = require('../models/bookingModel');
const User = require('../models/userModel');
const otpAuthController = require('../controllers/auth/otpAuthController');
// Import all controllers
// User Controllers
const { createUser } = require('../controllers/insert/userInsert');
const { getAllUsers, getUserById, getCurrentUser, getUserEarnings, getUserEarningsHistory, getAllCounts } = require('../controllers/read/userRead');
const { updateUser, updateCurrentUser, changePassword } = require('../controllers/update/userUpdate');
const { deleteUser } = require('../controllers/delete/userDelete');

// Auth Controller
const { login } = require('../controllers/auth/authController');

// Room Controllers
const { createRoom, addRoomRating } = require('../controllers/insert/roomInsert');
const { getAllRooms, getRoomById } = require('../controllers/read/roomRead');
const { updateRoom } = require('../controllers/update/roomUpdate');
const { deleteRoom } = require('../controllers/delete/roomDelete');

// Vehicle Controllers
const { createVehicle, addVehicleRating } = require('../controllers/insert/vehicleInsert');
const { getAllVehicles, getVehicleById } = require('../controllers/read/vehicleRead');
const { updateVehicle } = require('../controllers/update/vehicleUpdate');
const { deleteVehicle } = require('../controllers/delete/vehicleDelete');

// Guide Controllers
const { createGuide, addGuideRating } = require('../controllers/insert/guideInsert');
const { getAllGuides, getGuideById } = require('../controllers/read/guideRead');
const { updateGuide } = require('../controllers/update/guideUpdate');
const { deleteGuide } = require('../controllers/delete/guideDelete');

// Import admin controllers
const { createAdminRoom } = require('../controllers/insert/adminRoomInsert');
const { createAdminVehicle } = require('../controllers/insert/adminVehicleInsert');
const { getAllAdminRooms, getAdminRoomById } = require('../controllers/read/adminRoomRead');
const { getAllAdminVehicles, getAdminVehicleById } = require('../controllers/read/adminVehicleRead');
const { updateAdminRoom } = require('../controllers/update/adminRoomUpdate');
const { updateAdminVehicle } = require('../controllers/update/adminVehicleUpdate');
const { deleteAdminRoom } = require('../controllers/delete/adminRoomDelete');
const { deleteAdminVehicle } = require('../controllers/delete/adminVehicleDelete');

// Booking Controllers
const { createBooking } = require('../controllers/insert/bookingInsert');

// Import AI Booking Controller
const { searchPlaces, searchRoomsByLocation, searchVehiclesByLocation } = require('../controllers/aiBooking/aiBookingController');

// Import Gemini AI Controller
const { getTourPlacesForAIBooking, getNearbyTourPlaces, testGeminiEndpoint } = require('../controllers/aiBooking/geminiController');

// ==================== User Routes ====================
router.post('/users', createUser);      
router.get('/users', auth, getAllUsers);     
router.get('/users/me', auth, getCurrentUser);
router.get('/users/me/earnings', auth, getUserEarnings);
router.get('/users/me/earnings/history', auth, getUserEarningsHistory);
router.get('/stats/counts', getAllCounts);

// Notification routes
router.get('/users/me/notifications', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.notifications || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/users/me/notifications/:notificationId/read', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const notification = user.notifications.id(req.params.notificationId);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    notification.read = true;
    await user.save();
    
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/users/me', auth, updateCurrentUser);
router.put('/users/me/password', auth, changePassword);
router.get('/users/:id', auth, getUserById);          
router.put('/users/:id', auth, updateUser);      
router.delete('/users/:id', auth, deleteUser);       

// ==================== Room Routes ====================
router.post('/rooms', auth, createRoom);              
router.get('/rooms', getAllRooms);                   
router.get('/rooms/:id', getRoomById);               
router.put('/rooms/:id', auth, updateRoom);    
router.delete('/rooms/:id', auth, deleteRoom);

// ==================== AI Booking Routes ====================
router.get('/places/search', auth, searchPlaces);
router.get('/rooms/search', auth, searchRoomsByLocation);
router.get('/vehicles/search', auth, searchVehiclesByLocation);

// ==================== Vehicle Routes ====================
router.post('/vehicles', auth, createVehicle);        
router.get('/vehicles', getAllVehicles);              
router.get('/vehicles/:id', getVehicleById);          
router.put('/vehicles/:id', auth, updateVehicle);   
router.delete('/vehicles/:id', auth, deleteVehicle);

// ==================== Booking Routes ====================
router.post('/bookings', auth, createBooking);
router.get('/bookings/all', auth, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .sort({ createdAt: -1 })
      .populate('listing', 'title images pricePerNight pricePerDay')
      .populate('owner', 'name email phone')
      .populate('booker', 'name email phone');
    res.json(bookings);
  } catch (error) {
    console.error('Error fetching all bookings:', error);
    res.status(500).json({ message: 'Failed to fetch bookings' });
  }
});
router.get('/bookings/user', auth, bookingRead.getUserBookings);
router.get('/bookings/owner', auth, bookingRead.getOwnerBookings);
router.get('/bookings/:id', auth, bookingRead.getBookingById);
router.patch('/bookings/:id/status', auth, bookingUpdate.updateBookingStatus);
router.post('/bookings/:id/cancel', auth, bookingUpdate.cancelBooking);

// ==================== Guide Routes ===================
router.post('/guides', auth, createGuide);            
router.get('/guides', getAllGuides);                  
router.get('/guides/:id', getGuideById);              
router.put('/guides/:id', auth, updateGuide);   
router.delete('/guides/:id', auth, deleteGuide);

// ==================== Admin Routes ====================
// Admin Room Routes
router.post('/admin/rooms', auth, createAdminRoom);
router.get('/admin/rooms', auth, getAllAdminRooms);
router.get('/admin/rooms/:id', auth, getAdminRoomById);
router.put('/admin/rooms/:id', auth, updateAdminRoom);
router.delete('/admin/rooms/:id', auth, deleteAdminRoom);

// Admin Vehicle Routes
router.post('/admin/vehicles', auth, createAdminVehicle);
router.get('/admin/vehicles', auth, getAllAdminVehicles);
router.get('/admin/vehicles/:id', auth, getAdminVehicleById);
router.put('/admin/vehicles/:id', auth, updateAdminVehicle);
router.delete('/admin/vehicles/:id', auth, deleteAdminVehicle);

// ==================== Auth Routes ====================
router.post('/auth/login', login);  
router.post('/auth/request-otp', otpAuthController.requestOtp);
router.post('/auth/verify-otp', otpAuthController.verifyOtp);
router.post('/auth/complete-signup', otpAuthController.completeSignup);
router.post('/auth/request-password-reset-otp', otpAuthController.requestPasswordResetOtp);
router.post('/auth/verify-password-reset-otp', otpAuthController.verifyPasswordResetOtp);
router.post('/auth/reset-password', otpAuthController.resetPassword);

// ==================== Image Upload Routes ====================
router.post('/upload/image', auth, upload.single('image'), uploadImage);
router.post('/upload/images', auth, upload.array('images', 10), uploadMultipleImages);

// ==================== Rating Routes ====================
router.post('/rooms/:id/ratings', auth, addRoomRating);
router.post('/vehicles/:id/ratings', auth, addVehicleRating);
router.post('/guides/:id/ratings', auth, addGuideRating);

// ==================== Gemini AI Routes ====================
router.get('/gemini/test', testGeminiEndpoint);
router.get('/gemini/places', getTourPlacesForAIBooking);
router.get('/gemini/places/nearby', getNearbyTourPlaces);

module.exports = router;
