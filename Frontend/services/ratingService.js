import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://172.16.182.244:3000';

class RatingService {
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

    // Submit a rating and review
    async submitRating(rentalRequestId, rating, review) {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/api/ratings/submit`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    rentalRequestId,
                    rating,
                    review
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error submitting rating:', error);
            throw error;
        }
    }

    // Get pending ratings for the current user
    async getPendingRatings() {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/api/ratings/pending`, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching pending ratings:', error);
            throw error;
        }
    }

    // Get ratings for a specific user
    async getUserRatings(userId) {
        try {
            const headers = await this.getHeaders();
            const response = await fetch(`${this.baseURL}/api/ratings/user/${userId}`, {
                method: 'GET',
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching user ratings:', error);
            throw error;
        }
    }
}

export default new RatingService();
