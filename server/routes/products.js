const express = require('express');
const { getFirestore } = require('../config/firebase');
const { syncShopifyData } = require('../services/shopify-service');

const router = express.Router();

/**
 * Get all products for a shop
 * GET /api/products?shop=example.myshopify.com
 */
router.get('/', async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const db = getFirestore();
    const productsSnapshot = await db.collection('products')
      .where('shop', '==', shop)
      .get();

    const products = [];
    productsSnapshot.forEach((doc) => {
      products.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({ products });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

/**
 * Sync products and orders from Shopify
 * POST /api/products/sync?shop=example.myshopify.com
 */
router.post('/sync', async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const result = await syncShopifyData(shop);
    
    res.json({
      success: true,
      message: 'Data synced successfully',
      ...result,
    });
  } catch (error) {
    console.error('Error syncing products:', error);
    res.status(500).json({ 
      error: 'Failed to sync products',
      message: error.message 
    });
  }
});

/**
 * Get a single product by ID
 * GET /api/products/:id?shop=example.myshopify.com
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const db = getFirestore();
    const productDoc = await db.collection('products').doc(`${shop}_${id}`).get();

    if (!productDoc.exists) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({
      id: productDoc.id,
      ...productDoc.data(),
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

module.exports = router;

