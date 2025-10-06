import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MyContext = createContext();

export const useMyContext = () => useContext(MyContext);

export default function MyProvider({ children }) {
  const [userRole, setUserRole] = useState();
  const [currentRole, setCurrentRole] = useState();
  const [defaultRole, setDefaultRole] = useState();

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const storedRole = await AsyncStorage.getItem('role');
        const storedCurrentRole = await AsyncStorage.getItem('currentRole');
        
        console.log('=== CONTEXT: Loading roles ===');
        console.log('Stored role:', storedRole);
        console.log('Stored current role:', storedCurrentRole);
        
        setDefaultRole(storedRole);
        
        // Always start with the default role (clear any previous role switching)
        // This ensures users start fresh with their actual role from the backend
        if (storedRole) {
          setCurrentRole(storedRole);
          setUserRole(storedRole);
          console.log('Setting current role to default role:', storedRole);
          
          // Clear any stored currentRole to ensure fresh start
          if (storedCurrentRole && storedCurrentRole !== storedRole) {
            console.log('Clearing stored currentRole to ensure fresh start');
            await AsyncStorage.removeItem('currentRole');
          }
        }
      } catch (error) {
        console.error('Error loading roles:', error);
      }
    };
    loadRoles();
  }, []);

  const clearChatCache = async () => {
    try {
      console.log('=== CONTEXT: Clearing chat cache ===');
      await AsyncStorage.multiRemove([
        'chatConversations',
        'chatMessages',
        'unreadCount'
      ]);
      console.log('=== CONTEXT: Chat cache cleared ===');
    } catch (error) {
      console.error('Error clearing chat cache:', error);
    }
  };

  const switchRole = async (newRole) => {
    try {
      console.log('=== CONTEXT: Switching role ===');
      console.log('Current role before switch:', currentRole);
      console.log('New role:', newRole);
      console.log('Default role:', defaultRole);
      
      // Clear chat cache when switching roles
      await clearChatCache();
      
      await AsyncStorage.setItem('currentRole', newRole);
      setCurrentRole(newRole);
      setUserRole(newRole);
      
      console.log('=== CONTEXT: Role switched ===');
      console.log('Current role after switch:', newRole);
      console.log('User role after switch:', newRole);
    } catch (error) {
      console.error('Error switching role:', error);
    }
  };

  const resetToDefaultRole = async () => {
    try {
      console.log('=== CONTEXT: Resetting to default role ===');
      console.log('Current role before reset:', currentRole);
      console.log('Default role:', defaultRole);
      
      // Clear chat cache when resetting roles
      await clearChatCache();
      
      await AsyncStorage.removeItem('currentRole');
      setCurrentRole(defaultRole);
      setUserRole(defaultRole);
      
      console.log('=== CONTEXT: Role reset ===');
      console.log('Current role after reset:', defaultRole);
      console.log('User role after reset:', defaultRole);
    } catch (error) {
      console.error('Error resetting role:', error);
    }
  };

  const isRoleSwitched = useCallback(() => {
    const switched = currentRole !== defaultRole;
    console.log('=== CONTEXT: Checking if role switched ===');
    console.log('Current role:', currentRole);
    console.log('Default role:', defaultRole);
    console.log('Is switched:', switched);
    return switched;
  }, [currentRole, defaultRole]);

  const reloadRoles = async () => {
    try {
      console.log('=== CONTEXT: Reloading roles ===');
      const storedRole = await AsyncStorage.getItem('role');
      const storedCurrentRole = await AsyncStorage.getItem('currentRole');
      
      console.log('Stored role:', storedRole);
      console.log('Stored current role:', storedCurrentRole);
      
      setDefaultRole(storedRole);
      
      // Always start with the default role (clear any previous role switching)
      // This ensures users start fresh with their actual role from the backend
      if (storedRole) {
        setCurrentRole(storedRole);
        setUserRole(storedRole);
        console.log('Setting current role to default role:', storedRole);
        
        // Clear any stored currentRole to ensure fresh start
        if (storedCurrentRole && storedCurrentRole !== storedRole) {
          console.log('Clearing stored currentRole to ensure fresh start');
          await AsyncStorage.removeItem('currentRole');
        }
      }
      
      console.log('=== CONTEXT: Roles reloaded ===');
      console.log('Default role:', storedRole);
      console.log('Current role:', storedRole);
      console.log('User role:', storedRole);
    } catch (error) {
      console.error('Error reloading roles:', error);
    }
  };

  return (
    <MyContext.Provider value={{ 
      userRole, 
      setUserRole, 
      currentRole, 
      defaultRole, 
      switchRole, 
      resetToDefaultRole, 
      isRoleSwitched,
      reloadRoles,
      clearChatCache
    }}>
      {children}
    </MyContext.Provider>
  );
}
