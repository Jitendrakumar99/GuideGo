# Gemini API Integration Setup Guide

## Overview
This guide explains how to integrate Google's Gemini AI API with the AI Booking feature to get tour places and display them in cards.

## Prerequisites
- Google Cloud Console account
- Node.js backend with the `@google/generative-ai` package installed

## Setup Steps

### 1. Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the generated API key

### 2. Configure Environment Variables

Add the following to your `.env` file:

```env
# Gemini AI API Key (Required for AI Booking)
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Install Dependencies

The `@google/generative-ai` package should already be installed. If not, run:

```bash
npm install @google/generative-ai
```

## Features

### AI-Powered Tour Place Discovery
- Users can search for any city or destination
- Gemini AI generates 10 relevant tourist places
- Each place includes:
  - Name and description
  - Category (Historical, Natural, Cultural, etc.)
  - Rating and price range
  - Best time to visit
  - Location details
  - Relevant image URL

### Integration with AI Booking
- Seamlessly integrated with existing AI Booking chat interface
- Falls back to demo data if API is unavailable
- Maintains the same user experience

## API Endpoints

### Get Tour Places
```
GET /gemini/places?location=city_name
```

**Response Format:**
```json
[
  {
    "place_id": "gemini_place_1",
    "name": "Taj Mahal",
    "vicinity": "Agra, Uttar Pradesh, India",
    "rating": 4.8,
    "geometry": {
      "location": {
        "lat": 27.1751,
        "lng": 78.0421
      }
    },
    "photos": ["https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400"],
    "types": ["tourist_attraction"]
  }
]
```

## Usage in AI Booking

1. User types a destination in the AI Booking chat
2. System calls Gemini API to get 10 tourist places
3. Places are displayed as cards in the chat interface
4. User can select a place to see nearby rooms and vehicles
5. Booking process continues as usual

## Error Handling

- If Gemini API fails, the system falls back to demo data
- Graceful degradation ensures the feature always works
- Error messages are user-friendly

## Security Considerations

- API key is stored in environment variables
- No authentication required for the Gemini endpoint (public feature)
- Rate limiting should be implemented in production

## Testing

Test the integration by:

1. Starting the backend server
2. Opening the AI Booking feature in the app
3. Typing a city name (e.g., "Mumbai", "Delhi", "Goa")
4. Verifying that 10 places are returned and displayed

## Troubleshooting

### API Key Issues
- Verify the API key is correct
- Check that the key has access to Gemini API
- Ensure the key is properly set in environment variables

### No Results
- Check the location parameter is valid
- Verify the API response format
- Check server logs for errors

### Performance Issues
- Consider implementing caching for popular destinations
- Monitor API usage and costs
- Implement rate limiting if needed

## Cost Considerations

- Gemini API has usage-based pricing
- Monitor your usage in Google AI Studio
- Consider implementing caching to reduce API calls
- Set up billing alerts to avoid unexpected charges 