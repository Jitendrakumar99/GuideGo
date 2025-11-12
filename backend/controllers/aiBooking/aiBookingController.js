const Room = require('../../models/roomModel');
const Vehicle = require('../../models/vehicleModel');

// Search tourist places using Google Places API
const searchPlaces = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ message: 'Query parameter is required' });
    }

    // Google Places API call
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: 'Google Places API key not configured' });
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&type=tourist_attraction&key=${apiKey}`
    );

    const data = await response.json();
    
    if (data.status === 'OK') {
      res.json(data.results);
    } else {
      res.status(400).json({ message: `Places API error: ${data.status}` });
    }
  } catch (error) {
    console.error('Error searching places:', error);
    res.status(500).json({ message: 'Failed to search places' });
  }
};

// Search rooms by location
const searchRoomsByLocation = async (req, res) => {
  try {
    const { lat, lng, radius = 50 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const searchRadius = parseFloat(radius);

    // Find rooms within the specified radius
    const rooms = await Room.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: searchRadius * 1000 // Convert km to meters
        }
      },
      status: 'published'
    }).populate('owner', 'name email phone');

    res.json(rooms);
  } catch (error) {
    console.error('Error searching rooms by location:', error);
    res.status(500).json({ message: 'Failed to search rooms' });
  }
};

// Search vehicles by location
const searchVehiclesByLocation = async (req, res) => {
  try {
    const { lat, lng, radius = 50 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const searchRadius = parseFloat(radius);

    // Find vehicles within the specified radius
    const vehicles = await Vehicle.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: searchRadius * 1000 // Convert km to meters
        }
      },
      status: 'published'
    }).populate('owner', 'name email phone');

    res.json(vehicles);
  } catch (error) {
    console.error('Error searching vehicles by location:', error);
    res.status(500).json({ message: 'Failed to search vehicles' });
  }
};

module.exports = {
  searchPlaces,
  searchRoomsByLocation,
  searchVehiclesByLocation
}; 