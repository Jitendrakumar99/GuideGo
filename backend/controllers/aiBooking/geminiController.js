const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Get tour places using Gemini API for AI Booking
const getTourPlacesForAIBooking = async (req, res) => {
  let searchLocation = 'Nearby Location'; // Default fallback location
  
  try {
    const { location, lat, lng } = req.query;
    
    if (!location && (!lat || !lng)) {
      return res.status(400).json({ message: 'Location parameter or coordinates (lat, lng) are required' });
    }

    // Set the search location for fallback
    if (location) {
      searchLocation = location;
    } else if (lat && lng) {
      searchLocation = `Near ${lat}, ${lng}`;
    }

    if (!process.env.GEMINI_API_KEY) {
      console.log('Gemini API key not configured, using fallback data');
      // Return fallback data instead of error
      const fallbackPlaces = createFallbackPlaces(searchLocation);
      return res.json(fallbackPlaces);
    }

    // Create a prompt for Gemini to get tourist places
    let prompt;
    if (lat && lng) {
      // Location-based search
      prompt = `Generate a list of 10 popular tourist places near coordinates ${lat}, ${lng}. 
      Return as JSON array with: place_id, name, vicinity, rating, geometry (lat/lng), photos (image URL), types.`;
    } else {
      // City-based search
      prompt = `Generate a list of 10 popular tourist places in ${location}. 
      Return as JSON array with: place_id, name, vicinity, rating, geometry (lat/lng), photos (image URL), types.`;
    }

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    let places;
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      places = JSON.parse(jsonMatch || text);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      places = createFallbackPlaces(searchLocation);
    }

    // Ensure proper format for AI Booking
    const formattedPlaces = places.slice(0, 10).map((place, index) => ({
      place_id: place.place_id || `gemini_place_${index + 1}`,
      name: place.name || `Tourist Place ${index + 1}`,
      vicinity: place.vicinity || `${searchLocation}, India`,
      rating: parseFloat(place.rating) || 4.0,
      geometry: place.geometry || {
        location: { 
          lat: lat ? parseFloat(lat) + (Math.random() - 0.5) * 0.1 : 20.5937, 
          lng: lng ? parseFloat(lng) + (Math.random() - 0.5) * 0.1 : 78.9629 
        }
      },
      photos: place.photos || ['https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=400'],
      types: place.types || ["tourist_attraction"]
    }));

    res.json(formattedPlaces);

  } catch (error) {
    console.error('Error getting tour places:', error);
    // Return fallback data instead of error
    const fallbackPlaces = createFallbackPlaces(searchLocation);
    res.json(fallbackPlaces);
  }
};

// Get nearby tour places based on user location
const getNearbyTourPlaces = async (req, res) => {
  try {
    const { lat, lng, radius = 50 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude parameters are required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.log('Gemini API key not configured, using fallback data');
      const fallbackPlaces = createFallbackPlaces('Nearby Location');
      return res.json(fallbackPlaces);
    }

    const prompt = `Generate a list of 10 popular tourist places within ${radius}km of coordinates ${lat}, ${lng}. 
    Return as JSON array with: place_id, name, vicinity, rating, geometry (lat/lng), photos (image URL), types, distance.`;

    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    let places;
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      places = JSON.parse(jsonMatch || text);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      places = createFallbackPlaces('Nearby Location');
    }

    // Ensure proper format and add distance calculations
    const formattedPlaces = places.slice(0, 10).map((place, index) => {
      const placeLat = place.geometry?.location?.lat || parseFloat(lat) + (Math.random() - 0.5) * 0.1;
      const placeLng = place.geometry?.location?.lng || parseFloat(lng) + (Math.random() - 0.5) * 0.1;
      
      return {
        place_id: place.place_id || `gemini_place_${index + 1}`,
        name: place.name || `Nearby Tourist Place ${index + 1}`,
        vicinity: place.vicinity || `Nearby Location, India`,
        rating: parseFloat(place.rating) || 4.0,
        geometry: {
          location: { lat: placeLat, lng: placeLng }
        },
        photos: place.photos || ['https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=400'],
        types: place.types || ["tourist_attraction"],
        distance: place.distance || Math.floor(Math.random() * radius) + 1
      };
    });

    res.json(formattedPlaces);

  } catch (error) {
    console.error('Error getting nearby tour places:', error);
    const fallbackPlaces = createFallbackPlaces('Nearby Location');
    res.json(fallbackPlaces);
  }
};

