import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import StatusBar from '../../components/StatusBar';
import { getCurrentUser } from '../../utils/api';
import ReviewRating from '../room/ReviewRating';
import MapComponent from '../../components/MapComponent';
import { getCurrentLocation } from '../../utils/helpers';

const { width } = Dimensions.get('window');
import Constants from 'expo-constants';

const {API_BASE_URL} = Constants.expoConfig.extra;
const defaultImage = require('../../../assets/photo/toyota-innova.jpg');
const FeatureItem = ({ icon, text }) => (
  <View style={styles.featureItem}>
    <Ionicons name={icon} size={24} color="#007AFF" />
    <Text style={styles.featureText}>{text}</Text>
  </View>
);

const VehicleDetails = ({ route, navigation }) => {
  const { vehicle } = route.params;
  const [isOwner, setIsOwner] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  // Get user's current location for route calculation
  useEffect(() => {
    const getUserLocation = async () => {
      try {
        const location = await getCurrentLocation();
        setUserLocation({
          latitude: location.latitude,
          longitude: location.longitude
        });
      } catch (error) {
        console.log('Could not get user location:', error.message);
      }
    };
    
    getUserLocation();
  }, []);

  // Parse vehicle coordinates
  let vehicleCoordinates = { latitude: 19.0760, longitude: 72.8777 }; // Default coordinates
  
  if (Array.isArray(vehicle.location?.coordinates)) {
    // GeoJSON format: [longitude, latitude]
    vehicleCoordinates = {
      latitude: vehicle.location.coordinates[1],
      longitude: vehicle.location.coordinates[0],
    };
  } else if (vehicle.coordinates && vehicle.coordinates.latitude && vehicle.coordinates.longitude) {
    // Object format: { latitude, longitude }
    vehicleCoordinates = vehicle.coordinates;
  } else if (typeof vehicle.location === 'string' && vehicle.location.includes(',')) {
    // String format: "latitude, longitude"
    const [lat, lng] = vehicle.location.split(',').map(Number);
    vehicleCoordinates = { latitude: lat, longitude: lng };
  }

  console.log('VehicleDetails - vehicleCoordinates:', vehicleCoordinates);
  console.log('VehicleDetails - userLocation:', userLocation);

  const getFeatureIcon = (feature) => {
    switch (feature.toLowerCase()) {
      case '7 seater':
      case '5 seater': return 'people';
      case 'automatic': return 'settings';
      case 'manual': return 'git-branch';
      case 'diesel': return 'water';
      case 'petrol': return 'flame';
      case 'ac': return 'snow';
      case 'premium audio': return 'musical-notes';
      default: return 'checkmark-circle';
    }
  };

  const handleBookNow = async () => {
    if (isOwner) {
      Alert.alert('Cannot Book', 'You cannot book your own listing.');
      return;
    }

    try {
      // Get current user data for validation
      const userData = await getCurrentUser();
      if (!userData) {
        throw new Error('Please login to book a vehicle');
      }

      // Format the vehicle data for booking to ensure owner info is included
      const bookingData = {
        ...vehicle,
        owner: {
          _id: vehicle.owner?.id || vehicle.owner?._id,
          name: vehicle.owner?.name || '',
          email: vehicle.owner?.email || '',
          phone: vehicle.owner?.phone || '',
          profilePic: vehicle.owner?.profilePic || null
        }
      };

      // Navigate to booking form with formatted vehicle data
      navigation.navigate('BookingForm', {
        listing: bookingData,
        listingType: 'vehicle'
      });
    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert('Error', error.message || 'Failed to proceed with booking');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header Image */}
        <View style={styles.imageContainer}>
          <Image 
            source={vehicle.images?.[0] ? { uri: `${API_BASE_URL}/${vehicle.images[0]}` } : defaultImage} 
            style={styles.image} 
            resizeMode="cover"
          />
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>{vehicle.title}</Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={styles.rating}>{vehicle.rating}</Text>
            </View>
          </View>

          <View style={styles.typeContainer}>
            <Ionicons name="car" size={20} color="#007AFF" />
            <Text style={styles.type}>{vehicle.type}</Text>
          </View>

          <View style={styles.locationContainer}>
            <Ionicons name="location" size={20} color="#007AFF" />
            <Text style={styles.location}>{vehicle.address || 'Location not specified'}</Text>
          </View>

          <Text style={styles.description}>{vehicle.description}</Text>

          {/* Vehicle Features */}
          {/* <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.featuresContainer}>
            {vehicle.features.map((feature, index) => (
              <FeatureItem
                key={index}
                icon={getFeatureIcon(feature)}
                text={feature}
              />
            ))}
          </View> */}

          {/* Rules */}
          <Text style={styles.sectionTitle}>Rental Rules</Text>
          <View style={styles.rulesContainer}>
            <Text style={styles.ruleText}>• Valid driver's license required</Text>
            <Text style={styles.ruleText}>• Security deposit required</Text>
            <Text style={styles.ruleText}>• Minimum age: 21 years</Text>
            <Text style={styles.ruleText}>• Return with full fuel tank</Text>
          </View>

          {/* Location Map */}
          {vehicle.location?.coordinates && vehicle.location.coordinates.length === 2 && (
            <View style={styles.mapSection}>
              <Text style={styles.sectionTitle}>Location</Text>
              <View style={styles.mapContainer}>
                <MapComponent
                  initialRegion={{
                    latitude: vehicleCoordinates.latitude,
                    longitude: vehicleCoordinates.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  showUserLocation={true}
                  showMapTypeSwitch={false}
                  showSearch={false}
                  showDirections={true}
                  origin={userLocation}
                  destination={vehicleCoordinates}
                  markers={[
                    {
                      coordinate: vehicleCoordinates,
                      title: vehicle.title,
                      description: vehicle.address || 'Vehicle location',
                      pinColor: 'red',
                    },
                    ...(userLocation ? [{
                      coordinate: userLocation,
                      title: 'Your Location',
                      description: 'Current location',
                      pinColor: 'blue'
                    }] : [])
                  ]}
                  style={styles.map}
                />
              </View>
            </View>
          )}

          {/* Reviews Section */}
          <View style={styles.reviewsSection}>
            <Text style={styles.sectionTitle}>Reviews & Ratings</Text>
            <ReviewRating 
              itemId={vehicle._id || vehicle.id} 
              itemType="vehicle" 
            />
          </View>
        </View>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Price per day</Text>
          <Text style={styles.price}>₹{vehicle.pricePerDay || vehicle.price || '0'}<Text style={styles.perDay}>/day</Text></Text>
        </View>
        <TouchableOpacity style={styles.bookButton} onPress={handleBookNow}>
          <Text style={styles.bookButtonText}>Book Now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  imageContainer: {
    width: '100%',
    height: 300,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  rating: {
    marginLeft: 5,
    color: '#FFB800',
    fontWeight: 'bold',
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  type: {
    marginLeft: 8,
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  location: {
    marginLeft: 8,
    fontSize: 16,
    color: '#666',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 15,
  },
  featureText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#444',
  },
  rulesContainer: {
    marginBottom: 20,
  },
  ruleText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },
  priceContainer: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  perDay: {
    fontSize: 14,
    color: '#666',
  },
  bookButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  mapSection: {
    marginBottom: 20,
  },
  mapContainer: {
    height: 200,
    borderRadius: 10,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  reviewsSection: {
    marginBottom: 20,
  },
});

export default VehicleDetails; 