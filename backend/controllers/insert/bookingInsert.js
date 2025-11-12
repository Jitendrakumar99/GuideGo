const Booking = require('../../models/bookingModel');
const User = require('../../models/userModel');

// Create a new booking
exports.createBooking = async (req, res) => {
  try {
    const {
      bookingType,
      startDate,
      endDate,
      totalAmount,
      paymentMethod,
      booker,
      bookerName,
      bookerEmail,
      bookerPhone,
      listing,
      listingModel,
      listingTitle,
      listingPrice,
      owner,
      ownerName,
      numberOfGuests,
      pickupLocation,
      dropoffLocation,
      specialRequests
    } = req.body;

    // Validate core required fields
    const requiredFields = {
      bookingType: 'Booking type',
      startDate: 'Start date',
      endDate: 'End date',
      totalAmount: 'Total amount',
      paymentMethod: 'Payment method',
      booker: 'Booker ID',
      bookerName: 'Booker name',
      bookerEmail: 'Booker email',
      bookerPhone: 'Booker phone',
      listing: 'Listing ID',
      listingModel: 'Listing model',
      listingTitle: 'Listing title',
      listingPrice: 'Listing price',
      owner: 'Owner ID',
      ownerName: 'Owner name'
    };

    // Check for missing required fields
    const missingFields = Object.entries(requiredFields)
      .filter(([key]) => !req.body[key])
      .map(([_, label]) => label);

    if (missingFields.length > 0) {
      return res.status(400).json({ 
        message: 'Missing required fields', 
        missingFields 
      });
    }

    // Validate type-specific required fields
    if (bookingType === 'room' && !numberOfGuests) {
      return res.status(400).json({ 
        message: 'Missing required fields', 
        missingFields: ['Number of guests'] 
      });
    }

    if (bookingType === 'vehicle' && (!pickupLocation || !dropoffLocation)) {
      return res.status(400).json({ 
        message: 'Missing required fields', 
        missingFields: ['Pickup location', 'Dropoff location'] 
      });
    }

    // Create booking with required fields and optional fields
    const booking = new Booking({
      bookingType,
      status: 'pending',
      startDate,
      endDate,
      totalAmount,
      paymentStatus: 'pending',
      paymentMethod,
      booker,
      bookerName,
      bookerEmail,
      bookerPhone,
      bookerAddress: req.body.bookerAddress || '',
      listing,
      listingModel,
      listingTitle,
      listingPrice,
      listingImage: req.body.listingImage || '',
      owner,
      ownerName,
      ownerEmail: req.body.ownerEmail || '',
      ownerPhone: req.body.ownerPhone || '',
      specialRequests: specialRequests || '',
      numberOfGuests: bookingType === 'room' ? numberOfGuests : undefined,
      pickupLocation: bookingType === 'vehicle' ? pickupLocation : undefined,
      dropoffLocation: bookingType === 'vehicle' ? dropoffLocation : undefined
    });

    const savedBooking = await booking.save();

    // Create notification for the owner
    try {
      const owner = await User.findById(req.body.ownerId);
      if (owner) {
        owner.notifications.push({
          type: 'booking',
          title: 'New Booking Received',
          message: `You have received a new booking for ₹${totalAmount}`,
          read: false,
          createdAt: new Date()
        });
        await owner.save();
      }
    } catch (notificationError) {
      console.error('Error creating notification:', notificationError);
      // Don't fail the booking if notification fails
    }

    // Populate the booking with listing and user details
    const populatedBooking = await Booking.findById(savedBooking._id)
      .populate('listing', 'title images pricePerNight pricePerDay')
      .populate('owner', 'name email phone')
      .populate('booker', 'name email phone');

    res.status(201).json(populatedBooking);
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ 
      message: 'Failed to create booking', 
      error: error.message 
    });
  }
}; 