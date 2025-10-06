import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  MessageSquare, 
  Send, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  User,
  Filter,
  Eye,
  Mail,
  Phone
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const Communications = () => {
  const [activeTab, setActiveTab] = useState('chat');
  const [chatMessages, setChatMessages] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [announcementData, setAnnouncementData] = useState({
    title: '',
    message: '',
    targetUsers: 'all',
    targetRoles: []
  });

  // Fetch chat messages
  const fetchChatMessages = useCallback(async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getChatMessages({
        page: 1,
        limit: 50,
        search: searchTerm
      });
      setChatMessages(response.data.messages || []);
    } catch (error) {
      console.error('Error fetching chat messages:', error);
      toast.error('Failed to load chat messages');
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  // Fetch support tickets
  const fetchSupportTickets = useCallback(async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getSupportTickets({
        page: 1,
        limit: 50
      });
      setSupportTickets(response.data.tickets || []);
    } catch (error) {
      console.error('Error fetching support tickets:', error);
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'chat') {
      fetchChatMessages();
    } else if (activeTab === 'tickets') {
      fetchSupportTickets();
    }
  }, [activeTab, fetchChatMessages, fetchSupportTickets]);

  const handleSendAnnouncement = async () => {
    try {
      await adminAPI.sendAnnouncement(announcementData);
      toast.success('Announcement sent successfully');
      setShowAnnouncementModal(false);
      setAnnouncementData({ title: '', message: '', targetUsers: 'all', targetRoles: [] });
    } catch (error) {
      console.error('Error sending announcement:', error);
      toast.error('Failed to send announcement');
    }
  };

  const handleUpdateTicketStatus = async (ticketId, status) => {
    try {
      await adminAPI.updateTicketStatus(ticketId, status);
      toast.success('Ticket status updated successfully');
      fetchSupportTickets();
    } catch (error) {
      console.error('Error updating ticket status:', error);
      toast.error('Failed to update ticket status');
    }
  };

  const getPriorityBadge = (priority) => {
    if (!priority) return <Badge variant="default">Unknown</Badge>;
    
    const variants = {
      high: 'danger',
      medium: 'warning',
      low: 'success'
    };
    return (
      <Badge variant={variants[priority] || 'default'}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </Badge>
    );
  };

  const getStatusBadge = (status) => {
    if (!status) return <Badge variant="default">Unknown</Badge>;
    
    const variants = {
      open: 'warning',
      in_progress: 'info',
      resolved: 'success',
      closed: 'default'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
      </Badge>
    );
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Communications Hub</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor chat messages and manage communications
          </p>
        </div>
      </div>


      {/* Chat Messages */}
      <div className="space-y-6">

          {/* Messages List */}
          <Card>
            <Card.Content className="p-0">
              {loading ? (
                <div className="flex justify-center items-center py-8">
                  <LoadingSpinner />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                                         <thead className="bg-gray-50">
                       <tr>
                         <th className="table-head">Sender</th>
                         <th className="table-head">Receiver</th>
                         <th className="table-head">Message</th>
                         <th className="table-head">Product</th>
                         <th className="table-head">Date</th>
                         <th className="table-head">Actions</th>
                       </tr>
                     </thead>
                    <tbody className="divide-y divide-gray-200">
                      {chatMessages.map((message) => (
                        <tr key={message._id} className="hover:bg-gray-50">
                                                     <td className="table-cell">
                             <div className="flex items-center">
                               <div className="h-8 w-8 bg-gray-300 rounded-full flex items-center justify-center">
                                 <User className="h-4 w-4 text-gray-600" />
                               </div>
                               <div className="ml-3">
                                 <p className="text-sm font-medium text-gray-900">
                                   {message.sender?.username || 'Unknown User'}
                                 </p>
                               </div>
                             </div>
                           </td>
                           <td className="table-cell">
                             <div className="flex items-center">
                               <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                                 <User className="h-4 w-4 text-blue-600" />
                               </div>
                               <div className="ml-3">
                                 <p className="text-sm font-medium text-gray-900">
                                   {message.receiver?.username || 'Unknown User'}
                                 </p>
                               </div>
                             </div>
                           </td>
                           <td className="table-cell">
                             <p className="text-sm text-gray-900 max-w-xs truncate">
                               {message.content}
                             </p>
                           </td>
                          <td className="table-cell">
                            <p className="text-sm text-gray-900">
                              {message.productContext?.name || 'N/A'}
                            </p>
                          </td>
                          <td className="table-cell">
                            <p className="text-sm text-gray-500">
                              {formatDate(message.createdAt)}
                            </p>
                          </td>
                          <td className="table-cell">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedMessage(message)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Content>
          </Card>
        </div>
      )}


      {/* Message Details Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold">Message Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedMessage(null)}
              >
                ×
              </Button>
            </div>
                         <div className="space-y-4">
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="text-sm font-medium text-gray-500">Sender</label>
                   <p className="text-sm text-gray-900">
                     {selectedMessage.sender?.username || 'Unknown User'}
                   </p>
                 </div>
                 <div>
                   <label className="text-sm font-medium text-gray-500">Receiver</label>
                   <p className="text-sm text-gray-900">
                     {selectedMessage.receiver?.username || 'Unknown User'}
                   </p>
                 </div>
               </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Message</label>
                <p className="text-sm text-gray-900 p-3 bg-gray-50 rounded">
                  {selectedMessage.content}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Product Context</label>
                <p className="text-sm text-gray-900">
                  {selectedMessage.productContext?.name || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Date</label>
                <p className="text-sm text-gray-900">
                  {formatDate(selectedMessage.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  );
};

export default Communications;
