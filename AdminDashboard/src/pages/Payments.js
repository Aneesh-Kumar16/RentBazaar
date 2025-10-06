import React, { useState, useEffect, useCallback } from 'react';
import { 
  Eye, 
  CheckCircle,
  Clock,
  CreditCard,
  DollarSign
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        paymentStatus: paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined
      };
      
      const response = await adminAPI.getPayments(params);
      setPayments(response.data.payments);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, paymentStatusFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await adminAPI.getPaymentStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching payment stats:', error);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
    fetchStats();
  }, [fetchPayments, fetchStats]);

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handlePaymentStatusFilter = (status) => {
    setPaymentStatusFilter(status);
    setCurrentPage(1);
  };


  const handleViewPayment = (payment) => {
    console.log('Payment data:', payment);
    console.log('Payment amount:', payment.paymentAmount);
    console.log('Payment method:', payment.paymentMethod);
    setSelectedPayment(payment);
    setShowPaymentModal(true);
  };

  const getStatusBadge = (status) => {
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

  const getPaymentStatusBadge = (status) => {
    const variants = {
      pending: 'warning',
      confirmed: 'success',
      rejected: 'danger'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };


  if (loading && payments.length === 0) {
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
          <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage processed payment receipts and transactions
          </p>
          <p className="mt-1 text-xs text-blue-600">
            Only showing payments with submitted receipts
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <Card.Content className="p-4">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <CreditCard className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Payments</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalPayments}</p>
                </div>
              </div>
            </Card.Content>
          </Card>

          <Card>
            <Card.Content className="p-4">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Pending</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.pendingPayments}</p>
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
                  <p className="text-sm font-medium text-gray-500">Confirmed</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.confirmedPayments}</p>
                </div>
              </div>
            </Card.Content>
          </Card>

          <Card>
            <Card.Content className="p-4">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <DollarSign className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Amount</p>
                  <p className="text-2xl font-bold text-gray-900">Rs {stats.totalAmount.toFixed(2)}</p>
                </div>
              </div>
            </Card.Content>
          </Card>
        </div>
      )}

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
              <option value="all">All Rental Status</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {/* Payment Status Filter */}
            <select
              value={paymentStatusFilter}
              onChange={(e) => handlePaymentStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Payment Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </Card.Content>
      </Card>

      {/* Payments Table */}
      <Card>
        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-head">Payment ID</th>
                  <th className="table-head">Renter</th>
                  <th className="table-head">Owner</th>
                  <th className="table-head">Product</th>
                  <th className="table-head">Amount</th>
                  <th className="table-head">Method</th>
                  <th className="table-head">Rental Status</th>
                  <th className="table-head">Payment Status</th>
                  <th className="table-head">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {payments.map((payment) => (
                  <tr key={payment._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <CreditCard className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">#{payment._id ? payment._id.slice(-8) : 'Unknown'}</p>
                          <p className="text-sm text-gray-500">
                            {payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : 'Unknown date'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-600">
                            {payment.renterID?.username?.charAt(0).toUpperCase() || 'R'}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {payment.renterID?.username || 'Unknown Renter'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {payment.renterID?.email || 'No email'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-green-600">
                            {payment.ownerID?.username?.charAt(0).toUpperCase() || 'O'}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {payment.ownerID?.username || 'Unknown Owner'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {payment.ownerID?.email || 'No email'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm text-gray-900">
                        {payment.productID?.name || 'Unknown Product'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {payment.productID?.category || 'N/A'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm font-medium">
                        <span className="text-lg font-bold mr-1">Rs</span>
                        {payment.paymentAmount || payment.productID?.price || '0'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm text-gray-900">
                        {payment.paymentMethod || 'Cash'}
                      </div>
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(payment.status)}
                    </td>
                    <td className="table-cell">
                      {getPaymentStatusBadge(payment.paymentStatus)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewPayment(payment)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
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

      {/* Payment Details Modal */}
      {showPaymentModal && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Payment Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPaymentModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-lg font-semibold">Payment Information</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Payment ID:</span>
                        <span className="text-sm font-medium">#{selectedPayment._id.slice(-8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Amount:</span>
                        <span className="text-sm font-medium">
                          Rs {selectedPayment.paymentAmount || selectedPayment.productID?.price || '0'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Method:</span>
                        <span className="text-sm font-medium">
                          {selectedPayment.paymentMethod || 'Cash'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Status:</span>
                        {getPaymentStatusBadge(selectedPayment.paymentStatus)}
                      </div>
                      {selectedPayment.paymentNotes && (
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-500">Notes:</span>
                          <span className="text-sm font-medium">{selectedPayment.paymentNotes}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-semibold">Parties Involved</h4>
                    <div className="mt-4 space-y-4">
                      {/* Renter Information */}
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-lg font-medium text-blue-600">
                              {selectedPayment.renterID?.username?.charAt(0).toUpperCase() || 'R'}
                            </span>
                          </div>
                          <div>
                            <h5 className="font-semibold text-blue-900">Renter</h5>
                            <p className="text-sm text-blue-700">{selectedPayment.renterID?.username || 'Unknown Renter'}</p>
                          </div>
                        </div>
                        <div className="text-sm text-blue-600">
                          <p><strong>Email:</strong> {selectedPayment.renterID?.email || 'No email provided'}</p>
                          <p><strong>Phone:</strong> {selectedPayment.renterID?.phone || 'No phone provided'}</p>
                        </div>
                      </div>

                      {/* Owner Information */}
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-lg font-medium text-green-600">
                              {selectedPayment.ownerID?.username?.charAt(0).toUpperCase() || 'O'}
                            </span>
                          </div>
                          <div>
                            <h5 className="font-semibold text-green-900">Owner</h5>
                            <p className="text-sm text-green-700">{selectedPayment.ownerID?.username || 'Unknown Owner'}</p>
                          </div>
                        </div>
                        <div className="text-sm text-green-600">
                          <p><strong>Email:</strong> {selectedPayment.ownerID?.email || 'No email provided'}</p>
                          <p><strong>Phone:</strong> {selectedPayment.ownerID?.phone || 'No phone provided'}</p>
                        </div>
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
                        <span className="text-sm font-medium">{selectedPayment.productID?.name || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Category:</span>
                        <span className="text-sm font-medium">{selectedPayment.productID?.category || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Price:</span>
                        <span className="text-sm font-medium">Rs {selectedPayment.productID?.price || '0'}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-semibold">Timeline</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Created:</span>
                        <span className="text-sm font-medium">
                          {selectedPayment.createdAt ? new Date(selectedPayment.createdAt).toLocaleDateString() : 'Unknown'}
                        </span>
                      </div>
                      {selectedPayment.paymentConfirmedAt && (
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-500">Confirmed:</span>
                          <span className="text-sm font-medium">
                            {new Date(selectedPayment.paymentConfirmedAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Receipt Image */}
              {selectedPayment.paymentReceipt && (
                <div>
                  <h4 className="text-lg font-semibold mb-2">Payment Receipt</h4>
                  <div className="border rounded-lg p-4">
                    <img
                      src={`http://172.16.182.244:3000/uploads/${selectedPayment.paymentReceipt}`}
                      alt="Payment Receipt"
                      className="max-w-full h-auto max-h-96 mx-auto rounded"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                    <div className="text-center text-gray-500 hidden">
                      <p>Receipt image could not be loaded</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
