import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ProductList from './components/ProductList';
import CustomerList from './components/CustomerList';
import OrderList from './components/OrderList';

// Environment variable setup or localhost fallback
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && <Dashboard apiBaseUrl={API_BASE_URL} />}
      {activeTab === 'products' && <ProductList apiBaseUrl={API_BASE_URL} />}
      {activeTab === 'customers' && <CustomerList apiBaseUrl={API_BASE_URL} />}
      {activeTab === 'orders' && <OrderList apiBaseUrl={API_BASE_URL} />}
    </Layout>
  );
}

export default App;
