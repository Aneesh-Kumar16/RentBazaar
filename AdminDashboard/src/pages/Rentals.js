import React, { useState, useEffect, useCallback } from 'react';
import { 
  Eye, 
  CheckCircle, 
  XCircle, 
  Clock,
  Calendar,
  User,
  Package,
  MapPin,
  AlertTriangle
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const Rentals = () => {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRental, setSelectedRental] = useState(null);
  const [showRentalModal, setShowRentalModal] = useState(false);

  const fetchRentals = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        type: typeFilter !== 'all' ? typeFilter : undefined
      };
      
      const response = await adminAPI.getRentals(params);
      setRentals(response.data.rentals);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching rentals:', error);
      toast.error('Failed to load rentals');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, typeFilter]);

  useEffect(() => {
    fetchRentals();
  }, [fetchRentals]);


  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handleTypeFilter = (type) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  const handleUpdateRentalStatus = async (rentalId, status) => {
    if (window.confirm(`Are you sure you want to ${status} this rental?`)) {
      try {
        await adminAPI.updateRentalStatus(rentalId, status);
        toast.success(`Rental ${status} successfully`);
        fetchRentals();
      } catch (error) {
        toast.error(`Failed to ${status} rental`);
      }
    }
  };

  const handleInterveneRental = async (rentalId) => {
    try {
      await adminAPI.interveneRental(rentalId, 'Admin intervention');
      toast.success('Rental intervention initiated');
      fetchRentals();
    } catch (error) {
      toast.error('Failed to intervene in rental');
    }
  };

  const handleViewRental = (rental) => {
    console.log('Viewing rental:', rental);
    console.log('Product data:', rental.product);
    console.log('Product location:', rental.product?.location);
    setSelectedRental(rental);
    setShowRentalModal(true);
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
      pending: 'warning',
      active: 'success',
      completed: 'success',
      cancelled: 'danger',
      disputed: 'danger',
      expired: 'default'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };


  if (loading && rentals.length === 0) {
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
          <h1 className="text-2xl font-bold text-gray-900">Rental Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage rental requests and transactions
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {rentals.filter(r => r.status === 'pending').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active</p>
                <p className="text-2xl font-bold text-gray-900">
                  {rentals.filter(r => r.status === 'active').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {rentals.filter(r => r.status === 'completed').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Disputed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {rentals.filter(r => r.status === 'disputed').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <Card.Content className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="disputed">Disputed</option>
              <option value="expired">Expired</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => handleTypeFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Types</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="custom">Custom</option>
            </select>
          </div>
        </Card.Content>
      </Card>

      {/* Rentals Table */}
      <Card>
        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-head">Rental</th>
                  <th className="table-head">Renter</th>
                  <th className="table-head">Owner</th>
                  <th className="table-head">Product</th>
                  <th className="table-head">Duration</th>
                  <th className="table-head">Amount</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {rentals.map((rental) => (
                  <tr key={rental._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">#{rental._id ? rental._id.slice(-8) : 'Unknown'}</p>
                          <p className="text-sm text-gray-500">
                            {rental.createdAt ? new Date(rental.createdAt).toLocaleDateString() : 'Unknown date'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {rental.renter?.username || 'Unknown'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {rental.owner?.username || 'Unknown'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <Package className="h-4 w-4 mr-1" />
                        {rental.product?.name || 'Unknown Product'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <p className="font-medium">
                          {rental.scheduledStartDate && rental.scheduledEndDate ? 
                            `${new Date(rental.scheduledStartDate).toLocaleDateString()} - ${new Date(rental.scheduledEndDate).toLocaleDateString()}` :
                            rental.startDate && rental.endDate ?
                            `${new Date(rental.startDate).toLocaleDateString()} - ${new Date(rental.endDate).toLocaleDateString()}` :
                            'Not set'
                          }
                        </p>
                        <p className="text-gray-500">
                          {rental.durationText || 'N/A days'}
                        </p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm font-medium">
                        <span className="text-lg font-bold mr-1">₨</span>
                        {rental.totalAmount || rental.rentalPrice || '0'}
                      </div>
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(rental.status)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewRental(rental)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {rental.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdateRentalStatus(rental._id, 'active')}
                              className="text-green-600 hover:text-green-700"
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdateRentalStatus(rental._id, 'cancelled')}
                              className="text-red-600 hover:text-red-700"
                              title="Cancel"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {rental.status === 'disputed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleInterveneRental(rental._id)}
                            className="text-orange-600 hover:text-orange-700"
                            title="Intervene"
                          >
                            <AlertTriangle className="h-4 w-4" />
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

      {/* Rental Details Modal */}
      {showRentalModal && selectedRental && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Rental Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRentalModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-lg font-semibold">Rental Information</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Rental ID:</span>
                        <span className="text-sm font-medium">#{selectedRental._id.slice(-8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Status:</span>
                        {getStatusBadge(selectedRental.status)}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Amount:</span>
                        <span className="text-sm font-medium">₨ {selectedRental.totalAmount || selectedRental.rentalPrice || '0'}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-semibold">Parties</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Renter:</span>
                        <span className="text-sm font-medium">{selectedRental.renter?.username || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Owner:</span>
                        <span className="text-sm font-medium">{selectedRental.owner?.username || 'Unknown'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-lg font-semibold">Product Details</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Product:</span>
                        <span className="text-sm font-medium">{selectedRental.product?.name || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Category:</span>
                        <span className="text-sm font-medium">{selectedRental.product?.category || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Location:</span>
                        <span className="text-sm font-medium">{selectedRental.product?.location || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-semibold">Timeline</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Start Date:</span>
                        <span className="text-sm font-medium">
                          {selectedRental.scheduledStartDate ? 
                            new Date(selectedRental.scheduledStartDate).toLocaleDateString() :
                            selectedRental.startDate ? 
                            new Date(selectedRental.startDate).toLocaleDateString() : 
                            'Not set'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">End Date:</span>
                        <span className="text-sm font-medium">
                          {selectedRental.scheduledEndDate ? 
                            new Date(selectedRental.scheduledEndDate).toLocaleDateString() :
                            selectedRental.endDate ? 
                            new Date(selectedRental.endDate).toLocaleDateString() : 
                            'Not set'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Duration:</span>
                        <span className="text-sm font-medium">{selectedRental.durationText || 'N/A days'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                {selectedRental.status === 'pending' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        handleUpdateRentalStatus(selectedRental._id, 'cancelled');
                        setShowRentalModal(false);
                      }}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      variant="success"
                      onClick={() => {
                        handleUpdateRentalStatus(selectedRental._id, 'active');
                        setShowRentalModal(false);
                      }}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                  </>
                )}
                {selectedRental.status === 'disputed' && (
                  <Button
                    variant="warning"
                    onClick={() => {
                      handleInterveneRental(selectedRental._id);
                      setShowRentalModal(false);
                    }}
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Intervene
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rentals;
