import React, { useState, useEffect } from 'react';

export default function ProductList({ apiBaseUrl }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null); // null means adding

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    price: '',
    quantity: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBaseUrl}/products`);
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error(err);
      setError('Could not connect to the API to load products.');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({ name: '', sku: '', price: '', quantity: '' });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      price: product.price.toString(),
      quantity: product.quantity.toString()
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Input Validations
    if (!formData.name.trim()) return setError('Product name is required.');
    if (!formData.sku.trim()) return setError('SKU code is required.');
    if (isNaN(parseFloat(formData.price)) || parseFloat(formData.price) < 0) {
      return setError('Price must be a valid non-negative number.');
    }
    if (isNaN(parseInt(formData.quantity)) || parseInt(formData.quantity) < 0) {
      return setError('Quantity must be a valid non-negative integer.');
    }

    const payload = {
      name: formData.name.trim(),
      sku: formData.sku.trim(),
      price: parseFloat(formData.price),
      quantity: parseInt(formData.quantity)
    };

    try {
      let url = `${apiBaseUrl}/products`;
      let method = 'POST';

      if (editingProduct) {
        url = `${apiBaseUrl}/products/${editingProduct.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.detail) {
          throw new Error(data.detail);
        }
        throw new Error('Something went wrong. Please check your input fields.');
      }

      setSuccess(editingProduct ? 'Product updated successfully!' : 'Product added successfully!');
      setIsModalOpen(false);
      fetchProducts();
    } catch (err) {
      console.error(err);
      setError(err.message || 'API request failed.');
    }
  };

  const handleDelete = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`${apiBaseUrl}/products/${productId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to delete product.');
      }
      setSuccess('Product deleted successfully.');
      fetchProducts();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to delete product.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h1>Product Catalog</h1>
          <p>Add, update, and manage inventory products</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          ➕ Add Product
        </button>
      </div>

      {success && (
        <div className="alert alert-success">
          <span>✅ {success}</span>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="alert alert-danger">
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* Search Filter Input */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem' }}>
        <input
          type="text"
          placeholder="🔍 Search products by name or SKU..."
          className="form-control"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        {loading ? (
          <p>Loading products catalog...</p>
        ) : filteredProducts.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
            {products.length === 0
              ? 'No products found. Click "Add Product" to populate the inventory.'
              : 'No matching products found for your search.'}
          </p>
        ) : (
          <div className="table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product Name</th>
                  <th>SKU Code</th>
                  <th>Price</th>
                  <th>Quantity in Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td style={{ fontWeight: 600 }}>{product.name}</td>
                    <td><code style={{ background: 'rgba(255,255,255,0.07)', padding: '2px 6px', borderRadius: '4px' }}>{product.sku}</code></td>
                    <td>${product.price.toFixed(2)}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: product.quantity <= 10 ? 'var(--warning)' : 'inherit' }}>
                        {product.quantity}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(product)}>
                          Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(product.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingProduct ? '✏️ Edit Product' : '📦 Create Product'}
              </h2>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            
            {error && (
              <div className="alert alert-danger" style={{ padding: '0.75rem 1rem', marginBottom: '1rem' }}>
                <span>⚠️ {error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  name="name"
                  className="form-control"
                  placeholder="e.g. Wireless Mouse"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">SKU/Code (Unique)</label>
                <input
                  type="text"
                  name="sku"
                  className="form-control"
                  placeholder="e.g. WRLS-MOU-001"
                  value={formData.sku}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  name="price"
                  className="form-control"
                  placeholder="e.g. 29.99"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Quantity in Stock</label>
                <input
                  type="number"
                  name="quantity"
                  className="form-control"
                  placeholder="e.g. 100"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
