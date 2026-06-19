import React, { useState, useEffect } from 'react';

export default function Dashboard({ apiBaseUrl }) {
  const [stats, setStats] = useState({
    total_products: 0,
    total_customers: 0,
    total_orders: 0,
    low_stock_products: [],
    total_inventory_value: 0,
    total_revenue: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${apiBaseUrl}/dashboard/summary`);
      if (!res.ok) throw new Error('Failed to fetch dashboard summary');
      const data = await res.json();
      setStats({
        total_products: data.total_products || 0,
        total_customers: data.total_customers || 0,
        total_orders: data.total_orders || 0,
        low_stock_products: data.low_stock_products || [],
        total_inventory_value: data.total_inventory_value || 0,
        total_revenue: data.total_revenue || 0
      });
      setError('');
    } catch (err) {
      console.error(err);
      setError('Could not connect to the backend API. Please make sure the service is running.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="page-title"><h1>Loading Analytics...</h1></div>;
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">
          <h1>Dashboard Overview</h1>
          <p>Real-time metrics, financial valuations, and stock tracking</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={fetchStats}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* Stats Cards Grid */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>Total Catalog Items</span>
            <div className="stat-icon blue">📦</div>
          </div>
          <div className="stat-value">{stats.total_products}</div>
          <div className="stat-desc">Active catalog products</div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>Total Customers</span>
            <div className="stat-icon purple">👥</div>
          </div>
          <div className="stat-value">{stats.total_customers}</div>
          <div className="stat-desc">Registered clients</div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>Orders Placed</span>
            <div className="stat-icon green">🧾</div>
          </div>
          <div className="stat-value">{stats.total_orders}</div>
          <div className="stat-desc">Processed transactions</div>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>Critical Stock Alerts</span>
            <div className="stat-icon amber">⚠️</div>
          </div>
          <div className="stat-value" style={{ color: stats.low_stock_products.length > 0 ? 'var(--warning)' : 'inherit' }}>
            {stats.low_stock_products.length}
          </div>
          <div className="stat-desc">Items with stock &le; 10</div>
        </div>

        <div className="glass-panel stat-card" style={{ borderLeft: '3px solid var(--primary)' }}>
          <div className="stat-header">
            <span>Estimated Inventory Value</span>
            <div className="stat-icon blue">💰</div>
          </div>
          <div className="stat-value">${stats.total_inventory_value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="stat-desc">Total asset valuation (price &times; stock)</div>
        </div>

        <div className="glass-panel stat-card" style={{ borderLeft: '3px solid var(--success)' }}>
          <div className="stat-header">
            <span>Total Revenue Generated</span>
            <div className="stat-icon green">💵</div>
          </div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            ${stats.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="stat-desc">Accumulated sales invoices</div>
        </div>
      </div>

      {/* Low Stock Panel */}
      <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ⚠️ Critical Stock Monitoring
        </h2>
        {stats.low_stock_products.length === 0 ? (
          <div className="alert alert-success" style={{ margin: 0 }}>
            🎉 Great job! All product stocks are healthy (above 10 units).
          </div>
        ) : (
          <div className="table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>SKU Code</th>
                  <th>Price</th>
                  <th>Quantity in Stock</th>
                  <th>Stock Health Bar</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.low_stock_products.map((product) => {
                  // Health bar percentage based on maximum safe threshold of 20 units
                  const percentage = Math.min((product.quantity / 10) * 100, 100);
                  const barColor = product.quantity === 0 ? 'var(--danger)' : 'var(--warning)';
                  
                  return (
                    <tr key={product.id}>
                      <td style={{ fontWeight: 600 }}>{product.name}</td>
                      <td><code style={{ background: 'rgba(255,255,255,0.07)', padding: '2px 6px', borderRadius: '4px' }}>{product.sku}</code></td>
                      <td>${product.price.toFixed(2)}</td>
                      <td style={{ fontWeight: 700 }}>{product.quantity}</td>
                      <td style={{ width: '200px' }}>
                        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${percentage}%`, height: '100%', background: barColor, borderRadius: '4px' }}></div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${product.quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                          {product.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
