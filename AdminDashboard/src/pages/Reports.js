import React, { useState, useEffect, useCallback } from 'react';
import { 
  Filter, 
  Eye, 
  CheckCircle, 
  XCircle, 
  Clock,
  User,
  AlertCircle
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const Reports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        priority: priorityFilter !== 'all' ? priorityFilter : undefined,
        reason: reasonFilter !== 'all' ? reasonFilter : undefined
      };
      
      const response = await adminAPI.getReports(params);
      setReports(response.data.reports);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, priorityFilter, reasonFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);


  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handlePriorityFilter = (priority) => {
    setPriorityFilter(priority);
    setCurrentPage(1);
  };

  const handleReasonFilter = (reason) => {
    setReasonFilter(reason);
    setCurrentPage(1);
  };

  const handleViewReport = (report) => {
    setSelectedReport(report);
    setAdminNotes(report.adminNotes || '');
    setShowReportModal(true);
  };

  const handleUpdateStatus = async (reportId, status) => {
    try {
      await adminAPI.updateReportStatus(reportId, status, adminNotes);
      toast.success(`Report ${status} successfully`);
      setShowReportModal(false);
      fetchReports();
    } catch (error) {
      toast.error('Failed to update report status');
    }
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
      resolved: 'success',
      dismissed: 'danger'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getPriorityBadge = (priority) => {
    if (!priority) {
      return (
        <Badge variant="default">
          Medium
        </Badge>
      );
    }
    
    const variants = {
      low: 'success',
      medium: 'warning',
      high: 'danger',
      urgent: 'danger'
    };
    return (
      <Badge variant={variants[priority] || 'default'}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </Badge>
    );
  };

  const getSeverityBadge = (severity) => {
    if (!severity) {
      return (
        <Badge variant="default">
          Moderate
        </Badge>
      );
    }
    
    const variants = {
      minor: 'success',
      moderate: 'warning',
      severe: 'danger',
      critical: 'danger'
    };
    return (
      <Badge variant={variants[severity] || 'default'}>
        {severity.charAt(0).toUpperCase() + severity.slice(1)}
      </Badge>
    );
  };

  const getReasonText = (reason) => {
    const reasonMap = {
      'fake_profile': 'Fake Profile',
      'inappropriate_behavior': 'Inappropriate Behavior',
      'spam_scam': 'Spam/Scam',
      'harassment': 'Harassment',
      'poor_communication': 'Poor Communication',
      'payment_problems': 'Payment Problems',
      'damage_claims': 'Damage Claims',
      'safety_concerns': 'Safety Concerns',
      'fraudulent_listing': 'Fraudulent Listing',
      'no_show': 'No Show',
      'property_damage': 'Property Damage',
      'late_return': 'Late Return',
      'other': 'Other'
    };
    return reasonMap[reason] || reason;
  };

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports & Disputes</h1>
        <p className="mt-1 text-sm text-gray-500">
          Handle user reports and platform disputes
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {reports.filter(r => r.status === 'pending').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content className="p-4">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Dismissed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {reports.filter(r => r.status === 'dismissed').length}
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
                <p className="text-sm font-medium text-gray-500">Resolved</p>
                <p className="text-2xl font-bold text-gray-900">
                  {reports.filter(r => r.status === 'resolved').length}
                </p>
              </div>
            </div>
          </Card.Content>
        </Card>

      </div>

      {/* Filters */}
      <Card>
        <Card.Content className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => handlePriorityFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>

            {/* Reason Filter */}
            <select
              value={reasonFilter}
              onChange={(e) => handleReasonFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Reasons</option>
              <option value="fake_profile">Fake Profile</option>
              <option value="inappropriate_behavior">Inappropriate Behavior</option>
              <option value="spam_scam">Spam/Scam</option>
              <option value="harassment">Harassment</option>
              <option value="payment_problems">Payment Problems</option>
              <option value="damage_claims">Damage Claims</option>
              <option value="safety_concerns">Safety Concerns</option>
              <option value="other">Other</option>
            </select>
          </div>
        </Card.Content>
      </Card>

      {/* Reports Table */}
      <Card>
        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-head">Report</th>
                  <th className="table-head">Reporter</th>
                  <th className="table-head">Reported User</th>
                  <th className="table-head">Reason</th>
                  <th className="table-head">Priority</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Date</th>
                  <th className="table-head">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {reports.map((report) => (
                  <tr key={report._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <AlertCircle className="h-5 w-5 text-gray-500" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">#{report._id ? report._id.slice(-8) : 'Unknown'}</p>
                          <p className="text-sm text-gray-500">
                            {report.createdAt ? new Date(report.createdAt).toLocaleDateString() : 'Unknown date'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {report.reporterId?.username || 'Unknown'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {report.reportedUserId?.username || 'Unknown'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <p className="font-medium">{getReasonText(report.reason)}</p>
                        <p className="text-gray-500">{report.userType}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      {getPriorityBadge(report.priority)}
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(report.status)}
                    </td>
                    <td className="table-cell">
                      <div className="text-sm">
                        <p className="font-medium">
                          {report.createdAt ? new Date(report.createdAt).toLocaleDateString() : 'Unknown'}
                        </p>
                        <p className="text-gray-500">
                          {report.createdAt ? new Date(report.createdAt).toLocaleTimeString() : ''}
                        </p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewReport(report)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {report.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdateStatus(report._id, 'resolved')}
                              className="text-green-600 hover:text-green-700"
                              title="Resolve"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUpdateStatus(report._id, 'dismissed')}
                              className="text-red-600 hover:text-red-700"
                              title="Dismiss"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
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
          <div className="text-sm text-gray-500">
            Page {currentPage} of {totalPages}
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Report Details Modal */}
      {showReportModal && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Report Details</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowReportModal(false)}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-lg font-semibold">Report Information</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Report ID:</span>
                        <span className="text-sm font-medium">#{selectedReport._id.slice(-8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Status:</span>
                        {getStatusBadge(selectedReport.status)}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Priority:</span>
                        {getPriorityBadge(selectedReport.priority)}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Severity:</span>
                        {getSeverityBadge(selectedReport.severity)}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Reason:</span>
                        <span className="text-sm font-medium">{getReasonText(selectedReport.reason)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">User Type:</span>
                        <span className="text-sm font-medium">{selectedReport.userType}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-semibold">Parties Involved</h4>
                    <div className="mt-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Reporter:</span>
                        <span className="text-sm font-medium">{selectedReport.reporterId?.username || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Reported User:</span>
                        <span className="text-sm font-medium">{selectedReport.reportedUserId?.username || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Reviewed By:</span>
                        <span className="text-sm font-medium">{selectedReport.reviewedBy?.username || 'Not reviewed'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-semibold">Description</h4>
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">
                      {selectedReport.description || 'No description provided'}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-semibold">Admin Notes</h4>
                  <textarea
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg mt-2"
                    rows={3}
                    placeholder="Add admin notes..."
                  />
                </div>

                <div>
                  <h4 className="text-lg font-semibold">Timeline</h4>
                  <div className="mt-2 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Created:</span>
                      <span className="text-sm font-medium">
                        {selectedReport.createdAt ? new Date(selectedReport.createdAt).toLocaleString() : 'Unknown'}
                      </span>
                    </div>
                    {selectedReport.reviewedAt && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-500">Reviewed:</span>
                        <span className="text-sm font-medium">
                          {new Date(selectedReport.reviewedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                {selectedReport.status === 'pending' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => handleUpdateStatus(selectedReport._id, 'dismissed')}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Dismiss
                    </Button>
                    <Button
                      variant="success"
                      onClick={() => handleUpdateStatus(selectedReport._id, 'resolved')}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Resolve
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
