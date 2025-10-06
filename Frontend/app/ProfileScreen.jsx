import React, { useState, useEffect, useCallback } from 'react';
import {View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Alert, ActivityIndicator, RefreshControl, Platform, Dimensions
} from 'react-native';
import { useRouter, useNavigation, useLocalSearchParams, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Logout from './Logout';
import { useMyContext } from './context/MyContext';

const { width } = Dimensions.get('window');

const ProfileScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { userRole, setUserRole, currentRole, defaultRole, switchRole, resetToDefaultRole } = useMyContext();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userStats, setUserStats] = useState({
    totalProducts: 0,
    totalRequests: 0,
    joinDate: '',
    rating: 0,
    totalRatings: 0
  });
  const [userReports, setUserReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
    fetchUserProfile();
    fetchUserReports();
  }, [navigation]);

  useEffect(() => {
    if (params.refresh === 'true') {
      fetchUserProfile();
    }
  }, [params.refresh]);

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          fetchUserProfile(); 
        } else {
          console.log('No authentication token found on focus, skipping profile fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [])
  );
  
  const fetchUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');
      
      if (!token || !userId) {
        Alert.alert('Error', 'Please login to view profile');
        router.push('/LoginScreen');
        return;
      }

      const response = await fetch(`http://172.16.182.244:3000/api/users/profile/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setUserProfile(data);
        setUserStats({
          totalProducts: data.totalProducts || 0,
          totalRequests: data.totalRequests || 0,
          joinDate: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'N/A',
          rating: data.rating || 0,
          totalRatings: data.totalRatings || 0
        });
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch profile');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserProfile();
  };

  const handleEditProfile = () => {
    router.push('/EditProfileScreen');
  };

  const handleChangePassword = () => {
    router.push('/ChangePasswordScreen');
  };

  const handleRoleSwitch = async () => {
    try {
      console.log('=== PROFILE SCREEN: Role switch initiated ===');
      console.log('Current role before switch:', currentRole);
      console.log('Default role:', userProfile?.role);
      
      const newRole = currentRole === 'owner' ? 'renter' : 'owner';
      console.log('New role to switch to:', newRole);
      
      await switchRole(newRole);
      
      console.log('=== PROFILE SCREEN: Role switch completed ===');
      console.log('Role switched to:', newRole);
      
      Alert.alert(
        'Role Switched!', 
        `You are now viewing the app as a ${newRole === 'owner' ? 'Product Owner' : 'Renter'}. Your default role (${userProfile?.role === 'owner' ? 'Product Owner' : 'Renter'}) will be restored when you log out.`,
        [
          {
            text: 'OK',
            onPress: () => {
              
              if (newRole === 'owner') {
                router.replace('/(ownertabs)/OwnerDashboard');
              } else {
                router.replace('/(renter)/RenterDashboard');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error switching role:', error);
      Alert.alert('Error', 'Failed to switch role. Please try again.');
    }
  };

  const handleResetToDefaultRole = async () => {
    try {
      console.log('=== PROFILE SCREEN: Role reset initiated ===');
      console.log('Current role before reset:', currentRole);
      console.log('Default role:', userProfile?.role);
      
      await resetToDefaultRole();
      
      console.log('=== PROFILE SCREEN: Role reset completed ===');
      console.log('Role reset to default:', userProfile?.role);
      
      Alert.alert(
        'Role Reset!', 
        `You are now back to your default role: ${userProfile?.role === 'owner' ? 'Product Owner' : 'Renter'}`,
        [
          {
            text: 'OK',
            onPress: () => {
              
              if (userProfile?.role === 'owner') {
                router.replace('/(ownertabs)/OwnerDashboard');
              } else {
                router.replace('/(renter)/RenterDashboard');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error resetting role:', error);
      Alert.alert('Error', 'Failed to reset role. Please try again.');
    }
  };

  const calculateAge = (birthdate) => {
    if (!birthdate) return 'N/A';
    const today = new Date();
    const birth = new Date(birthdate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const fetchUserReports = async () => {
    try {
      setLoadingReports(true);
      const token = await AsyncStorage.getItem('token');
      
      const response = await fetch('http://172.16.182.244:3000/api/reports/my-reports', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUserReports(data.reports || []);
      } else {
        console.log('Failed to fetch user reports');
      }
    } catch (error) {
      console.error('Error fetching user reports:', error);
    } finally {
      setLoadingReports(false);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>My Profile</Text>
          
          <TouchableOpacity 
            style={styles.editButton} 
            onPress={handleEditProfile}
          >
            <MaterialIcons name="edit" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );

  const renderProfileHeader = () => (
    <View style={styles.profileHeaderCard}>
      <View style={styles.profileImageContainer}>
        {userProfile?.personalPicture ? (
          <Image
            source={{ uri: `http://172.16.182.244:3000/uploads/${userProfile.personalPicture}` }}
            style={styles.profileImage}
          />
        ) : (
          <View style={styles.profileImagePlaceholder}>
            <MaterialIcons name="person" size={60} color="#036969" />
          </View>
        )}
        <View style={styles.verifiedBadge}>
          <MaterialIcons name="verified" size={20} color="#139494" />
        </View>
      </View>
      
      <View style={styles.profileInfo}>
        <Text style={styles.userName}>{userProfile?.username || 'User Name'}</Text>
        <Text style={styles.userEmail}>{userProfile?.email || 'user@email.com'}</Text>
        {userProfile?.phone && (
          <Text style={styles.userPhone}>{userProfile.phone}</Text>
        )}
        
        <View style={styles.userRole}>
          <MaterialIcons 
            name={userProfile?.role === 'owner' ? 'business' : 'person'} 
            size={16} 
            color="#036969" 
          />
          <Text style={styles.roleText}>
            {userProfile?.role === 'owner' ? 'Product Owner' : 'Renter'}
          </Text>
        </View>

        <View style={styles.ratingContainer}>
          <MaterialIcons name="star" size={18} color="#f39c12" />
          <Text style={styles.ratingText}>
            {userStats.rating > 0 ? `${userStats.rating.toFixed(1)} rating` : 'No rating yet'}
          </Text>
          {userStats.totalRatings > 0 && (
            <Text style={styles.totalRatings}>• {userStats.totalRatings} reviews</Text>
          )}
          <Text style={styles.joinDate}>• Joined {userStats.joinDate}</Text>
        </View>
      </View>
    </View>
  );


  const renderPersonalInfo = () => (
    <View style={styles.infoCard}>
      <Text style={styles.cardTitle}>Personal Information</Text>
      
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="cake" size={20} color="#036969" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Age</Text>
            <Text style={styles.infoValue}>{calculateAge(userProfile?.birthdate)} years old</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="location-on" size={20} color="#036969" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Location</Text>
            <Text 
              style={styles.infoValue}
            >
              {userProfile?.location || 'Not specified'}
            </Text>
          </View>
        </View>

        {userProfile?.phone && (
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <MaterialIcons name="phone" size={20} color="#036969" />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Phone</Text>
              <Text style={styles.infoValue}>{userProfile.phone}</Text>
            </View>
          </View>
        )}

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="credit-card" size={20} color="#036969" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>CNIC</Text>
            <Text style={styles.infoValue}>
              {userProfile?.cnicNumber ? 
                `${userProfile.cnicNumber.slice(0, 5)}-${userProfile.cnicNumber.slice(5, 12)}-${userProfile.cnicNumber.slice(12)}` 
                : 'Not provided'
              }
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoIconContainer}>
            <MaterialIcons name="person-pin" size={20} color="#036969" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Account Type</Text>
            <Text style={styles.infoValue}>
              {userProfile?.role === 'owner' ? 'Product Owner' : 'Renter'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderReportHistory = () => (
    <View style={styles.settingsCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Report History</Text>
        <TouchableOpacity onPress={fetchUserReports} style={styles.refreshButton}>
          <MaterialIcons name="refresh" size={20} color="#036969" />
        </TouchableOpacity>
      </View>
      
      {loadingReports ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#036969" />
          <Text style={styles.loadingText}>Loading reports...</Text>
        </View>
      ) : userReports.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="report-problem" size={48} color="#7fb3b3" />
          <Text style={styles.emptyStateTitle}>No Reports Yet</Text>
          <Text style={styles.emptyStateText}>You haven't submitted any reports yet.</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.reportsScrollView}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          {userReports.map((report, index) => (
            <View key={report.id} style={styles.reportItem}>
              <View style={styles.reportHeader}>
                <View style={styles.reportInfo}>
                  <Text style={styles.reportedUser}>
                    Reported: {report.reportedUser.username}
                  </Text>
                  <Text style={styles.reportReason}>
                    {report.reason.replace('_', ' ').toUpperCase()}
                  </Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(report.status) }
                ]}>
                  <Text style={styles.statusText}>{report.status.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.reportDetails}>
                <Text style={styles.reportDate}>
                  {new Date(report.timestamp).toLocaleDateString()}
                </Text>
              </View>
              {report.adminNotes && (
                <Text style={styles.adminNotes}>
                  Admin Note: {report.adminNotes}
                </Text>
              )}
            </View>
          ))}
        </ScrollView>
      )}

    </View>
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#f39c12';
      case 'reviewed': return '#3498db';
      case 'resolved': return '#27ae60';
      case 'dismissed': return '#e74c3c';
      default: return '#7fb3b3';
    }
  };



  const renderAccountSettings = () => (
    <View style={styles.settingsCard}>
      <Text style={styles.cardTitle}>Account Settings</Text>
      
      <TouchableOpacity style={styles.settingItem} onPress={handleEditProfile}>
        <View style={styles.settingLeft}>
          <View style={styles.settingIconContainer}>
            <MaterialIcons name="edit" size={20} color="#036969" />
          </View>
          <Text style={styles.settingText}>Edit Profile</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color="#7fb3b3" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.settingItem} onPress={handleChangePassword}>
        <View style={styles.settingLeft}>
          <View style={styles.settingIconContainer}>
            <MaterialIcons name="lock" size={20} color="#036969" />
          </View>
          <Text style={styles.settingText}>Change Password</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color="#7fb3b3" />
      </TouchableOpacity>
      <View style={styles.settingDivider} />
    </View>
  );

  const renderRoleSwitcher = () => {
    const actualUserRole = userProfile?.role;
    const isRoleSwitched = currentRole !== actualUserRole;
    
    return (
      <View style={styles.roleSwitcherCard}>
        <Text style={styles.cardTitle}>Role Management</Text>
        
        <View style={styles.roleInfo}>
          <View style={styles.roleRow}>
            <MaterialIcons 
              name="verified-user" 
              size={20} 
              color="#036969" 
            />
            <Text style={styles.roleLabel}>Default Role:</Text>
            <Text style={styles.roleValue}>
              {actualUserRole === 'owner' ? 'Product Owner' : 'Renter'}
            </Text>
          </View>
          
          <View style={styles.roleRow}>
            <MaterialIcons 
              name="swap-horiz" 
              size={20} 
              color="#036969" 
            />
            <Text style={styles.roleLabel}>Current Role:</Text>
            <Text style={styles.roleValue}>
              {currentRole === 'owner' ? 'Product Owner' : 'Renter'}
            </Text>
          </View>
        </View>

        {isRoleSwitched ? (
          <TouchableOpacity 
            style={styles.resetRoleButton} 
            onPress={handleResetToDefaultRole}
          >
            <MaterialIcons name="restore" size={20} color="#ffffff" />
            <Text style={styles.resetRoleButtonText}>
              Switch to {currentRole === 'owner' ? 'Renter' : 'Owner'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.switchRoleButton} 
            onPress={handleRoleSwitch}
          >
            <MaterialIcons name="swap-horiz" size={20} color="#ffffff" />
            <Text style={styles.switchRoleButtonText}>
              Switch to {actualUserRole === 'owner' ? 'Renter' : 'Product Owner'}
            </Text>
          </TouchableOpacity>
        )}
        
        <Text style={styles.roleNote}>
          Note: Role switching is temporary and will be reset when you log out. 
          You can always return to your default role using the reset button above.
        </Text>
      </View>
    );
  };

  const renderLogoutSection = () => (
    <View style={styles.logoutContainer}>
      <Logout 
        style={styles.logoutButton}
        textColor="#e74c3c"
        iconColor="#e74c3c"
      />
    </View>
  );

  if (loading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (!userProfile) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.errorContainer}>
          <MaterialIcons name="person-off" size={64} color="#094d4d" />
          <Text style={styles.errorTitle}>Profile Not Found</Text>
          <Text style={styles.errorText}>Unable to load your profile information.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchUserProfile}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#e6f5f5', '#f0f9f9', '#e6f5f5']}
      style={styles.container}
    >
      {renderHeader()}
      
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#036969']} />
        }
      >
        {renderProfileHeader()}
        {renderPersonalInfo()}
        {renderRoleSwitcher()}
        {renderReportHistory()}
        {renderAccountSettings()}
        {renderLogoutSection()}
        
        <View style={styles.bottomPadding} />
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
  },

  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#0e3030',
    fontWeight: '500',
  },
  errorContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#036969',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },

  headerContainer: {
    marginBottom: 20,
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileHeaderCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: -10,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    alignItems: 'center',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#cce6e6',
  },
  profileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#cce6e6',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#094d4d',
    marginBottom: 8,
  },
  userPhone: {
    fontSize: 16,
    color: '#094d4d',
    marginBottom: 8,
  },
  userRole: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 8,
  },
  roleText: {
    fontSize: 14,
    color: '#036969',
    fontWeight: '600',
    marginLeft: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 4,
  },
  totalRatings: {
    fontSize: 14,
    color: '#7fb3b3',
    marginLeft: 4,
  },
  joinDate: {
    fontSize: 14,
    color: '#7fb3b3',
    marginLeft: 4,
  },


  infoCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 16,
  },
  infoSection: {
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#094d4d',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
  },

  settingsCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f9f9',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  dangerIconContainer: {
    backgroundColor: '#fef2f2',
  },
  settingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#0e3030',
  },
  dangerText: {
    color: '#e74c3c',
  },
  settingDivider: {
    height: 1,
    backgroundColor: '#e6f5f5',
    marginVertical: 8,
  },

  roleSwitcherCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  roleInfo: {
    marginBottom: 20,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  roleLabel: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
  },
  roleValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 8,
  },
  switchRoleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#036969',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 10,
  },
  switchRoleButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  resetRoleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginTop: 10,
  },
  resetRoleButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  roleNote: {
    fontSize: 12,
    color: '#7fb3b3',
    marginTop: 10,
    textAlign: 'center',
  },

  logoutContainer: {
    marginHorizontal: 20,
    marginTop: 20,
  },
  logoutButton: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  bottomPadding: {
    height: 40,
  },

  // Report History Styles
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  refreshButton: {
    padding: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    color: '#094d4d',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#094d4d',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#7fb3b3',
    textAlign: 'center',
  },
  reportItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#036969',
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportInfo: {
    flex: 1,
  },
  reportedUser: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 2,
  },
  reportReason: {
    fontSize: 12,
    color: '#036969',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
  },
  reportDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reportType: {
    fontSize: 12,
    color: '#094d4d',
  },
  reportDate: {
    fontSize: 12,
    color: '#7fb3b3',
  },
  adminNotes: {
    fontSize: 12,
    color: '#036969',
    fontStyle: 'italic',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f9f9',
  },
  reportsScrollView: {
    maxHeight: 300,
  },
});

export default ProfileScreen;