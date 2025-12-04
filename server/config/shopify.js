/**
 * Shopify API Configuration
 * Simplified approach using direct REST API calls with stored access tokens
 */

const shopifyConfig = {
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecret: process.env.SHOPIFY_API_SECRET,
  scopes: ['read_products', 'read_orders', 'write_products'],
  redirectUri: process.env.SHOPIFY_REDIRECT_URI || 'http://localhost:5000/api/shopify/auth/callback',
};

/**
 * Get shop access token from Firestore
 */
async function getShopAccessToken(shop) {
  const { getFirestore } = require('./firebase');
  const db = getFirestore();
  const doc = await db.collection('shops').doc(shop).get();
  if (!doc.exists) return null;
  return doc.data().accessToken;
}

/**
 * Store shop access token in Firestore
 */
async function storeShopAccessToken(shop, accessToken, shopData = {}) {
  const { getFirestore } = require('./firebase');
  const db = getFirestore();
  await db.collection('shops').doc(shop).set({
    accessToken,
    ...shopData,
    updatedAt: new Date(),
  }, { merge: true });
}

/**
 * Get Shopify API URL for a shop
 */
function getShopifyApiUrl(shop, endpoint) {
  return `https://${shop}/admin/api/2024-01/${endpoint}`;
}

module.exports = {
  shopifyConfig,
  getShopAccessToken,
  storeShopAccessToken,
  getShopifyApiUrl
};
