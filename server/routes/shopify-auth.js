const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const { shopifyConfig, storeShopAccessToken } = require('../config/shopify');
const { getFirestore } = require('../config/firebase');

const router = express.Router();

/**
 * Initiate Shopify OAuth flow
 * GET /api/shopify/auth
 */
router.get('/', async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    // Normalize shop domain - add .myshopify.com if missing
    let normalizedShop = shop.trim();
    if (!normalizedShop.endsWith('.myshopify.com')) {
      normalizedShop = `${normalizedShop}.myshopify.com`;
    }
    
    // Validate shop domain format
    if (!normalizedShop.match(/^[a-z0-9-]+\.myshopify\.com$/)) {
      return res.status(400).json({ error: 'Invalid shop domain format' });
    }

    // Generate state for OAuth
    const state = crypto.randomBytes(16).toString('hex');
    
    // Store state in Firestore (with 10 minute expiry)
    const db = getFirestore();
    await db.collection('oauth_states').doc(state).set({
      shop: normalizedShop,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    });

    // Build OAuth URL
    const scopes = shopifyConfig.scopes.join(',');
    const redirectUri = shopifyConfig.redirectUri;
    const authUrl = `https://${normalizedShop}/admin/oauth/authorize?` +
      `client_id=${shopifyConfig.apiKey}&` +
      `scope=${scopes}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `state=${state}`;

    res.redirect(authUrl);
  } catch (error) {
    console.error('OAuth initiation error:', error);
    res.status(500).json({ error: 'Failed to initiate OAuth' });
  }
});

/**
 * Handle Shopify OAuth callback
 * GET /api/shopify/auth/callback
 */
router.get('/callback', async (req, res) => {
  try {
    const { code, shop, state, hmac } = req.query;

    // Verify required parameters
    if (!code || !shop || !state) {
      return res.status(400).json({ error: 'Missing required OAuth parameters' });
    }

    // Verify state
    const db = getFirestore();
    const stateDoc = await db.collection('oauth_states').doc(state).get();
    
    if (!stateDoc.exists) {
      return res.status(400).json({ error: 'Invalid state parameter' });
    }

    const stateData = stateDoc.data();
    if (stateData.shop !== shop) {
      return res.status(400).json({ error: 'Shop mismatch in state' });
    }

    // Verify state hasn't expired
    if (new Date() > stateData.expiresAt.toDate()) {
      return res.status(400).json({ error: 'OAuth state expired' });
    }

    // Verify HMAC (basic validation)
    if (hmac) {
      // In production, implement proper HMAC verification
      const message = Object.keys(req.query)
        .filter(key => key !== 'hmac')
        .sort()
        .map(key => `${key}=${req.query[key]}`)
        .join('&');
      
      const calculatedHmac = crypto
        .createHmac('sha256', shopifyConfig.apiSecret)
        .update(message)
        .digest('hex');
      
      if (calculatedHmac !== hmac) {
        return res.status(400).json({ error: 'Invalid HMAC' });
      }
    }

    // Exchange code for access token
    const tokenUrl = `https://${shop}/admin/oauth/access_token`;
    const response = await axios.post(tokenUrl, {
      client_id: shopifyConfig.apiKey,
      client_secret: shopifyConfig.apiSecret,
      code,
    });

    const { access_token, scope } = response.data;

    // Store access token
    await storeShopAccessToken(shop, access_token, {
      scope,
      connectedAt: new Date(),
    });

    // Delete used state
    await db.collection('oauth_states').doc(state).delete();

    // Redirect to frontend with success
    const frontendUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/dashboard?shop=${shop}&connected=true`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    const frontendUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/?error=oauth_failed`);
  }
});

module.exports = router;
