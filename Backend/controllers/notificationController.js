import Notification from '../models/notificationModel.js';

export const createNotification = async (userId, message, renterRequestID) => {
    try {
        const notification = new Notification({
            userID: userId, 
            message: message,
            renterRequestID: renterRequestID,
            seen: false, 
        });

        await notification.save();
        // console.log('Notification created for user');
    } catch (error) {
        console.error('Error creating notification:', error.message);
    }
};

export const getNotifications = async (req, res) => {
    const userId  = req.userId; 

    try {
        const notifications = await Notification.find({ userID: userId })
            .populate('renterRequestID')
            .populate('userID') 
            .sort({ createdAt: -1 }); 

        res.status(200).json(notifications);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const markNotificationAsSeen = async (req, res) => {
    const { notificationId } = req.params;

    try {
        const notification = await Notification.findById(notificationId);
        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        notification.seen = true;
        await notification.save();

        res.status(200).json({ message: 'Notification marked as seen', notification });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
