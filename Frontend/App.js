import 'react-native-gesture-handler';
import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, Text, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OnboardingScreen from './src/screens/onboarding/OnboardingScreen';
import AuthScreen from './src/screens/auth/AuthScreen';
import Login from './src/screens/auth/login';
import SignUp from "./src/screens/auth/signup";
import BottomTabNavigator from './src/navigation/BottomTabNavigator';
import CustomDrawerContent from './src/components/CustomDrawerContent';
import MyListingsScreen from './src/screens/profile/MyListingsScreen';
import MyBookingsScreen from './src/screens/profile/MyBookingsScreen';
import UserBookedScreen from './src/screens/profile/UserBookedScreen';
import EarningsScreen from './src/screens/profile/EarningsScreen';
import AddListingScreen from './src/screens/listing/AddListingScreen';
import EditListingScreen from './src/screens/listing/EditListingScreen';
import RoomDetails from './src/screens/room/RoomDetails';
import VehicleDetails from './src/screens/vehicle/VehicleDetails';
import BookingDetailsScreen from './src/screens/booking/BookingDetailsScreen';
import ProfileScreen from './src/screens/profile/ProfileScreen';
import HelpSupportScreen from './src/screens/profile/HelpSupportScreen';
import SettingsScreen from './src/screens/profile/SettingsScreen';
import PaymentMethodsScreen from './src/screens/profile/PaymentMethodsScreen';
import NotificationScreen from './src/screens/profile/NotificationsScreen';
import ForgotPasswordScreen from "./src/screens/auth/ForgotPasswordScreen";
import AIBookingScreen from './src/screens/booking/AIBookingScreen';
import FingerprintAuth from './src/components/FingerprintAuth';
import { LogBox } from 'react-native';
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested', // Suppress the specific warning
]);
// import Main from "./component/main";
// import Home from "./component/Home";

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function MainDrawer({ setIsAuthenticated }) {
  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        safeAreaInsets: { top: 0 },
        drawerType: 'slide',
        drawerStyle: {
          width: 260,
        },
        sceneContainerStyle: {
          borderRadius: 20,
        },
      }}
    >
      <Drawer.Screen name="MainTabs" component={BottomTabNavigator} />
      <Drawer.Screen name="Profile" component={ProfileScreen} />
      <Drawer.Screen name="AIBooking" component={AIBookingScreen} />
      <Drawer.Screen name="MyListings" component={MyListingsScreen} />
      <Drawer.Screen name="MyBookings" component={MyBookingsScreen} />
      <Drawer.Screen name="UserBooked" component={UserBookedScreen} />
      <Drawer.Screen name="Earnings" component={EarningsScreen} />
      <Drawer.Screen name="AddListing" component={AddListingScreen} />
      <Drawer.Screen name="EditListing" component={EditListingScreen} />
      <Drawer.Screen name="RoomDetails" component={RoomDetails} />
      <Drawer.Screen name="VehicleDetails" component={VehicleDetails} />
      <Drawer.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Drawer.Screen name="HelpSupport" component={HelpSupportScreen} />
      <Drawer.Screen name="Settings">
        {props => <SettingsScreen {...props} setIsAuthenticated={setIsAuthenticated} />}
      </Drawer.Screen>
      <Drawer.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Drawer.Screen name="Notifications" component={NotificationScreen} />
    </Drawer.Navigator>
  );
}

// if you want to add a new screen,temporary placeholder screen
function PlaceholderScreen() {
  return (
    <View className="flex-1 items-center justify-center">
      <Text>Coming Soon!</Text>
    </View>
  );
}

export default function App() {
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showFingerprintAuth, setShowFingerprintAuth] = useState(false);
  const [fingerprintEnabled, setFingerprintEnabled] = useState(true);

  useEffect(() => {
    loadFingerprintSetting();
  }, []);

  const loadFingerprintSetting = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('appSettings');
      if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        setFingerprintEnabled(settings.fingerprintAuth !== false); // Default to true if not set
      }
    } catch (error) {
      console.error('Error loading fingerprint setting:', error);
    }
  };

  const handleOnboardingComplete = () => {
    setHasSeenOnboarding(true);
  };

  const handleLoginSuccess = async () => {
    // Check if fingerprint authentication is enabled
    await loadFingerprintSetting();
    
    if (fingerprintEnabled) {
      // After successful login, show fingerprint authentication
      setShowFingerprintAuth(true);
    } else {
      // Skip fingerprint authentication and go directly to main app
      setIsAuthenticated(true);
    }
  };

  const handleFingerprintSuccess = () => {
    // After successful fingerprint authentication, show the main app
    setShowFingerprintAuth(false);
    setIsAuthenticated(true);
  };

  const handleFingerprintCancel = () => {
    // If user cancels fingerprint auth, go back to login
    setShowFingerprintAuth(false);
    setIsAuthenticated(false);
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: '#FFFFFF'
            },
            safeAreaInsets: { top: 0 ,bottom:0},
          }}
        >
          {!hasSeenOnboarding ? (
            // Onboarding Stack
            <Stack.Screen 
              name="Onboarding" 
              component={OnboardingScreen}
              initialParams={{ onComplete: handleOnboardingComplete }}
            />
          ) : !isAuthenticated ? (
            <>
              <Stack.Screen 
                name="Login" 
                component={Login}
                initialParams={{ setIsAuthenticated: handleLoginSuccess }}
              />
              <Stack.Screen 
                name="Signup" 
                component={SignUp}
                initialParams={{ setIsAuthenticated: handleLoginSuccess }}
              />
              <Stack.Screen 
                name="ForgotPasswordScreen" 
                component={ForgotPasswordScreen}
              />
            </>
          ) : (
            <Stack.Screen 
              name="MainDrawer" 
              children={() => <MainDrawer setIsAuthenticated={setIsAuthenticated} />} 
            />
          )}
        </Stack.Navigator>
      </NavigationContainer>

      {/* Fingerprint Authentication Modal */}
      <FingerprintAuth
        visible={showFingerprintAuth}
        onSuccess={handleFingerprintSuccess}
        onCancel={handleFingerprintCancel}
        title="Fingerprint Authentication"
        subtitle="Please authenticate to access your account"
      />
    </SafeAreaProvider>
  );
}