import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import MyProvider from './context/MyContext.jsx';
import { useMyContext } from './context/MyContext.jsx';
import { useColorScheme } from '@/hooks/useColorScheme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <MyProvider>
      <RootLayoutInner colorScheme={colorScheme} />
    </MyProvider>
  );
}

function RootLayoutInner({ colorScheme }) {
  const { userRole } = useMyContext(); 

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          // Global header hiding settings
          headerShown: false,
          header: () => null,
          presentation: 'card',
          animation: 'default',
        }}
      >
        {userRole === "owner" ? (
          <>
            <Stack.Screen 
              name="(ownertabs)" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />

            <Stack.Screen 
              name="OwnerProductDetailsScreen" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />
            <Stack.Screen 
              name="AddProductScreen" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />
            <Stack.Screen 
              name="EditProductScreen" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />
          </>
        ) : userRole === "renter" ? (
          <>
            <Stack.Screen 
              name="(renter)" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />
            <Stack.Screen 
              name="RenterProductDetailsScreen" 
              options={{ 
                headerShown: false,
                header: () => null,
                presentation: 'card',
              }} 
            />
          </>
        ) : (
          <Stack.Screen
            name="LoginScreen"
            options={{ 
              headerShown: false,
              header: () => null,
              presentation: 'card',
            }}
          />
        )}
        
        {/* Other screens */}
        <Stack.Screen 
          name="not-found" 
          options={{ 
            headerShown: false,
            header: () => null,
          }} 
        />
        <Stack.Screen
          name="Registration"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
        <Stack.Screen
          name="ProfileScreen"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
        <Stack.Screen
          name="EditProfileScreen"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
        <Stack.Screen
          name="ChangePasswordScreen"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
        <Stack.Screen
          name="ChatConversationScreen"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
        <Stack.Screen
          name="Logout"
          options={{ 
            headerShown: false,
            header: () => null,
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}