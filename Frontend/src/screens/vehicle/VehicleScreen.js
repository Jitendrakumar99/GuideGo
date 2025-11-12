import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBar from '../../components/StatusBar';
import { getAllVehicles } from '../../utils/api';
import { 
  getCurrentLocation, 
  sortByDistance, 
  filterByDistance,
  formatDistance,
  calculateDistanceFromCoordinates
} from '../../utils/helpers';
import Constants from 'expo-constants';

const { API_BASE_URL } = Constants.expoConfig.extra;
const { width } = Dimensions.get('window');
const defaultImage = require('../../../assets/photo/toyota-innova.jpg');
// const backend_url="http://10.20.34.185:3000"||process.env.backend_url;

const VehicleCard = ({ vehicle, onPress }) => {
  // Debug: Log the vehicle object
  console.log('VehicleCard vehicle:', vehicle);
  
  // Fix available check: only default to true if property is undefined, not if it's explicitly false
  const isAvailable = vehicle.available === undefined ? true : (vehicle.available === true || vehicle.available === 'true' || vehicle.available === 1);
  
  console.log('VehicleCard - available property:', vehicle.available, 'isAvailable:', isAvailable);
  
  // Parse coordinates from string if needed
  let coordinates = undefined;
  if (vehicle.location?.coordinates) {
    coordinates = vehicle.location.coordinates;
  } else if (typeof vehicle.location === 'string' && vehicle.location.includes(',')) {
    const [lat, lng] = vehicle.location.split(',').map(Number);
    coordinates = [lng, lat];
  }
  
  return (
    <TouchableOpacity style={styles.vehicleCard} onPress={onPress}>
      <Image 
        source={vehicle.images?.[0] ? { uri: `${API_BASE_URL}/${vehicle.images[0]}` } : defaultImage} 
        style={styles.vehicleImage} 
        resizeMode="cover" 
      />
      <View style={styles.vehicleContent}>
        <View style={styles.vehicleHeader}>
          <Text style={styles.vehicleTitle}>{vehicle.title || 'Untitled Vehicle'}</Text>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.ratingText}>{vehicle.rating || '0.0'}</Text>
          </View>
        </View>
        <View style={styles.typeContainer}>
          <Ionicons name="car" size={16} color="#007AFF" />
          <Text style={styles.typeText}>{vehicle.type || 'Standard'}</Text>
        </View>
        <View style={styles.locationContainer}>
          <Ionicons name="location" size={16} color="#007AFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.locationText}>{vehicle.address || vehicle.location}</Text>
            {vehicle.distance !== undefined && (
              <Text style={styles.distanceText}>{vehicle.distance.toFixed(1)} km away</Text>
            )}
          </View>
        </View>
        <View style={styles.ownerContainer}>
          <Ionicons name="person" size={16} color="#007AFF" />
          <Text style={styles.ownerText}>{vehicle.owner?.name || 'Unknown Owner'}</Text>
        </View>
        <Text style={styles.priceText}>₹{vehicle.price || '0'}/day</Text>
        <View style={{ marginTop: 6 }}>
          {isAvailable ? (
            <Text style={{ color: 'green', fontWeight: 'bold' }}>Available</Text>
          ) : (
            <Text style={{ color: 'red', fontWeight: 'bold' }}>Not Available</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const VehicleScreen = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [sortByDistance, setSortByDistance] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filters = ['All', 'SUV', 'Sedan', 'Luxury'];

  const getCurrentUserLocation = async () => {
    try {
      setLocationLoading(true);
      const location = await getCurrentLocation();
      setCurrentLocation([location.longitude, location.latitude]); // GeoJSON format
    } catch (error) {
      console.log('Location not available:', error.message);
      // Don't show error alert for location, just log it
    } finally {
      setLocationLoading(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      const vehiclesData = await getAllVehicles();
      // If currentLocation is set, process with distance
      if (currentLocation) {
        setVehicles(processVehiclesWithDistance(vehiclesData));
      } else {
        setVehicles(vehiclesData);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching vehicles:', err);
    } finally {
      setLoading(false);
    }
  };

  // Process vehicles with distance when current location changes
  useEffect(() => {
    if (currentLocation && vehicles.length > 0) {
      setVehicles(processVehiclesWithDistance(vehicles));
    }
  }, [currentLocation]);

  const processVehiclesWithDistance = (vehiclesData) => {
    if (!currentLocation) return vehiclesData;

    return vehiclesData.map(vehicle => {
      let coordinates;
      if (vehicle.location?.coordinates) {
        coordinates = vehicle.location.coordinates;
      } else if (typeof vehicle.location === 'string' && vehicle.location.includes(',')) {
        const [lat, lng] = vehicle.location.split(',').map(Number);
        coordinates = [lng, lat];
      }
      if (coordinates) {
        const distance = calculateDistanceFromCoordinates(
          currentLocation, 
          coordinates
        );
        return {
          ...vehicle,
          distance,
          distanceFormatted: distance ? formatDistance(distance) : null
        };
      }
      return vehicle;
    });
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = vehicle.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         vehicle.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || vehicle.type?.toLowerCase() === selectedFilter.toLowerCase();
    
    return matchesSearch && matchesFilter;
  });

  // Sort by distance if enabled
  const sortedVehicles = sortByDistance 
    ? [...filteredVehicles].sort((a, b) => {
        if (a.distance === undefined && b.distance === undefined) return 0;
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      })
    : filteredVehicles;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Fetch fresh data
      const freshVehiclesData = await getAllVehicles();
      console.log('Refreshed vehicles data:', freshVehiclesData);
      
      // Process with distance if location is available
      if (currentLocation) {
        const processedVehicles = processVehiclesWithDistance(freshVehiclesData);
        setVehicles(processedVehicles);
      } else {
        setVehicles(freshVehiclesData);
      }
    } catch (error) {
      console.error('Error refreshing vehicles:', error);
      setError(error.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    getCurrentUserLocation();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading vehicles...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#FF3B30" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={fetchVehicles}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header Section */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Vehicles</Text>
        <Text style={styles.headerSubtitle}>Find your perfect ride</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search vehicles by name or location..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#999"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterWrapper}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          {filters.map((filter, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.filterTab,
                selectedFilter === filter.toLowerCase() && styles.filterTabActive
              ]}
              onPress={() => setSelectedFilter(filter.toLowerCase())}
            >
              <Text style={[
                styles.filterText,
                selectedFilter === filter.toLowerCase() && styles.filterTextActive
              ]}>
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Sort by Distance Button */}
      <View style={styles.sortByDistanceButtonWrapper}>
        <TouchableOpacity
          style={styles.sortButton}
          onPress={() => setSortByDistance(!sortByDistance)}
          disabled={!currentLocation}
        >
          <Ionicons 
            name="navigate" 
            size={16} 
            color={sortByDistance ? "#fff" : "#007AFF"} 
          />
          <Text style={[
            styles.sortButtonText,
            sortByDistance && styles.sortButtonTextActive
          ]}>
            {sortByDistance ? 'Sorted' : 'Sort by Distance'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Vehicles List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.vehiclesContainer}>
          {sortedVehicles.length > 0 ? (
            sortedVehicles.map(vehicle => (
              <VehicleCard
                key={vehicle._id || vehicle.id}
                vehicle={vehicle}
                onPress={() => navigation.navigate('VehicleDetails', { vehicle })}
              />
            ))
          ) : (
            <View style={styles.noVehiclesContainer}>
              <Ionicons name="car-outline" size={48} color="#ccc" />
              <Text style={styles.noVehiclesText}>No vehicles found</Text>
              <Text style={styles.noVehiclesSubtext}>
                {searchQuery || selectedFilter !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'No vehicles available at the moment'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 0,
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 15,
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  searchWrapper: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    padding: 0,
  },
  clearButton: {
    padding: 4,
  },
  filterWrapper: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingVertical: 10,
  },
  filterContainer: {
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  filterTabActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
  },
  vehiclesContainer: {
    padding: 15,
  },
  vehicleCard: {
    width: '100%',
    marginBottom: 20,
    borderRadius: 15,
    backgroundColor: '#fff',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  vehicleImage: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  vehicleContent: {
    padding: 15,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehicleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  typeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeText: {
    marginLeft: 8,
    color: '#007AFF',
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    marginLeft: 8,
    color: '#666',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ratingText: {
    marginLeft: 4,
    color: '#FFB800',
    fontWeight: 'bold',
  },
  priceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginTop: 10,
    fontSize: 16,
    color: '#FF3B30',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  noVehiclesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  noVehiclesText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 10,
  },
  noVehiclesSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 5,
  },
  ownerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  ownerText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#666',
  },
  distanceText: {
    marginLeft: 8,
    color: '#666',
  },
  sortByDistanceButtonWrapper: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingVertical: 10,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sortButtonActive: {
    backgroundColor: '#007AFF',
  },
  sortButtonText: {
    marginLeft: 4,
    color: '#007AFF',
    fontWeight: '500',
  },
  sortButtonTextActive: {
    color: '#fff',
  },
});

export default VehicleScreen; 