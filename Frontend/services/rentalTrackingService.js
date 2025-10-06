import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://172.16.182.244:3000';

class RentalTrackingService {
    constructor() {
        this.baseURL = API_BASE_URL;
    }

    // Get auth token from storage
    async getAuthToken() {
        try {
            return await AsyncStorage.getItem('token');
        } catch (error) {
            console.error('Error getting auth token:', error);
            return null;
        }
    }

    // Get headers with authentication
    async getHeaders() {
        const token = await this.getAuthToken();
        const headers = {
            'Content-Type': 'application/json',
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        return headers;
    }

    // Get all rental requests for the current user
    async getRentalRequests(role = null) {
        try {
            const headers = await this.getHeaders();
            
            // Build URL with role parameter if provided
            let url = `${this.baseURL}/rentalRequests`;
            if (role) {
                url += `?role=${role}`;
            }
            
            console.log('=== RENTAL TRACKING SERVICE DEBUG ===');
            console.log('Fetching rental requests with role:', role);
            console.log('URL:', url);
            
            const response = await fetch(url, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log(`Found ${data.length} rental requests for role: ${role}`);
            
            return data;
        } catch (error) {
            console.error('Error fetching rental requests:', error);
            throw error;
        }
    }

    // Get rental statistics
    async getRentalStats(role = null) {
        try {
            const headers = await this.getHeaders();
            
            // Build URL with role parameter if provided
            let url = `${this.baseURL}/rentalRequests/stats`;
            if (role) {
                url += `?role=${role}`;
            }
            
            console.log('=== RENTAL STATS SERVICE DEBUG ===');
            console.log('Fetching rental stats with role:', role);
            console.log('URL:', url);
            
            const response = await fetch(url, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Rental stats received:', data);
            
            return data;
        } catch (error) {
            console.error('Error fetching rental stats:', error);
            throw error;
        }
    }

    // Update rental request status
    async updateRentalStatus(rentalRequestId, status, rentalDuration = null, ownerID = null) {
        try {
            const headers = await this.getHeaders();
            const body = { status };
            
            if (rentalDuration) {
                body.rentalDuration = rentalDuration;
            }
            
            if (ownerID) {
                body.ownerID = ownerID;
            }

            console.log('=== UPDATE RENTAL STATUS DEBUG ===');
            console.log('Rental request ID:', rentalRequestId);
            console.log('Status:', status);
            console.log('Rental duration:', rentalDuration);
            console.log('Owner ID:', ownerID);
            console.log('Request body:', body);

            const response = await fetch(`${this.baseURL}/rentalRequests/${rentalRequestId}/status`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error updating rental status:', error);
            throw error;
        }
    }

    // Cancel scheduled rental request (for owners)
    async cancelScheduledRentalRequest(rentalRequestId, ownerID = null) {
        try {
            const headers = await this.getHeaders();
            
            const body = {};
            if (ownerID) {
                body.ownerID = ownerID;
            }
            
            console.log('=== CANCEL SCHEDULED RENTAL REQUEST DEBUG ===');
            console.log('Rental request ID:', rentalRequestId);
            console.log('Owner ID:', ownerID);
            console.log('Request body:', body);

            const response = await fetch(`${this.baseURL}/rentalRequests/${rentalRequestId}/cancel`, {
                method: 'PUT',
                headers,
                body: Object.keys(body).length > 0 ? JSON.stringify(body) : undefined,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error cancelling scheduled rental request:', error);
            throw error;
        }
    }

    // Delete rental request (for renters)
    async deleteRentalRequest(rentalRequestId, renterID = null) {
        try {
            const headers = await this.getHeaders();
            
            console.log('=== DELETE RENTAL REQUEST DEBUG ===');
            console.log('Rental request ID:', rentalRequestId);
            console.log('Renter ID:', renterID);

            let url = `${this.baseURL}/rentalRequests/${rentalRequestId}`;
            if (renterID) {
                url += `?renterID=${renterID}`;
            }

            const response = await fetch(url, {
                method: 'DELETE',
                headers,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error deleting rental request:', error);
            throw error;
        }
    }

    // Get tracking system status
    async getTrackingStatus() {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/api/tracking/status`, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching tracking status:', error);
            throw error;
        }
    }

    // Manually trigger rental check
    async triggerRentalCheck() {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/api/tracking/check`, {
                method: 'POST',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error triggering rental check:', error);
            throw error;
        }
    }

    // Migrate existing rental requests to tracking format
    async migrateRentalRequests() {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/rentalRequests/migrate`, {
                method: 'POST',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error migrating rental requests:', error);
            throw error;
        }
    }

    // Fix existing rental requests that are missing tracking data
    async fixExistingRentalRequests() {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/rentalRequests/fix-existing`, {
                method: 'POST',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error fixing rental requests:', error);
            throw error;
        }
    }

    // Get active rentals (rentals that are currently ongoing)
    async getActiveRentals() {
        try {
            const rentalRequests = await this.getRentalRequests();
            return rentalRequests.filter(rental => rental.status === 'active' || rental.status === 'accepted');
        } catch (error) {
            console.error('Error fetching active rentals:', error);
            throw error;
        }
    }

    // Get completed rentals
    async getCompletedRentals() {
        try {
            const rentalRequests = await this.getRentalRequests();
            return rentalRequests.filter(rental => rental.status === 'completed');
        } catch (error) {
            console.error('Error fetching completed rentals:', error);
            throw error;
        }
    }

    // Calculate remaining time for an active rental
    calculateRemainingTime(endDate) {
        if (!endDate) return null;
        
        const now = new Date();
        const end = new Date(endDate);
        const diff = end - now;
        
        if (diff <= 0) return 'Completed';
        
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        if (days > 0) {
            return `${days}d ${hours}h remaining`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m remaining`;
        } else {
            return `${minutes}m remaining`;
        }
    }

    // Format rental duration for display
    formatRentalDuration(startDate, endDate, rentalDuration, status) {
        console.log('formatRentalDuration called with:', {
            startDate,
            endDate,
            rentalDuration,
            status,
            startDateType: typeof startDate,
            endDateType: typeof endDate,
            rentalDurationType: typeof rentalDuration
        });
        
        // If we have start and end dates, calculate from them
        if (startDate && endDate) {
            console.log('Using start and end dates for calculation');
            const start = new Date(startDate);
            const end = new Date(endDate);
            const diff = end - start;
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const result = `${days} day${days !== 1 ? 's' : ''}`;
            console.log('Calculated duration from dates:', result);
            return result;
        }
        
        // If we have rentalDuration field, use that
        if (rentalDuration) {
            console.log('Using rentalDuration field:', rentalDuration);
            const result = `${rentalDuration} day${rentalDuration !== 1 ? 's' : ''}`;
            console.log('Duration from rentalDuration field:', result);
            return result;
        }
        
        // For pending requests, show that duration will be set when accepted
        if (status === 'pending') {
            console.log('Status is pending, showing "Duration to be set"');
            return 'Duration to be set';
        }
        
        // For rejected requests
        if (status === 'rejected') {
            console.log('Status is rejected, showing "Request rejected"');
            return 'Request rejected';
        }
        
        // Default fallback
        console.log('No conditions met, showing "N/A"');
        return 'N/A';
    }
}

export default new RentalTrackingService(); 