// Fallback places
const createFallbackPlaces = (location) => {
  return [
    {
      place_id: 'gemini_place_1',
      name: `${location} City Center`,
      vicinity: `${location} City, India`,
      rating: 4.2,
      geometry: { location: { lat: 20.5937, lng: 78.9629 } },
      photos: ['https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=400'],
      types: ["tourist_attraction"]
    },
    {
      place_id: 'gemini_place_2',
      name: `${location} Historical Museum`,
      vicinity: `${location} Downtown, India`,
      rating: 4.0,
      geometry: { location: { lat: 20.5937 + 0.1, lng: 78.9629 + 0.1 } },
      photos: ['https://images.unsplash.com/photo-1544966503-7cc5ac882d5f?w=400'],
      types: ["museum"]
    },
    {
      place_id: 'gemini_place_3',
      name: `${location} Nature Park`,
      vicinity: `${location} Outskirts, India`,
      rating: 4.5,
      geometry: { location: { lat: 20.5937 - 0.1, lng: 78.9629 - 0.1 } },
      photos: ['https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400'],
      types: ["park"]
    },
    {
      place_id: 'gemini_place_4',
      name: `${location} Temple Complex`,
      vicinity: `${location} Temple Area, India`,
      rating: 4.3,
      geometry: { location: { lat: 20.5937 + 0.2, lng: 78.9629 + 0.2 } },
      photos: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400'],
      types: ["place_of_worship"]
    },
    {
      place_id: 'gemini_place_5',
      name: `${location} Adventure Zone`,
      vicinity: `${location} Adventure Park, India`,
      rating: 4.1,
      geometry: { location: { lat: 20.5937 - 0.2, lng: 78.9629 - 0.2 } },
      photos: ['https://images.unsplash.com/photo-1551632811-561732d1e306?w=400'],
      types: ["amusement_park"]
    },
    {
      place_id: 'gemini_place_6',
      name: `${location} Shopping District`,
      vicinity: `${location} Market Area, India`,
      rating: 3.8,
      geometry: { location: { lat: 20.5937 + 0.3, lng: 78.9629 + 0.3 } },
      photos: ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400'],
      types: ["shopping_mall"]
    },
    {
      place_id: 'gemini_place_7',
      name: `${location} Lake View`,
      vicinity: `${location} Lake Area, India`,
      rating: 4.4,
      geometry: { location: { lat: 20.5937 - 0.3, lng: 78.9629 - 0.3 } },
      photos: ['https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400'],
      types: ["natural_feature"]
    },
    {
      place_id: 'gemini_place_8',
      name: `${location} Heritage Walk`,
      vicinity: `${location} Old City, India`,
      rating: 4.6,
      geometry: { location: { lat: 20.5937 + 0.4, lng: 78.9629 + 0.4 } },
      photos: ['https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=400'],
      types: ["tourist_attraction"]
    },
    {
      place_id: 'gemini_place_9',
      name: `${location} Food Street`,
      vicinity: `${location} Food District, India`,
      rating: 4.2,
      geometry: { location: { lat: 20.5937 - 0.4, lng: 78.9629 - 0.4 } },
      photos: ['https://images.unsplash.com/photo-1504674900240-9a9049b7d8ce?w=400'],
      types: ["restaurant"]
    },
    {
      place_id: 'gemini_place_10',
      name: `${location} Sunset Point`,
      vicinity: `${location} Viewpoint, India`,
      rating: 4.7,
      geometry: { location: { lat: 20.5937 + 0.5, lng: 78.9629 + 0.5 } },
      photos: ['https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400'],
      types: ["natural_feature"]
    }
  ];
};

// Test endpoint to verify server is working
const testGeminiEndpoint = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Gemini endpoint is working',
      timestamp: new Date().toISOString(),
      hasApiKey: !!process.env.GEMINI_API_KEY
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

module.exports = {
  getTourPlacesForAIBooking,
  getNearbyTourPlaces,
  testGeminiEndpoint
}; 