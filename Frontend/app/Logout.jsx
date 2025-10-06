import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useMyContext } from './context/MyContext';

const Logout = () => {
  const router = useRouter();
  const { resetToDefaultRole } = useMyContext();

  const handleLogout = async () => {
    try {
      await resetToDefaultRole();
      
      await AsyncStorage.multiRemove([
        'token',
        'userId',
        'userName',
        'username',
        'userType',
        'personalPicture',
        'currentRole'
      ]);

      router.replace('/LoginScreen'); 
    } catch (error) {
      console.error('Logout failed:', error);
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  return (
    <TouchableOpacity style={styles.button} onPress={handleLogout}>
      <Text style={styles.text}>Logout</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: 'green',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default Logout;
