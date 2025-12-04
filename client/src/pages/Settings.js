import React, { useState, useEffect } from 'react';
import api from '../config/api';

const Settings = () => {
  const [competitorUrl, setCompetitorUrl] = useState('');
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [competitors, setCompetitors] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const shop = localStorage.getItem('shop');

  useEffect(() => {
    fetchCompetitors();
    fetchProducts();
  }, []);

  const fetchCompetitors = async () => {
    try {
      const response = await api.get(`/competitors?shop=${shop}`);
      setCompetitors(response.data.competitors || []);
    } catch (error) {
      console.error('Error fetching competitors:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get(`/products?shop=${shop}`);
      setProducts(response.data.products || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleAddCompetitor = async (e) => {
    e.preventDefault();
    if (!competitorUrl || !productId || !variantId) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setLoading(true);
      await api.post('/competitors', {
        shop,
        productId,
        variantId,
        competitorUrl,
      });
      alert('Competitor URL added successfully!');
      setCompetitorUrl('');
      setProductId('');
      setVariantId('');
      fetchCompetitors();
    } catch (error) {
      console.error('Error adding competitor:', error);
      alert('Failed to add competitor URL. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleScrape = async (competitor) => {
    try {
      await api.post('/competitors/scrape', {
        shop: competitor.shop,
        productId: competitor.productId,
        variantId: competitor.variantId,
      });
      alert('Price scraped successfully!');
      fetchCompetitors();
    } catch (error) {
      alert('Failed to scrape price. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Settings</h1>

      {/* Competitor Price Tracking */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Competitor Price Tracking
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Add competitor URLs to track their prices. Prices are scraped automatically every 24 hours.
        </p>

        <form onSubmit={handleAddCompetitor} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product
            </label>
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setVariantId(''); // Reset variant when product changes
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="">Select a product...</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.title}
                </option>
              ))}
            </select>
          </div>

          {productId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Variant
              </label>
              <select
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                required
              >
                <option value="">Select a variant...</option>
                {products
                  .find((p) => p.id === productId)
                  ?.variants?.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.title} - ${variant.price.toFixed(2)}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Competitor URL
            </label>
            <input
              type="url"
              value={competitorUrl}
              onChange={(e) => setCompetitorUrl(e.target.value)}
              placeholder="https://competitor.com/product"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
          >
            {loading ? 'Adding...' : 'Add Competitor'}
          </button>
        </form>
      </div>

      {/* Competitors List */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Tracked Competitors</h2>
        {competitors.length === 0 ? (
          <p className="text-gray-500">No competitors added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    URL
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Last Scraped
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {competitors.map((competitor) => (
                  <tr key={competitor.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <a
                        href={competitor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:underline"
                      >
                        {competitor.url}
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {competitor.price ? `$${competitor.price.toFixed(2)}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {competitor.scrapedAt
                        ? new Date(competitor.scrapedAt.seconds * 1000).toLocaleDateString()
                        : 'Never'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => handleScrape(competitor)}
                        className="text-primary-600 hover:text-primary-700"
                      >
                        Scrape Now
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Other Settings */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Other Settings</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-gray-900">Auto-apply Pricing Changes</div>
              <div className="text-sm text-gray-500">
                Automatically apply recommended price changes
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localStorage.getItem('autoApplyPricing') === 'true'}
                onChange={(e) => {
                  localStorage.setItem('autoApplyPricing', e.target.checked.toString());
                  alert(
                    e.target.checked
                      ? 'Auto-apply enabled'
                      : 'Auto-apply disabled'
                  );
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;

