import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../config/api';

const Login = () => {
  const [shopDomain, setShopDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check if OAuth callback succeeded
    const connected = searchParams.get('connected');
    const shop = searchParams.get('shop');
    const error = searchParams.get('error');

    if (connected === 'true' && shop) {
      localStorage.setItem('shop', shop);
      navigate('/dashboard');
    } else if (error) {
      setError('Failed to connect to Shopify. Please try again.');
    }
  }, [searchParams, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!shopDomain) {
      setError('Please enter your Shopify store domain');
      return;
    }

    // Validate shop domain format
    let shop = shopDomain.trim();
    if (!shop.endsWith('.myshopify.com')) {
      shop = `${shop}.myshopify.com`;
    }

    if (!shop.match(/^[a-z0-9-]+\.myshopify\.com$/)) {
      setError('Invalid Shopify store domain');
      return;
    }

    setLoading(true);
    setError('');

    // Redirect to Shopify OAuth (backend endpoint)
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    window.location.href = `${apiUrl}/api/shopify/auth?shop=${shop}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-lg shadow-lg">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Welcome to RevSnap
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Connect your Shopify store to get started
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="shop" className="block text-sm font-medium text-gray-700">
              Shopify Store Domain
            </label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <input
                id="shop"
                name="shop"
                type="text"
                required
                value={shopDomain}
                onChange={(e) => setShopDomain(e.target.value)}
                placeholder="your-store"
                className="flex-1 min-w-0 block w-full px-3 py-2 border border-gray-300 rounded-l-md focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
              />
              <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                .myshopify.com
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Enter just your store name (e.g., "your-store") or full domain
            </p>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Connecting...' : 'Connect to Shopify'}
            </button>
          </div>
        </form>

        <div className="text-center text-xs text-gray-500">
          By connecting, you agree to RevSnap's terms of service
        </div>
      </div>
    </div>
  );
};

export default Login;
