# AI Booking Feature Setup Guide

## Overview
The AI Booking feature allows users to search for tourist places using Google Places API and find available rooms and vehicles near those locations.

## Project Structure

```
backend/
├── controllers/
│   └── aiBooking/
│       └── aiBookingController.js    # AI booking logic
├── routes/
│   └── MainRoutes.js                 # Route definitions
└── models/
    ├── roomModel.js                  # Room schema with location
    └── vehicleModel.js               # Vehicle schema with location
```

## Required Environment Variables

Add the following to your `.env` file:

```env
# Google Places API (Required for AI Booking)
GOOGLE_MAPS_API_KEY=your_google_places_api_key_here
```

## Getting Google Places API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the "Places API" service
4. Go to "Credentials" and create an API key
5. Restrict the API key to only the Places API for security
6. Copy the API key and add it to your `.env` file

## Features

### 1. Tourist Place Search
- Users can type any destination (e.g., "Taj Mahal", "Mumbai", "Goa beaches")
- The app searches for tourist attractions using Google Places API
- Results include place name, address, and rating

### 2. Location-Based Room Search
- After selecting a tourist place, the app searches for available rooms
- Uses geospatial queries to find rooms within 50km radius
- Shows room details, pricing, and images

### 3. Location-Based Vehicle Search
- Similarly searches for available vehicles near the selected location
- Shows vehicle details, pricing, and images

### 4. Direct Booking
- Users can book rooms or vehicles directly from the chat interface
- Booking confirmation is sent via chat

## API Endpoints

### Places Search
```
GET /places/search?query=destination_name
```

### Room Search by Location
```
GET /rooms/search?lat=latitude&lng=longitude&radius=50
```

### Vehicle Search by Location
```
GET /vehicles/search?lat=latitude&lng=longitude&radius=50
```

## Controller Functions

### `searchPlaces(req, res)`
- Searches for tourist places using Google Places API
- Parameters: `query` (string)
- Returns: Array of place objects with name, vicinity, rating, and coordinates

### `searchRoomsByLocation(req, res)`
- Searches for rooms within specified radius of coordinates
- Parameters: `lat`, `lng`, `radius` (optional, default 50km)
- Returns: Array of room objects with owner details

### `searchVehiclesByLocation(req, res)`
- Searches for vehicles within specified radius of coordinates
- Parameters: `lat`, `lng`, `radius` (optional, default 50km)
- Returns: Array of vehicle objects with owner details

## Database Requirements

Make sure your Room and Vehicle models have a `location` field with GeoJSON Point type:

```javascript
location: {
  type: {
    type: String,
    enum: ['Point'],
    required: true
  },
  coordinates: {
    type: [Number],
    required: true
  }
}
```

And create a geospatial index:

```javascript
roomSchema.index({ location: '2dsphere' });
vehicleSchema.index({ location: '2dsphere' });
```

## Usage

1. Open the app and go to the drawer menu
2. Tap on "AI Booking"
3. Type a destination (e.g., "Taj Mahal")
4. Select a tourist place from the results
5. Browse available rooms and vehicles
6. Tap "Book" to make a reservation

## Troubleshooting

### API Key Issues
- Make sure the Google Places API is enabled in your Google Cloud Console
- Verify the API key is correct and not restricted too heavily
- Check that billing is enabled for your Google Cloud project

### No Results
- Try different search terms
- Check if there are rooms/vehicles with location data in your database
- Verify the geospatial indexes are created

### Location Search Not Working
- Ensure your Room and Vehicle documents have proper location coordinates
- Check that the coordinates are in [longitude, latitude] format
- Verify the 2dsphere index is created on the location field

## Code Organization

The AI booking functionality is organized following the MVC pattern:

- **Routes** (`MainRoutes.js`): Define API endpoints and middleware
- **Controllers** (`aiBookingController.js`): Handle business logic and API calls
- **Models** (`roomModel.js`, `vehicleModel.js`): Define data structure and queries

This separation makes the code more maintainable and testable. 