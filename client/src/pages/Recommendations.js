import React, { useState, useEffect } from 'react';
import api from '../config/api';

const Recommendations = () => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingPrice, setApplyingPrice] = useState(null);
  const [autoApply, setAutoApply] = useState(false);
  const shop = localStorage.getItem('shop');

  useEffect(() => {
    fetchRecommendations();
    // Load auto-apply setting
    const saved = localStorage.getItem('autoApplyPricing');
    if (saved !== null) {
      setAutoApply(saved === 'true');
    }
  }, []);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/pricing/recommendations?shop=${shop}`);
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      alert('Failed to load recommendations. Make sure you have synced your products first.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPrice = async (recommendation) => {
    if (!window.confirm(
      `Apply price change from $${recommendation.currentPrice.toFixed(2)} to $${recommendation.recommendedPrice.toFixed(2)}?`
    )) {
      return;
    }

    try {
      setApplyingPrice(recommendation.variantId);
      await api.post('/pricing/apply', {
        shop,
        variantId: recommendation.variantId,
        newPrice: recommendation.recommendedPrice,
      });
      alert('Price updated successfully!');
      fetchRecommendations(); // Refresh recommendations
    } catch (error) {
      console.error('Error applying price:', error);
      alert('Failed to apply price. Please try again.');
    } finally {
      setApplyingPrice(null);
    }
  };

  const handleToggleAutoApply = () => {
    const newValue = !autoApply;
    setAutoApply(newValue);
    localStorage.setItem('autoApplyPricing', newValue.toString());
    alert(newValue ? 'Auto-apply enabled. Price changes will be applied automatically.' : 'Auto-apply disabled.');
  };

  const getDirectionColor = (direction) => {
    switch (direction) {
      case 'increase':
        return 'text-green-600 bg-green-50';
      case 'decrease':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  const getDirectionIcon = (direction) => {
    switch (direction) {
      case 'increase':
        return '📈';
      case 'decrease':
        return '📉';
      default:
        return '➡️';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading recommendations...</div>
      </div>
    );
  }

  const allRecommendations = recommendations.flatMap((product) =>
    product.recommendations.map((rec) => ({
      ...rec,
      productTitle: product.productTitle,
      productId: product.productId,
    }))
  );

  // Sort by confidence (highest first)
  allRecommendations.sort((a, b) => b.confidence - a.confidence);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Pricing Recommendations</h1>
          <p className="mt-1 text-sm text-gray-500">
            AI-powered price optimization based on sales data and market conditions
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoApply}
              onChange={handleToggleAutoApply}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700">Auto-apply changes</span>
          </label>
          <button
            onClick={fetchRecommendations}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white shadow rounded-lg p-4">
          <div className="text-sm text-gray-500">Total Recommendations</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {allRecommendations.length}
          </div>
        </div>
        <div className="bg-white shadow rounded-lg p-4">
          <div className="text-sm text-gray-500">Avg Confidence</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {allRecommendations.length > 0
              ? Math.round(
                  allRecommendations.reduce((sum, r) => sum + r.confidence, 0) /
                    allRecommendations.length
                )
              : 0}
            %
          </div>
        </div>
        <div className="bg-white shadow rounded-lg p-4">
          <div className="text-sm text-gray-500">Price Changes</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {allRecommendations.filter((r) => r.direction !== 'maintain').length}
          </div>
        </div>
      </div>

      {/* Recommendations List */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recommendations</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {allRecommendations.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              No recommendations available. Make sure you have synced your products and have order data.
            </div>
          ) : (
            allRecommendations.map((rec, index) => (
              <div key={index} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {rec.productTitle}
                      </h3>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded ${getDirectionColor(
                          rec.direction
                        )}`}
                      >
                        {getDirectionIcon(rec.direction)} {rec.direction.toUpperCase()}
                      </span>
                      <span className="px-2 py-1 text-xs font-medium rounded bg-blue-50 text-blue-600">
                        {rec.confidence}% confidence
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div>
                        <div className="text-xs text-gray-500">Current Price</div>
                        <div className="text-lg font-semibold text-gray-900">
                          ${rec.currentPrice.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Recommended Price</div>
                        <div className="text-lg font-semibold text-primary-600">
                          ${rec.recommendedPrice.toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Change</div>
                        <div
                          className={`text-lg font-semibold ${
                            rec.priceChange >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {rec.priceChange >= 0 ? '+' : ''}
                          {rec.priceChange.toFixed(2)} ({rec.priceChangePercent >= 0 ? '+' : ''}
                          {rec.priceChangePercent.toFixed(1)}%)
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Sales Velocity</div>
                        <div className="text-lg font-semibold text-gray-900">
                          {rec.metrics.salesVelocity.toFixed(1)}/day
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="text-sm font-medium text-gray-700">Reasoning:</div>
                      <ul className="mt-1 list-disc list-inside text-sm text-gray-600 space-y-1">
                        {rec.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>

                    {rec.metrics.competitorPrice && (
                      <div className="mt-2 text-sm text-gray-500">
                        Competitor price: ${rec.metrics.competitorPrice.toFixed(2)}
                      </div>
                    )}
                  </div>

                  <div className="ml-6">
                    <button
                      onClick={() => handleApplyPrice(rec)}
                      disabled={applyingPrice === rec.variantId || rec.direction === 'maintain'}
                      className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {applyingPrice === rec.variantId ? 'Applying...' : 'Apply'}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Recommendations;

