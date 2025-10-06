import { checkCompletedRentals, activateScheduledRentals } from '../controllers/rentalRequestController.js';

class RentalTracker {
    constructor() {
        this.checkInterval = null;
        this.isRunning = false;
    }

    // Start the rental tracking system
    start() {
        if (this.isRunning) {
            console.log('Rental tracker is already running');
            return;
        }

        console.log('Starting rental tracker...');
        this.isRunning = true;

        // Check for completed rentals and activate scheduled rentals every hour
        this.checkInterval = setInterval(async () => {
            try {
                const completedCount = await checkCompletedRentals();
                const activatedCount = await activateScheduledRentals();
                
                if (completedCount > 0) {
                    console.log(`Processed ${completedCount} completed rentals`);
                }
                if (activatedCount > 0) {
                    console.log(`Activated ${activatedCount} scheduled rentals`);
                }
            } catch (error) {
                console.error('Error in rental tracker:', error);
            }
        }, 60 * 60 * 1000); // Check every hour

        // Also check immediately when starting
        this.performInitialCheck();
    }

    // Stop the rental tracking system
    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        this.isRunning = false;
        console.log('Rental tracker stopped');
    }

    // Perform initial check when the system starts
    async performInitialCheck() {
        try {
            console.log('Performing initial rental check...');
            const completedCount = await checkCompletedRentals();
            const activatedCount = await activateScheduledRentals();
            
            if (completedCount > 0) {
                console.log(`Initial check: Processed ${completedCount} completed rentals`);
            }
            if (activatedCount > 0) {
                console.log(`Initial check: Activated ${activatedCount} scheduled rentals`);
            }
        } catch (error) {
            console.error('Error in initial rental check:', error);
        }
    }

    // Manually trigger a check (useful for testing or immediate processing)
    async manualCheck() {
        try {
            const completedCount = await checkCompletedRentals();
            const activatedCount = await activateScheduledRentals();
            
            console.log(`Manual check: Processed ${completedCount} completed rentals`);
            console.log(`Manual check: Activated ${activatedCount} scheduled rentals`);
            
            return { completed: completedCount, activated: activatedCount };
        } catch (error) {
            console.error('Error in manual rental check:', error);
            return { completed: 0, activated: 0 };
        }
    }

    // Get the current status of the tracker
    getStatus() {
        return {
            isRunning: this.isRunning,
            checkInterval: this.checkInterval ? 'active' : 'inactive'
        };
    }
}

// Create a singleton instance
const rentalTracker = new RentalTracker();

export default rentalTracker; 