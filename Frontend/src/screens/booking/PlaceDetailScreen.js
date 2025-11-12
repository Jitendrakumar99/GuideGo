import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';

const PlaceDetailScreen = ({ route, navigation }) => {
  const { place } = route.params;
  const [userLocation, setUserLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let location = await Location.getCurrentPositionAsync({});
          setUserLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });
        }
      } catch (e) {
        // Ignore location errors
      } finally {
        setLoadingLocation(false);
      }
    })();
  }, []);

  const placeCoords = place?.geometry?.location && typeof place.geometry.location.lat === 'number' && typeof place.geometry.location.lng === 'number'
    ? {
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
      }
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Place Details</Text>
        <View style={styles.headerSpacer} />
      </View>
      
      <ScrollView style={styles.content}>
        <Text style={styles.title}>{place.name}</Text>
        {place.photos && place.photos[0] && (
          <Image source={{ uri: place.photos[0] }} style={styles.image} resizeMode="cover" />
        )}
        <Text style={styles.address}><Ionicons name="location" size={16} color="#007AFF" /> {place.vicinity}</Text>
        {place.rating && (
          <Text style={styles.rating}><Ionicons name="star" size={16} color="#FFD700" /> {place.rating}</Text>
        )}
        {place.types && (
          <Text style={styles.types}>Type: {place.types.map(t => t.replace(/_/g, ' ')).join(', ')}</Text>
        )}
        <Text style={styles.sectionTitle}>Map Location</Text>
        <View style={styles.mapContainer}>
          {placeCoords ? (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: placeCoords.latitude,
                longitude: placeCoords.longitude,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
              }}
            >
              <Marker
                coordinate={placeCoords}
                title={place.name}
                description={place.vicinity}
              />
              {userLocation && (
                <Marker
                  coordinate={userLocation}
                  title="Your Location"
                  pinColor="blue"
                />
              )}
            </MapView>
          ) : (
            <Text style={styles.noMap}>No map location available.</Text>
          )}
          {loadingLocation && <ActivityIndicator style={styles.loadingIndicator} size="small" color="#007AFF" />}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#222',
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 12,
  },
  address: {
    fontSize: 15,
    color: '#444',
    marginBottom: 6,
  },
  rating: {
    fontSize: 15,
    color: '#222',
    marginBottom: 6,
  },
  types: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    color: '#333',
  },
  mapContainer: {
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#f0f0f0',
  },
  map: {
    flex: 1,
  },
  noMap: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
  },
  loadingIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
});

export default PlaceDetailScreen; 