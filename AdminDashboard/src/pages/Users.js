import React, { useState, useEffect, useCallback } from 'react';
import { 
  Eye, 
  MapPin,
  Calendar,
  Star,
  Ban,
  CheckCircle
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        role: roleFilter !== 'all' ? roleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined
      };
      
      const response = await adminAPI.getUsers(params);
      // Filter out admin users
      const filteredUsers = response.data.users.filter(user => user.role !== 'admin');
      setUsers(filteredUsers);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [currentPage, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);


  const handleRoleFilter = (role) => {
    setRoleFilter(role);
    setCurrentPage(1);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handleSuspendUser = async (userId) => {
    if (window.confirm('Are you sure you want to suspend this user?')) {
      try {
        await adminAPI.suspendUser(userId, 'Suspended by admin');
        toast.success('User suspended successfully');
        // Update local state immediately
        setUsers(prevUsers => prevUsers.filter(user => user._id !== userId));
        fetchUsers();
      } catch (error) {
        toast.error('Failed to suspend user');
      }
    }
  };

  const handleUnbanUser = async (userId) => {
    if (window.confirm('Are you sure you want to unban this user?')) {
      try {
        await adminAPI.activateUser(userId);
        toast.success('User unbanned successfully');
        // Update local state immediately - add user back to the list
        setUsers(prevUsers => {
          const updatedUsers = prevUsers.map(user => 
            user._id === userId ? { ...user, status: 'active' } : user
          );
          return updatedUsers;
        });
        fetchUsers();
      } catch (error) {
        toast.error('Failed to unban user');
      }
    }
  };

  const handleViewUser = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleImageClick = (imageUrl, imageType) => {
    setSelectedImage({ url: imageUrl, type: imageType });
    setShowImageModal(true);
  };


  const getRoleBadge = (role) => {
    if (!role) {
      return (
        <Badge variant="default">
          Unknown
        </Badge>
      );
    }
    
    const variants = {
      admin: 'danger',
      owner: 'warning',
      renter: 'success'
    };
    return (
      <Badge variant={variants[role] || 'default'}>
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </Badge>
    );
  };

  const getStatusBadge = (status) => {
    if (!status) {
      return (
        <Badge variant="default">
          Unknown
        </Badge>
      );
    }
    
    const variants = {
      active: 'success',
      suspended: 'danger',
      pending: 'warning'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage user accounts, roles, and permissions
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <Card.Content className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => handleRoleFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Roles</option>
              <option value="owner">Owner</option>
              <option value="renter">Renter</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </Card.Content>
      </Card>

      {/* Users Table */}
      <Card>
        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-head">User</th>
                  <th className="table-head">Role</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Location</th>
                  <th className="table-head">Joined</th>
                  <th className="table-head">Rating</th>
                  <th className="table-head">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {users.map((user) => (
                  <tr key={user._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
                          {user.personalPicture ? (
                            <img 
                              src={`http://localhost:3000/uploads/${user.personalPicture}`}
                              alt="Profile"
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <span 
                            className="text-sm font-medium text-gray-700"
                            style={{ display: user.personalPicture ? 'none' : 'flex' }}
                          >
                            {(user.username || 'U').charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.username || 'Unknown User'}</p>
                          <p className="text-sm text-gray-500">{user.email || 'No email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      {getRoleBadge(user.role)}
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(user.status || 'active')}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="h-4 w-4 mr-1" />
                        {user.location || 'Not specified'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(user.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center">
                        <span className="text-sm font-medium">
                          {user.averageRating?.toFixed(1) || '0.0'}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">
                          ({user.totalRatings || 0})
                        </span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewUser(user)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {user.status === 'suspended' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUnbanUser(user._id)}
                            className="text-green-600 hover:text-green-700"
                            title="Unban User"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSuspendUser(user._id)}
                            className="text-red-600 hover:text-red-700"
                            title="Suspend User"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card.Content>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing page {currentPage} of {totalPages}
          </p>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">User Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowUserModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div 
                  className="h-16 w-16 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => selectedUser.personalPicture && handleImageClick(selectedUser.personalPicture, 'Profile')}
                >
                  {selectedUser.personalPicture ? (
                    <img 
                      src={`http://localhost:3000/uploads/${selectedUser.personalPicture}`}
                      alt="Profile"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <span 
                    className="text-xl font-medium text-gray-700"
                    style={{ display: selectedUser.personalPicture ? 'none' : 'flex' }}
                  >
                    {selectedUser.username.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h4 className="text-xl font-semibold">{selectedUser.username}</h4>
                  <p className="text-gray-500">{selectedUser.email}</p>
                  {selectedUser.personalPicture && (
                    <p className="text-xs text-gray-400 mt-1">Click profile picture to view full size</p>
                  )}
                  <div className="flex space-x-2 mt-2">
                    {getRoleBadge(selectedUser.role)}
                    {getStatusBadge(selectedUser.status || 'active')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="text-sm">{selectedUser.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Location</label>
                  <p className="text-sm">{selectedUser.location || 'Not provided'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Joined</label>
                  <p className="text-sm">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Rating</label>
                  <p className="text-sm">
                    {selectedUser.averageRating?.toFixed(1) || '0.0'} 
                    ({selectedUser.totalRatings || 0} reviews)
                  </p>
                </div>
              </div>

              {/* CNIC Picture Section */}
              {selectedUser.cnicPicture && (
                <div className="border-t pt-4">
                  <label className="text-sm font-medium text-gray-500 mb-2 block">CNIC Picture</label>
                  <div className="flex justify-center">
                    <div className="border border-gray-200 rounded-lg p-2 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
                      <img 
                        src={`http://localhost:3000/uploads/${selectedUser.cnicPicture}`}
                        alt="CNIC"
                        className="max-w-full h-auto max-h-64 rounded"
                        onClick={() => handleImageClick(selectedUser.cnicPicture, 'CNIC')}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'block';
                        }}
                      />
                      <div 
                        className="text-center text-gray-500 py-8"
                        style={{ display: 'none' }}
                      >
                        <p>Failed to load CNIC image</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 text-center mt-2">Click image to view full size</p>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4 border-t">
                {selectedUser.status === 'suspended' ? (
                  <Button
                    variant="success"
                    onClick={() => {
                      handleUnbanUser(selectedUser._id);
                      setShowUserModal(false);
                    }}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Unban
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    onClick={() => {
                      handleSuspendUser(selectedUser._id);
                      setShowUserModal(false);
                    }}
                  >
                    <Ban className="h-4 w-4 mr-2" />
                    Suspend
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Modal */}
      {showImageModal && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">{selectedImage.type} Image</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowImageModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="flex justify-center">
              <img 
                src={`http://localhost:3000/uploads/${selectedImage.url}`}
                alt={selectedImage.type}
                className="max-w-full h-auto max-h-[70vh] rounded"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
              <div 
                className="text-center text-gray-500 py-8"
                style={{ display: 'none' }}
              >
                <p>Failed to load image</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
