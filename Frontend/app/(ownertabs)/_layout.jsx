import React from 'react';
import { useMyContext } from '../context/MyContext';
import { Text, View, ActivityIndicator, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Colors } from '@/constants/Colors';
import { HapticTab } from '@/components/HapticTab';
import TabBarBackground from '@/components/ui/TabBarBackground';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  const { userRole } = useMyContext();

  if (userRole === 'owner') return <OwnerTabLayout />;

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" />
      <Text>Loading...</Text>
    </View>
  );
}

function OwnerTabLayout() {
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
        name="OwnerDashboard"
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
        name="OwnerRequests"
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
        name="OwnerChatScreen"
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