import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import RatingPrompt from './RatingPrompt';

const RatingBanner = ({ pendingRatings, onRatingSubmitted }) => {
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedRental, setSelectedRental] = useState(null);

  if (!pendingRatings || pendingRatings.length === 0) {
    return null;
  }

  const handleRateNow = (rental) => {
    setSelectedRental(rental);
    setShowRatingModal(true);
  };

  const handleRatingSubmitted = () => {
    setShowRatingModal(false);
    setSelectedRental(null);
    if (onRatingSubmitted) {
      onRatingSubmitted();
    }
  };

  const handleCloseModal = () => {
    setShowRatingModal(false);
    setSelectedRental(null);
  };

  const handleDismiss = () => {
    Alert.alert(
      'Dismiss Rating Reminder',
      'Are you sure you want to dismiss this rating reminder? You can still rate this rental later.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Dismiss', style: 'destructive' },
      ]
    );
  };

  return (
    <>
      <View style={styles.bannerContainer}>
        <LinearGradient
          colors={['#FF6B6B', '#FF8E53']}
          style={styles.bannerGradient}
        >
          <View style={styles.bannerContent}>
            <View style={styles.bannerLeft}>
              <MaterialIcons name="star" size={24} color="#ffffff" />
              <View style={styles.bannerText}>
                <Text style={styles.bannerTitle}>
                  Rate Your Recent Rental Experience
                </Text>
                <Text style={styles.bannerSubtitle}>
                  {pendingRatings.length === 1 
                    ? 'You have 1 completed rental to rate'
                    : `You have ${pendingRatings.length} completed rentals to rate`
                  }
                </Text>
              </View>
            </View>
            
            <View style={styles.bannerActions}>
              <TouchableOpacity
                style={styles.rateButton}
                onPress={() => handleRateNow(pendingRatings[0])}
              >
                <Text style={styles.rateButtonText}>Rate Now</Text>
              </TouchableOpacity>
              
              {pendingRatings.length > 1 && (
                <TouchableOpacity
                  style={styles.viewAllButton}
                  onPress={() => {
                    // Show a list of all pending ratings
                    Alert.alert(
                      'Pending Ratings',
                      pendingRatings.map((rental, index) => 
                        `${index + 1}. ${rental.productName} - ${rental.otherUserName}`
                      ).join('\n'),
                      [
                        { text: 'OK' },
                        { text: 'Rate First One', onPress: () => handleRateNow(pendingRatings[0]) }
                      ]
                    );
                  }}
                >
                  <Text style={styles.viewAllButtonText}>View All</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={handleDismiss}
          >
            <MaterialIcons name="close" size={20} color="#ffffff" />
          </TouchableOpacity>
        </LinearGradient>
      </View>

      {selectedRental && (
        <RatingPrompt
          rental={selectedRental}
          visible={showRatingModal}
          onClose={handleCloseModal}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
    borderRadius: 16,
    elevation: 8,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bannerGradient: {
    borderRadius: 16,
    padding: 16,
    position: 'relative',
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bannerText: {
    marginLeft: 12,
    flex: 1,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.9,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rateButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  rateButtonText: {
    color: '#FF6B6B',
    fontSize: 14,
    fontWeight: '600',
  },
  viewAllButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  viewAllButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  dismissButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
  },
});

export default RatingBanner;
