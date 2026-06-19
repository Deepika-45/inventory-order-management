import React, { useState, useEffect } from 'react';

export default function OrderList({ apiBaseUrl }) {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = orders.filter((o) => {
    const customerName = o.customer ? o.customer.name.toLowerCase() : '';
    const orderId = o.id.toString();
    const search = searchTerm.toLowerCase();
    return customerName.includes(search) || orderId.includes(search);
  });

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Create Order Form state
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([
    { product_id: '', quantity: 1, unitPrice: 0, availableStock: 0, name: '' }
  ]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchOrders(), fetchProducts(), fetchCustomers()]);
    } catch (err) {
      console.error(err);
      setError('Could not connect to the API to load order data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    const res = await fetch(`${apiBaseUrl}/orders`);
    if (!res.ok) throw new Error('Failed to fetch orders');
    const data = await res.json();
    setOrders(data);
  };

  const fetchProducts = async () => {
    const res = await fetch(`${apiBaseUrl}/products`);
    if (!res.ok) throw new Error('Failed to fetch products');
    const data = await res.json();
    setProducts(data);
  };

  const fetchCustomers = async () => {
    const res = await fetch(`${apiBaseUrl}/customers`);
    if (!res.ok) throw new Error('Failed to fetch customers');
    const data = await res.json();
    setCustomers(data);
  };

  const openCreateModal = () => {
    setSelectedCustomerId('');
    setOrderItems([{ product_id: '', quantity: 1, unitPrice: 0, availableStock: 0, name: '' }]);
    setError('');
    // Refresh products catalog to get latest stock levels
    fetchProducts();
    setIsCreateModalOpen(true);
  };

  const viewOrderDetails = async (orderId) => {
    try {
      setError('');
      const res = await fetch(`${apiBaseUrl}/orders/${orderId}`);
      if (!res.ok) throw new Error('Failed to fetch order details');
      const data = await res.json();
      setSelectedOrder(data);
      setIsDetailsModalOpen(true);
    } catch (err) {
      console.error(err);
      setError('Could not open order details.');
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel/delete this order? This will restore the items back into inventory stock.')) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${apiBaseUrl}/orders/${orderId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to cancel order.');
      }
      setSuccess('Order cancelled successfully. Stock levels have been restored.');
      // Refresh both orders and products
      fetchInitialData();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to cancel order.');
    }
  };

  // Order item changes
  const handleItemProductChange = (index, productId) => {
    const product = products.find((p) => p.id === parseInt(productId));
    const newItems = [...orderItems];
    if (product) {
      newItems[index] = {
        product_id: productId,
        quantity: newItems[index].quantity,
        unitPrice: product.price,
        availableStock: product.quantity,
        name: product.name
      };
    } else {
      newItems[index] = { product_id: '', quantity: 1, unitPrice: 0, availableStock: 0, name: '' };
    }
    setOrderItems(newItems);
  };

  const handleItemQuantityChange = (index, quantityStr) => {
    const qty = parseInt(quantityStr) || 0;
    const newItems = [...orderItems];
    newItems[index].quantity = qty;
    setOrderItems(newItems);
  };

  const addOrderItemRow = () => {
    setOrderItems([...orderItems, { product_id: '', quantity: 1, unitPrice: 0, availableStock: 0, name: '' }]);
  };

  const removeOrderItemRow = (index) => {
    if (orderItems.length === 1) return;
    const newItems = orderItems.filter((_, idx) => idx !== index);
    setOrderItems(newItems);
  };

  // Live order total
  const calculateLiveTotal = () => {
    return orderItems.reduce((acc, item) => {
      return acc + (item.quantity * item.unitPrice);
    }, 0);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedCustomerId) {
      return setError('Please select a customer.');
    }

    // Check items are selected
    const invalidItem = orderItems.find((item) => !item.product_id);
    if (invalidItem) {
      return setError('Please select a product for all item rows.');
    }

    // Check stock locally before sending to API
    for (let i = 0; i < orderItems.length; i++) {
      const item = orderItems[i];
      if (item.quantity <= 0) {
        return setError(`Quantity for item ${item.name} must be greater than zero.`);
      }
      if (item.quantity > item.availableStock) {
        return setError(
          `Insufficient stock for '${item.name}'. Requested: ${item.quantity}, Available: ${item.availableStock}`
        );
      }
    }

    // Check duplicate product selections
    const productIds = orderItems.map((item) => item.product_id);
    if (new Set(productIds).size !== productIds.length) {
      return setError('Duplicate products selected. Please merge quantities or select distinct products.');
    }

    const payload = {
      customer_id: parseInt(selectedCustomerId),
      items: orderItems.map((item) => ({
        product_id: parseInt(item.product_id),
        quantity: item.quantity
      }))
    };

    try {
      const res = await fetch(`${apiBaseUrl}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || 'Failed to place order.');
      }

      setSuccess('Order placed successfully! Inventory stocks updated.');
      setIsCreateModalOpen(false);
      fetchInitialData();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to submit order.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h1>Order Management</h1>
          <p>Create new client orders, track status, and view invoices</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          🛒 Create Order
        </button>
      </div>

      {success && (
        <div className="alert alert-success">
          <span>✅ {success}</span>
        </div>
      )}

      {error && !isCreateModalOpen && !isDetailsModalOpen && (
        <div className="alert alert-danger">
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* Search Filter Input */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
        <input
          type="text"
          placeholder="🔍 Search orders by customer name or Order ID..."
          className="form-control"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        {loading ? (
          <p>Loading orders...</p>
        ) : filteredOrders.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
            {orders.length === 0
              ? 'No orders found. Click "Create Order" to start.'
              : 'No matching orders found for your search.'}
          </p>
        ) : (
          <div className="table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer Name</th>
                  <th>Total Amount</th>
                  <th>Order Date</th>
                  <th>Items Count</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const dateObj = new Date(order.created_at);
                  const formattedDate = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td style={{ fontWeight: 600 }}>{order.customer ? order.customer.name : 'Unknown'}</td>
                      <td style={{ fontWeight: 700, color: 'var(--success)' }}>${order.total_amount.toFixed(2)}</td>
                      <td>{formattedDate}</td>
                      <td>{order.items ? order.items.length : 0} items</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => viewOrderDetails(order.id)}>
                            View
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleCancelOrder(order.id)}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      {isCreateModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h2 className="modal-title">🛒 Create New Order</h2>
              <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>&times;</button>
            </div>

            {error && (
              <div className="alert alert-danger" style={{ padding: '0.75rem 1rem', marginBottom: '1rem' }}>
                <span>⚠️ {error}</span>
              </div>
            )}

            <form onSubmit={handleSubmitOrder}>
              <div className="form-group">
                <label className="form-label">Customer</label>
                <select
                  className="form-control"
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  required
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="form-label" style={{ margin: 0 }}>Order Items</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addOrderItemRow}>
                  ➕ Add Item
                </button>
              </div>

              <div className="order-item-builder">
                {orderItems.map((item, index) => (
                  <div key={index} className="order-item-row">
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Product</label>
                      <select
                        className="form-control"
                        value={item.product_id}
                        onChange={(e) => handleItemProductChange(index, e.target.value)}
                        required
                      >
                        <option value="">-- Product --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.quantity}) - ${p.price.toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Qty</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={item.quantity}
                        onChange={(e) => handleItemQuantityChange(index, e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Subtotal</label>
                      <input
                        type="text"
                        className="form-control"
                        style={{ background: 'rgba(255,255,255,0.02)', borderStyle: 'dashed' }}
                        value={`$${(item.quantity * item.unitPrice).toFixed(2)}`}
                        disabled
                      />
                    </div>

                    <div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ height: '38px', padding: '0 0.75rem' }}
                        onClick={() => removeOrderItemRow(index)}
                        disabled={orderItems.length === 1}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="order-summary-box">
                <span>Calculated Total:</span>
                <span style={{ color: 'var(--primary)' }}>${calculateLiveTotal().toFixed(2)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Place Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {isDetailsModalOpen && selectedOrder && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">🧾 Order Invoice #{selectedOrder.id}</h2>
              <button className="modal-close" onClick={() => setIsDetailsModalOpen(false)}>&times;</button>
            </div>

            <div className="details-list">
              <div className="details-row">
                <span className="details-label">Client Name</span>
                <span className="details-val">{selectedOrder.customer ? selectedOrder.customer.name : 'N/A'}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Email Address</span>
                <span className="details-val">{selectedOrder.customer ? selectedOrder.customer.email : 'N/A'}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Phone Number</span>
                <span className="details-val">{selectedOrder.customer?.phone || 'Not Provided'}</span>
              </div>
              <div className="details-row">
                <span className="details-label">Purchase Date</span>
                <span className="details-val">{new Date(selectedOrder.created_at).toLocaleString()}</span>
              </div>
            </div>

            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '1.5rem 0 0.75rem' }}>Items Ordered</h3>
            
            <div className="table-container">
              <table className="glass-table" style={{ background: 'rgba(0,0,0,0.1)' }}>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{item.product ? item.product.name : 'Unknown Product'}</td>
                      <td>${item.price.toFixed(2)}</td>
                      <td>{item.quantity}</td>
                      <td style={{ fontWeight: 700 }}>${(item.quantity * item.price).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="order-summary-box">
              <span>Grand Total:</span>
              <span style={{ color: 'var(--success)' }}>${selectedOrder.total_amount.toFixed(2)}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setIsDetailsModalOpen(false)}>
                Close Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
