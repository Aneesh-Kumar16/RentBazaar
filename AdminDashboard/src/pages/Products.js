import React, { useState, useEffect, useCallback } from 'react';
import { 
  Eye, 
  CheckCircle, 
  XCircle, 
  Package,
  Calendar,
  MapPin,
  User
} from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import Badge from '../components/UI/Badge';
import LoadingSpinner from '../components/UI/LoadingSpinner';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 10,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined
      };
      
      const response = await adminAPI.getProducts(params);
      setProducts(response.data.products);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);


  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const handleCategoryFilter = (category) => {
    setCategoryFilter(category);
    setCurrentPage(1);
  };

  const handleApproveProduct = async (productId) => {
    if (window.confirm('Are you sure you want to approve this product?')) {
      try {
        await adminAPI.approveProduct(productId);
        toast.success('Product approved successfully');
        fetchProducts();
      } catch (error) {
        toast.error('Failed to approve product');
      }
    }
  };

  const handleRejectProduct = async (productId) => {
    if (window.confirm('Are you sure you want to reject this product?')) {
      try {
        await adminAPI.rejectProduct(productId, 'Rejected by admin');
        toast.success('Product rejected successfully');
        fetchProducts();
      } catch (error) {
        toast.error('Failed to reject product');
      }
    }
  };

  const handleViewProduct = (product) => {
    console.log('Product data:', product);
    console.log('Product image:', product.image);
    setSelectedProduct(product);
    setShowProductModal(true);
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
      available: 'success',
      rented: 'danger',
      scheduled: 'warning',
      pending: 'warning',
      approved: 'success',
      rejected: 'danger',
      active: 'success',
      inactive: 'default'
    };
    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading && products.length === 0) {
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
          <h1 className="text-2xl font-bold text-gray-900">Product Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product listings and approvals
          </p>
        </div>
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
              <option value="available">Available</option>
              <option value="rented">Rented</option>
              <option value="scheduled">Scheduled</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => handleCategoryFilter(e.target.value)}
              className="input"
            >
              <option value="all">All Categories</option>
              <option value="electronics">Electronics</option>
              <option value="furniture">Furniture</option>
              <option value="vehicles">Vehicles</option>
              <option value="tools">Tools</option>
              <option value="other">Other</option>
            </select>
          </div>
        </Card.Content>
      </Card>

      {/* Products Table */}
      <Card>
        <Card.Content className="p-0">
          <div className="overflow-x-auto">
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-head">Product</th>
                  <th className="table-head">Owner</th>
                  <th className="table-head">Category</th>
                  <th className="table-head">Price</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Location</th>
                  <th className="table-head">Created</th>
                  <th className="table-head">Actions</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {products.map((product) => (
                  <tr key={product._id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center space-x-3">
                        <div className="h-12 w-12 bg-gray-300 rounded-lg flex items-center justify-center overflow-hidden">
                          {product.image && product.image !== '' ? (
                            <img 
                              src={`${API_BASE_URL}/uploads/${product.image}`}
                              alt={product.name || 'Product image'}
                              className="w-full h-full object-cover rounded-lg"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div className={`${product.image && product.image !== '' ? 'hidden' : 'flex'} items-center justify-center w-full h-full`}>
                            <Package className="h-6 w-6 text-gray-500" />
                          </div>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{product.name || 'Unnamed Product'}</p>
                          <p className="text-sm text-gray-500 line-clamp-1">{product.description || 'No description'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {product.ownerID?.username || 'Unknown'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <Badge variant="outline">
                        {product.category || 'Uncategorized'}
                      </Badge>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm font-medium">
                        <span className="text-lg font-bold mr-1">₨</span>
                        {product.price || '0'}
                      </div>
                    </td>
                    <td className="table-cell">
                      {getStatusBadge(product.status)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="h-4 w-4 mr-1" />
                        {product.location || 'Not specified'}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-1" />
                        {new Date(product.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewProduct(product)}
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

      {/* Product Details Modal */}
      {showProductModal && selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Product Details</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowProductModal(false)}
              >
                ×
              </Button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <div className="h-64 bg-gray-200 rounded-lg flex items-center justify-center mb-4 overflow-hidden">
                    {selectedProduct.image && selectedProduct.image !== '' ? (
                      <img 
                        src={`${API_BASE_URL}/uploads/${selectedProduct.image}`}
                        alt={selectedProduct.name || 'Product image'}
                        className="w-full h-full object-cover rounded-lg"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          console.log('Image failed to load:', selectedProduct.image);
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                        onLoad={() => {
                          console.log('Image loaded successfully:', selectedProduct.image);
                        }}
                      />
                    ) : null}
                    <div className={`${selectedProduct.image && selectedProduct.image !== '' ? 'hidden' : 'flex'} items-center justify-center w-full h-full`}>
                      <Package className="h-16 w-16 text-gray-400" />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xl font-semibold">{selectedProduct.name || 'Unnamed Product'}</h4>
                    <p className="text-gray-500">{selectedProduct.description || 'No description'}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-500">Price</label>
                      <p className="text-lg font-semibold">₨ {selectedProduct.price || '0'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Category</label>
                      <p className="text-sm">{selectedProduct.category || 'Uncategorized'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Owner</label>
                      <p className="text-sm">{selectedProduct.ownerID?.username || 'Unknown'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Location</label>
                      <p className="text-sm">{selectedProduct.location || 'Not specified'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Status</label>
                      <div className="mt-1">
                        {getStatusBadge(selectedProduct.status)}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-500">Created</label>
                      <p className="text-sm">{selectedProduct.createdAt ? new Date(selectedProduct.createdAt).toLocaleDateString() : 'Unknown'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setShowProductModal(false)}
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

export default Products;
