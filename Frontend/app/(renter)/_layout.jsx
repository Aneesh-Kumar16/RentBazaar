import React from 'react';
import { useMyContext } from '../context/MyContext';
import { Text, View, ActivityIndicator, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';
import { HapticTab } from '@/components/HapticTab';
import { Ionicons } from '@expo/vector-icons';
import TabBarBackground from '@/components/ui/TabBarBackground';

export default function RenterTabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        // Completely disable header
        headerShown: false,
        header: () => null,
        // Tab bar settings
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: { 
            position: 'absolute',
            backgroundColor: 'rgba(255,255,255,0.95)',
          },
          default: {
            backgroundColor: 'rgba(255,255,255,0.95)',
          },
        }),
      }}
    >
      <Tabs.Screen
        name="RenterDashboard"
        options={{
          title: 'Dashboard',
          headerShown: false,
          header: () => null,
          tabBarIcon: ({ color }) => (
            <Ionicons name="home" size={28} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="RenterRequests"
        options={{
          title: 'Requests',
          headerShown: false,
          header: () => null,
          tabBarIcon: ({ color }) => (
            <Ionicons name="notifications" size={28} color={color} /> 
          ),
        }}
      />

      <Tabs.Screen
        name="RentalTrackingScreen"
        options={{
          title: 'Tracking',
          headerShown: false,
          header: () => null,
          tabBarIcon: ({ color }) => (
            <Ionicons name="time" size={28} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="ChatScreen"
        options={{
          title: 'Messages',
          headerShown: false,
          header: () => null,
          tabBarIcon: ({ color }) => (
            <Ionicons name="chatbubbles-outline" size={28} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}