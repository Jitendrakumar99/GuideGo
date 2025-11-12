import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { searchPlacesWithGemini, searchNearbyPlaces, searchRoomsByLocation, searchVehiclesByLocation, createBooking, getAllRooms, getAllVehicles } from '../../utils/api';
import PlaceDetailScreen from './PlaceDetailScreen';
import MapView from 'react-native-maps';
import { Marker } from 'react-native-maps';

const { width } = Dimensions.get('window');

const AIBookingScreen = ({ navigation }) => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hello! I\'m your AI travel assistant. Where would you like to visit? I can help you find tourist places and book rooms or vehicles. You can also search for places near your current location!',
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [touristPlaces, setTouristPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [showPlaces, setShowPlaces] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showVehicles, setShowVehicles] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const scrollViewRef = useRef();
  const [demoMode, setDemoMode] = useState(false);
  const [selectedPlaceDetails, setSelectedPlaceDetails] = useState(null);
  const [showPlaceDetails, setShowPlaceDetails] = useState(false);

  // Get user location on component mount
  useEffect(() => {
    getUserLocation();
  }, []);

  const getUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Location permission denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });
    } catch (error) {
      console.log('Error getting location:', error);
    }
  };

  // Enhanced demo data for better testing
  const demoPlaces = [
    {
      place_id: 'demo1',
      name: 'Taj Mahal',
      vicinity: 'Agra, Uttar Pradesh, India',
      rating: 4.8,
      geometry: {
        location: { lat: 27.1751, lng: 78.0421 }
      },
      photos: ['https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400']
    },
    {
      place_id: 'demo2',
      name: 'Gateway of India',
      vicinity: 'Mumbai, Maharashtra, India',
      rating: 4.5,
      geometry: {
        location: { lat: 18.9217, lng: 72.8347 }
      },
      photos: ['https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400']
    },
    {
      place_id: 'demo3',
      name: 'Golden Temple',
      vicinity: 'Amritsar, Punjab, India',
      rating: 4.9,
      geometry: {
        location: { lat: 31.6200, lng: 74.8765 }
      },
      photos: ['https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=400']
    },
    {
      place_id: 'demo4',
      name: 'Red Fort',
      vicinity: 'Delhi, India',
      rating: 4.6,
      geometry: {
        location: { lat: 28.6562, lng: 77.2410 }
      },
      photos: ['https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400']
    }
  ];

  const addMessage = (text, type = 'user') => {
    const newMessage = {
      id: Date.now(),
      type,
      text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isTyping) return;

    const userMessage = inputText.trim();
    addMessage(userMessage, 'user');
    setInputText('');
    setIsTyping(true);
    setSearchLoading(true);

    try {
      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 1500));

      let places = [];
      let isNearbySearch = false;

      // Check if user wants nearby places
      if (userMessage.toLowerCase().includes('nearby') || 
          userMessage.toLowerCase().includes('near me') ||
          userMessage.toLowerCase().includes('current location') ||
          userMessage.toLowerCase().includes('my location')) {
        
        if (userLocation) {
      try {
            places = await searchNearbyPlaces(userLocation.latitude, userLocation.longitude);
            setDemoMode(false);
            isNearbySearch = true;
      } catch (error) {
            console.log('Nearby search failed:', error);
            setDemoMode(true);
            places = demoPlaces;
          }
        } else {
          addMessage('I need your location permission to find places near you. Please enable location access in your device settings.', 'bot');
          setIsTyping(false);
          setSearchLoading(false);
          return;
        }
      } else {
        // Regular city/destination search
        try {
          places = await searchPlacesWithGemini(userMessage);
          setDemoMode(false);
        } catch (error) {
          console.log('Gemini API failed, using demo mode:', error);
        setDemoMode(true);
        places = demoPlaces.filter(place => 
          place.name.toLowerCase().includes(userMessage.toLowerCase()) ||
          place.vicinity.toLowerCase().includes(userMessage.toLowerCase())
        );
        }
      }
      
      if (places && places.length > 0) {
        setTouristPlaces(places);
        setShowPlaces(true);
        setShowRooms(false);
        setShowVehicles(false);
        setSelectedPlace(null);

        let botResponse;
        if (isNearbySearch) {
          botResponse = demoMode 
            ? `I found ${places.length} tourist places near your current location. Please select one to see available rooms and vehicles nearby:`
            : `I found ${places.length} amazing tourist places near your location using AI! Please select one to see available rooms and vehicles nearby:`;
        } else {
          botResponse = demoMode 
          ? `I found ${places.length} tourist places matching "${userMessage}". Please select one to see available rooms and vehicles nearby:`
            : `I found ${places.length} amazing tourist places in ${userMessage} using AI! Please select one to see available rooms and vehicles nearby:`;
        }
        addMessage(botResponse, 'bot');
      } else {
        if (isNearbySearch) {
          addMessage(`I couldn't find any tourist places near your current location. Try searching for a specific city or destination.`, 'bot');
        } else {
          addMessage(`I couldn't find any tourist places for "${userMessage}". Try searching for popular destinations like "Mumbai", "Delhi", "Goa", "Agra", or "Jaipur". Or try "nearby" to find places near your current location.`, 'bot');
        }
        setDemoMode(true);
      }

    } catch (error) {
      console.error('Error in handleSendMessage:', error);
      addMessage('Sorry, I\'m having trouble processing your request. Please try again.', 'bot');
    } finally {
      setIsTyping(false);
      setSearchLoading(false);
    }
  };

  const handlePlaceSelect = async (place) => {
    console.log('handlePlaceSelect called with place:', JSON.stringify(place, null, 2));
    
    setSelectedPlace(place);
    setShowPlaces(false);
    setIsTyping(true);
    setSearchLoading(true);

    try {
      let rooms = [];
      let vehicles = [];

      if (demoMode) {
        // Use demo data with better matching
        rooms = [
          {
            _id: 'demo_room1',
            title: `Luxury Hotel near ${place.name}`,
            pricePerNight: Math.floor(Math.random() * 2000) + 1000,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=400'],
            rating: 4.5,
            amenities: ['WiFi', 'AC', 'Parking']
          },
          {
            _id: 'demo_room2',
            title: `Heritage Hotel near ${place.name}`,
            pricePerNight: Math.floor(Math.random() * 1500) + 800,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=400'],
            rating: 4.2,
            amenities: ['WiFi', 'Restaurant']
          },
          {
            _id: 'demo_room3',
            title: `Budget Hotel near ${place.name}`,
            pricePerNight: Math.floor(Math.random() * 800) + 500,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1590490360182-c33d57733427?w=400'],
            rating: 3.8,
            amenities: ['WiFi']
          }
        ];

        vehicles = [
          {
            _id: 'demo_vehicle1',
            title: 'Honda City',
            pricePerDay: Math.floor(Math.random() * 500) + 300,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400'],
            type: 'Sedan'
          },
          {
            _id: 'demo_vehicle2',
            title: 'Royal Enfield Classic',
            pricePerDay: Math.floor(Math.random() * 300) + 200,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'],
            type: 'Motorcycle'
          },
          {
            _id: 'demo_vehicle3',
            title: 'Toyota Innova',
            pricePerDay: Math.floor(Math.random() * 800) + 500,
            location: place.vicinity,
            images: ['https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400'],
            type: 'SUV'
          }
        ];
      } else {
        // Search for rooms and vehicles in the selected location
        try {
          // Check if place has valid coordinates
          if (place.geometry && place.geometry.location && 
              typeof place.geometry.location.lat === 'number' && 
              typeof place.geometry.location.lng === 'number') {
            
            console.log('Searching with coordinates:', place.geometry.location);
          [rooms, vehicles] = await Promise.all([
            searchRoomsByLocation(place.geometry.location.lat, place.geometry.location.lng),
            searchVehiclesByLocation(place.geometry.location.lat, place.geometry.location.lng)
          ]);
          } else {
            console.log('Invalid coordinates, using all available data');
            // Fallback to all available rooms and vehicles
            const [allRooms, allVehicles] = await Promise.all([
              getAllRooms(),
              getAllVehicles()
            ]);
            rooms = allRooms || [];
            vehicles = allVehicles || [];
          }
        } catch (error) {
          console.log('Location search failed, using all available data:', error);
          // Fallback to all available rooms and vehicles
          try {
          const [allRooms, allVehicles] = await Promise.all([
            getAllRooms(),
            getAllVehicles()
          ]);
          rooms = allRooms || [];
          vehicles = allVehicles || [];
          } catch (fallbackError) {
            console.log('Fallback also failed:', fallbackError);
            rooms = [];
            vehicles = [];
          }
        }
      }

      console.log('Setting rooms and vehicles:', { rooms: rooms?.length, vehicles: vehicles?.length });
      setAvailableRooms(rooms || []);
      setAvailableVehicles(vehicles || []);

      const totalItems = (rooms?.length || 0) + (vehicles?.length || 0);
      
      if (totalItems > 0) {
        const botResponse = demoMode 
          ? `Perfect! I found ${rooms?.length || 0} rooms and ${vehicles?.length || 0} vehicles available near ${place.name}. Here are your options:`
          : `Great choice! I found ${rooms?.length || 0} rooms and ${vehicles?.length || 0} vehicles available near ${place.name}. What would you like to book?`;
        addMessage(botResponse, 'bot');

        setShowRooms(rooms && rooms.length > 0);
        setShowVehicles(vehicles && vehicles.length > 0);
      } else {
        addMessage(`I couldn't find any available rooms or vehicles near ${place.name}. Try searching for a different location or check back later.`, 'bot');
      }

    } catch (error) {
      console.error('Error searching items by location:', error);
      addMessage('Sorry, I\'m having trouble finding available rooms and vehicles in this location. Please try again later.', 'bot');
    } finally {
      setIsTyping(false);
      setSearchLoading(false);
    }
  };

  const handleBooking = async (item, type) => {
    try {
      setLoading(true);
      
      if (demoMode) {
        // Demo booking - show success message and navigate to booking form
        addMessage(`Great! I've prepared your booking for the ${type}: ${item.title}. Let me take you to the booking form.`, 'bot');
        
        // Navigate to booking form with the selected item
        navigation.navigate('BookingForm', {
          listing: {
            ...item,
            _id: item._id,
            title: item.title,
            pricePerNight: item.pricePerNight,
            pricePerDay: item.pricePerDay,
            images: item.images,
            location: item.location,
            type: type === 'room' ? 'room' : 'vehicle'
          },
          listingType: type
        });
        
        // Reset the chat after navigation
        setTimeout(() => {
          setShowRooms(false);
          setShowVehicles(false);
          setSelectedPlace(null);
          setDemoMode(false);
        }, 1000);
        
        return;
      }
      
      // Real booking - create booking and navigate to form
      const bookingData = {
        itemId: item._id,
        itemType: type,
        location: selectedPlace.name,
        startDate: new Date(),
        endDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day from now
        totalAmount: type === 'room' ? item.pricePerNight : item.pricePerDay,
        listingImage: item.images && item.images.length > 0 ? item.images[0] : '',
      };

      await createBooking(bookingData);
      
      addMessage(`Excellent! Your ${type} booking has been confirmed. You'll receive a confirmation email shortly.`, 'bot');
      
      // Hide the booking options after successful booking
      setShowRooms(false);
      setShowVehicles(false);
      setSelectedPlace(null);

    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert('Booking Error', error.message || 'Failed to create booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }) => (
    <View style={[
      styles.messageContainer,
      item.type === 'user' ? styles.userMessage : styles.botMessage
    ]}>
      <Text style={[
        styles.messageText,
        item.type === 'user' ? styles.userMessageText : styles.botMessageText
      ]}>
        {item.text}
      </Text>
      <Text style={styles.timestamp}>
        {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </View>
  );

  const renderPlace = ({ item }) => {
    // Safely extract values to avoid React rendering errors
    const placeName = typeof item.name === 'string' ? item.name : 'Unknown Place';
    const placeVicinity = typeof item.vicinity === 'string' ? item.vicinity : 'Unknown Location';
    const placeRating = typeof item.rating === 'number' ? item.rating : null;
    const placeTypes = Array.isArray(item.types) ? item.types : [];
    
    const getPlaceType = () => {
      if (placeTypes.length === 0) return 'Tourist Spot';
      return placeTypes[0].replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };
    
    const placeTypeString = getPlaceType();
    
    const handlePlacePress = () => {
      console.log('Place pressed:', placeName);
      console.log('Place data:', item);
      
      // Show place details in the chat
      setSelectedPlaceDetails(item);
      setShowPlaceDetails(true);
      
      // Add a message to the chat about the selected place
      addMessage(`I've selected ${placeName} for you. Here are the details:`, 'bot');
      
      // Scroll to the bottom to show the details
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    };
    
    return (
    <TouchableOpacity
      style={styles.placeCard}
      onPress={handlePlacePress}
    >
        {item.photos && item.photos[0] ? (
        <Image 
          source={{ 
            uri: item.photos[0].photo_reference 
              ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${item.photos[0].photo_reference}&key=${GOOGLE_MAPS_API_KEY}`
              : item.photos[0]
          }} 
          style={styles.placeImage}
          resizeMode="cover"
        />
        ) : (
          <View style={[styles.placeImage, { backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="location" size={40} color="#ccc" />
          </View>
      )}
      <View style={styles.placeInfo}>
          <Text style={styles.placeName} numberOfLines={2}>{placeName}</Text>
          <Text style={styles.placeAddress} numberOfLines={2}>{placeVicinity}</Text>
          {placeRating && (
          <View style={styles.ratingContainer}>
              <Ionicons name="star" size={14} color="#FFD700" />
              <Text style={styles.rating}>{placeRating.toString()}</Text>
              <Text style={styles.ratingLabel}> • {placeTypeString}</Text>
          </View>
          )}
          <View style={styles.placeDetails}>
            <Text style={styles.placeDetailText}>📍 {placeVicinity}</Text>
            {placeTypes.length > 0 && (
              <Text style={styles.placeDetailText}>🏛️ {placeTypeString}</Text>
            )}
            {placeTypes.length > 1 && (
              <Text style={styles.placeDetailText}>🎯 Popular Destination</Text>
        )}
      </View>
        </View>
        <View style={styles.placeArrow}>
          <Ionicons name="chevron-forward" size={24} color="#007AFF" />
        </View>
    </TouchableOpacity>
  );
  };

  const renderRoom = ({ item }) => {
    // Safely extract values to avoid React rendering errors
    const title = typeof item.title === 'string' ? item.title : 'Unknown Room';
    const pricePerNight = typeof item.pricePerNight === 'number' ? item.pricePerNight : 0;
    const location = typeof item.location === 'string' ? item.location : 'Unknown Location';
    const rating = typeof item.rating === 'number' ? item.rating : null;
    const images = Array.isArray(item.images) ? item.images : [];
    
    return (
    <View style={styles.itemCard}>
      <Image
          source={images[0] ? { uri: images[0] } : require('../../../assets/photo/placeholder.png')}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemInfo}>
          <Text style={styles.itemTitle}>{title}</Text>
          <Text style={styles.itemPrice}>₹{pricePerNight}/night</Text>
          <Text style={styles.itemLocation}>{location}</Text>
          {rating && (
          <View style={styles.itemRating}>
            <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={styles.itemRatingText}>{rating.toString()}</Text>
          </View>
        )}
      </View>
      <TouchableOpacity
        style={styles.bookButton}
        onPress={() => handleBooking(item, 'room')}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.bookButtonText}>Book Now</Text>
        )}
      </TouchableOpacity>
    </View>
  );
  };

  const renderVehicle = ({ item }) => {
    // Safely extract values to avoid React rendering errors
    const title = typeof item.title === 'string' ? item.title : 'Unknown Vehicle';
    const pricePerDay = typeof item.pricePerDay === 'number' ? item.pricePerDay : 0;
    const location = typeof item.location === 'string' ? item.location : 'Unknown Location';
    const type = typeof item.type === 'string' ? item.type : 'Vehicle';
    const images = Array.isArray(item.images) ? item.images : [];
    
    return (
    <View style={styles.itemCard}>
      <Image
          source={images[0] ? { uri: images[0] } : require('../../../assets/photo/placeholder.png')}
        style={styles.itemImage}
        resizeMode="cover"
      />
      <View style={styles.itemInfo}>
          <Text style={styles.itemTitle}>{title}</Text>
          <Text style={styles.itemPrice}>₹{pricePerDay}/day</Text>
          <Text style={styles.itemLocation}>{location}</Text>
          {type && (
            <Text style={styles.itemType}>{type}</Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.bookButton}
        onPress={() => handleBooking(item, 'vehicle')}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.bookButtonText}>Book Now</Text>
        )}
      </TouchableOpacity>
    </View>
  );
  };

  const renderPlaceDetails = () => {
    console.log('renderPlaceDetails called');
    console.log('selectedPlaceDetails:', selectedPlaceDetails);
    console.log('showPlaceDetails:', showPlaceDetails);
    
    if (!selectedPlaceDetails) {
      console.log('No selectedPlaceDetails, returning null');
      return null;
    }

    const place = selectedPlaceDetails;
    const placeName = typeof place.name === 'string' ? place.name : 'Unknown Place';
    const placeVicinity = typeof place.vicinity === 'string' ? place.vicinity : 'Unknown Location';
    const placeRating = typeof place.rating === 'number' ? place.rating : null;
    const placeTypes = Array.isArray(place.types) ? place.types : [];
    const placeCoords = place?.geometry?.location && typeof place.geometry.location.lat === 'number' && typeof place.geometry.location.lng === 'number'
      ? {
          latitude: place.geometry.location.lat,
          longitude: place.geometry.location.lng,
        }
      : null;

    console.log('Place details to render:', {
      placeName,
      placeVicinity,
      placeRating,
      placeTypes,
      placeCoords,
      photos: place.photos
    });

    const getPlaceType = () => {
      if (placeTypes.length === 0) return 'Tourist Spot';
      return placeTypes[0].replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    return (
      <View style={styles.placeDetailsCard}>
        <View style={styles.placeDetailsHeader}>
          <Text style={styles.placeDetailsTitle}>{placeName}</Text>
          <TouchableOpacity 
            style={styles.closeButton}
            onPress={() => {
              console.log('Close button pressed');
              setShowPlaceDetails(false);
              setSelectedPlaceDetails(null);
            }}
          >
            <Ionicons name="close" size={20} color="#666" />
          </TouchableOpacity>
        </View>
        
        {place.photos && place.photos[0] ? (
          <Image 
            source={{ 
              uri: place.photos[0].photo_reference 
                ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${place.photos[0].photo_reference}&key=${GOOGLE_MAPS_API_KEY}`
                : place.photos[0]
            }} 
            style={styles.placeDetailsImage}
            resizeMode="cover"
            onError={(error) => console.log('Image loading error:', error)}
            onLoad={() => console.log('Image loaded successfully')}
          />
        ) : (
          <View style={[styles.placeDetailsImage, { backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="image" size={40} color="#ccc" />
            <Text style={{ color: '#ccc', marginTop: 8 }}>No image available</Text>
          </View>
        )}
        
        <View style={styles.placeDetailsInfo}>
          <View style={styles.placeInfoRow}>
            <Ionicons name="location" size={16} color="#007AFF" />
            <Text style={styles.placeInfoText}>{placeVicinity}</Text>
          </View>
          
          {placeRating && (
            <View style={styles.placeInfoRow}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={styles.placeInfoText}>{placeRating} Rating</Text>
            </View>
          )}
          
          {placeTypes.length > 0 && (
            <View style={styles.placeInfoRow}>
              <Ionicons name="information-circle" size={16} color="#007AFF" />
              <Text style={styles.placeInfoText}>{getPlaceType()}</Text>
            </View>
          )}
        </View>

        {placeCoords && (
          <View style={styles.mapSection}>
            <Text style={styles.mapTitle}>Location on Map</Text>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: placeCoords.latitude,
                  longitude: placeCoords.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                scrollEnabled={true}
                zoomEnabled={true}
                rotateEnabled={true}
                pitchEnabled={true}
              >
                <Marker
                  coordinate={placeCoords}
                  title={placeName}
                  description={placeVicinity}
                />
                {userLocation && (
                  <Marker
                    coordinate={userLocation}
                    title="Your Location"
                    pinColor="blue"
                  />
                )}
              </MapView>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Travel Assistant</Text>
        <TouchableOpacity 
          style={styles.testButton}
          onPress={() => {
            const testPlace = {
              place_id: 'test_place',
              name: 'Test Place',
              vicinity: 'Test Location',
              rating: 4.5,
              geometry: { location: { lat: 20.7937, lng: 79.1629 } },
              photos: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=400'],
              types: ['tourist_attraction']
            };
            console.log('Test button pressed');
            setSelectedPlaceDetails(testPlace);
            setShowPlaceDetails(true);
            addMessage('Test place details shown', 'bot');
          }}
        >
          <Ionicons name="bug" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.chatContainer}>
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={item => item.id.toString()}
          style={styles.messagesList}
          ref={scrollViewRef}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd()}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={showPlaceDetails ? renderPlaceDetails : null}
          contentContainerStyle={showPlaceDetails ? { paddingBottom: 20 } : {}}
          extraData={showPlaceDetails}
        />

        {isTyping && (
          <View style={styles.typingIndicator}>
            <Text style={styles.typingText}>AI is searching...</Text>
            <ActivityIndicator size="small" color="#007AFF" />
          </View>
        )}

        {searchLoading && (
          <View style={styles.searchIndicator}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.searchText}>Searching for places...</Text>
          </View>
        )}

        {showPlaces && touristPlaces.length > 0 && (
          <View style={styles.placesContainer}>
            <Text style={styles.sectionTitle}>📍 Tourist Places Found:</Text>
            <FlatList
              data={touristPlaces}
              renderItem={renderPlace}
              keyExtractor={(item, index) => {
                // Ensure we have a unique key
                if (item && item.place_id) {
                  return item.place_id.toString();
                }
                return `place_${index}`;
              }}
              style={styles.placesList}
              horizontal
              showsHorizontalScrollIndicator={false}
            />
          </View>
        )}

        {showRooms && availableRooms.length > 0 && (
          <View style={styles.itemsContainer}>
            <Text style={styles.sectionTitle}>🏨 Available Rooms:</Text>
            <FlatList
              data={availableRooms}
              renderItem={renderRoom}
              keyExtractor={item => item._id}
              style={styles.itemsList}
              horizontal
              showsHorizontalScrollIndicator={false}
            />
          </View>
        )}

        {showVehicles && availableVehicles.length > 0 && (
          <View style={styles.itemsContainer}>
            <Text style={styles.sectionTitle}>🚗 Available Vehicles:</Text>
            <FlatList
              data={availableVehicles}
              renderItem={renderVehicle}
              keyExtractor={item => item._id}
              style={styles.itemsList}
              horizontal
              showsHorizontalScrollIndicator={false}
            />
          </View>
        )}
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type your destination (e.g., Taj Mahal, Mumbai, Goa)..."
          placeholderTextColor="#999"
          multiline
          maxLength={200}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isTyping) && styles.sendButtonDisabled]}
          onPress={handleSendMessage}
          disabled={!inputText.trim() || isTyping}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {showPlaceDetails && renderPlaceDetails()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    elevation: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  chatContainer: {
    flex: 1,
    padding: 16,
  },
  messagesList: {
    flex: 1,
  },
  messageContainer: {
    marginBottom: 16,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 2,
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    elevation: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  botMessageText: {
    color: '#333',
  },
  timestamp: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
    textAlign: 'right',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  typingText: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  searchIndicator: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e1e5e9',
  },
  searchText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  placesContainer: {
    marginTop: 16,
  },
  itemsContainer: {
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  placesList: {
    maxHeight: 180,
  },
  itemsList: {
    maxHeight: 220,
  },
  placeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginRight: 16,
    minWidth: 280,
    maxWidth: 320,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  placeImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginRight: 16,
  },
  placeInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  placeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
    lineHeight: 20,
  },
  placeAddress: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
    lineHeight: 16,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  rating: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFB800',
    marginLeft: 4,
  },
  ratingLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  placeDetails: {
    flexDirection: 'column',
    marginTop: 4,
  },
  placeDetailText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 3,
    lineHeight: 16,
  },
  placeArrow: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginRight: 12,
    minWidth: 160,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  itemImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
  itemInfo: {
    marginBottom: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
    marginBottom: 2,
  },
  itemLocation: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  itemType: {
    fontSize: 11,
    color: '#666',
    fontStyle: 'italic',
  },
  itemRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemRatingText: {
    fontSize: 11,
    color: '#666',
    marginLeft: 2,
  },
  bookButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    maxHeight: 100,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 24,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  placeDetailsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    margin: 16,
    marginBottom: 8,
    marginTop: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    maxWidth: '95%',
    alignSelf: 'center',
  },
  placeDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  placeDetailsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
  },
  placeDetailsImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginBottom: 12,
  },
  placeDetailsInfo: {
    marginBottom: 12,
  },
  placeInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  placeInfoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  mapSection: {
    marginTop: 12,
  },
  mapTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  mapContainer: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  testButton: {
    padding: 8,
    borderRadius: 20,
  },
});

export default AIBookingScreen; 