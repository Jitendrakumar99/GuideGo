import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

const FingerprintAuth = ({ 
  visible, 
  onSuccess, 
  onCancel, 
  title = "Fingerprint Authentication",
  subtitle = "Please authenticate to continue"
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [hasHardware, setHasHardware] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  useEffect(() => {
    if (visible) {
      authenticate();
    }
  }, [visible]);

  const checkBiometricSupport = async () => {
    try {
      const hasHardwareSupport = await LocalAuthentication.hasHardwareAsync();
      const isEnrolledAsync = await LocalAuthentication.isEnrolledAsync();
      
      setHasHardware(hasHardwareSupport);
      setIsEnrolled(isEnrolledAsync);
    } catch (error) {
      console.log('Error checking biometric support:', error);
    }
  };

  const authenticate = async () => {
    if (!hasHardware || !isEnrolled) {
      Alert.alert(
        'Biometric Not Available',
        'Fingerprint authentication is not available on this device or not set up.',
        [
          { text: 'Continue without fingerprint', onPress: onSuccess },
          { text: 'Cancel', onPress: onCancel, style: 'cancel' }
        ]
      );
      return;
    }

    setIsAuthenticating(true);
    
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: title,
        fallbackLabel: 'Use passcode',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        onSuccess();
      } else if (result.error === 'UserCancel') {
        onCancel();
      } else {
        Alert.alert(
          'Authentication Failed',
          'Please try again or use your passcode.',
          [
            { text: 'Try Again', onPress: authenticate },
            { text: 'Cancel', onPress: onCancel, style: 'cancel' }
          ]
        );
      }
    } catch (error) {
      console.log('Authentication error:', error);
      Alert.alert(
        'Authentication Error',
        'An error occurred during authentication.',
        [
          { text: 'Try Again', onPress: authenticate },
          { text: 'Cancel', onPress: onCancel, style: 'cancel' }
        ]
      );
    } finally {
      setIsAuthenticating(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Ionicons 
              name="finger-print" 
              size={80} 
              color="#007AFF" 
            />
          </View>
          
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          
          {isAuthenticating ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Authenticating...</Text>
            </View>
          ) : (
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.authenticateButton}
                onPress={authenticate}
              >
                <Ionicons name="finger-print" size={24} color="#fff" />
                <Text style={styles.authenticateButtonText}>Authenticate</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={onCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
          
          {(!hasHardware || !isEnrolled) && (
            <View style={styles.warningContainer}>
              <Ionicons name="warning" size={20} color="#FF9500" />
              <Text style={styles.warningText}>
                {!hasHardware 
                  ? 'Fingerprint sensor not available on this device'
                  : 'Fingerprint not set up on this device'
                }
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    margin: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  buttonContainer: {
    width: '100%',
  },
  authenticateButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  authenticateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  cancelButton: {
    padding: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E5',
    padding: 10,
    borderRadius: 8,
    marginTop: 20,
  },
  warningText: {
    color: '#FF9500',
    fontSize: 14,
    marginLeft: 8,
    textAlign: 'center',
  },
});

export default FingerprintAuth; 