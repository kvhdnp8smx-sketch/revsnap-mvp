const express = require('express');
const { getFirestore } = require('../config/firebase');
const { 
  generatePriceRecommendation, 
  generateProductRecommendations,
  generateAllRecommendations 
} = require('../services/pricing-engine');

const router = express.Router();

/**
 * Get pricing recommendations for all products
 * GET /api/pricing/recommendations?shop=example.myshopify.com
 */
router.get('/recommendations', async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const recommendations = await generateAllRecommendations(shop);
    
    res.json({
      shop,
      count: recommendations.length,
      recommendations,
    });
  } catch (error) {
    console.error('Error generating recommendations:', error);
    res.status(500).json({ 
      error: 'Failed to generate recommendations',
      message: error.message 
    });
  }
});

/**
 * Get pricing recommendations for a specific product
 * GET /api/pricing/recommendations/:productId?shop=example.myshopify.com
 */
router.get('/recommendations/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const db = getFirestore();
    const productDoc = await db.collection('products').doc(productId).get();

    if (!productDoc.exists) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = productDoc.data();
    if (product.shop !== shop) {
      return res.status(403).json({ error: 'Product does not belong to this shop' });
    }

    const recommendations = await generateProductRecommendations(product, shop);
    
    res.json({
      productId,
      productTitle: product.title,
      recommendations,
    });
  } catch (error) {
    console.error('Error generating product recommendations:', error);
    res.status(500).json({ 
      error: 'Failed to generate recommendations',
      message: error.message 
    });
  }
});

/**
 * Apply price recommendation (update price in Shopify)
 * POST /api/pricing/apply
 */
router.post('/apply', async (req, res) => {
  try {
    const { shop, variantId, newPrice } = req.body;

    if (!shop || !variantId || newPrice === undefined) {
      return res.status(400).json({ error: 'Missing required fields: shop, variantId, newPrice' });
    }

    // Find product with this variant
    const db = getFirestore();
    const productsSnapshot = await db.collection('products')
      .where('shop', '==', shop)
      .get();

    let targetProduct = null;
    let targetVariant = null;

    for (const productDoc of productsSnapshot.docs) {
      const product = productDoc.data();
      const variant = product.variants.find(v => v.id === variantId);
      if (variant) {
        targetProduct = product;
        targetVariant = variant;
        break;
      }
    }

    if (!targetProduct || !targetVariant) {
      return res.status(404).json({ error: 'Variant not found' });
    }

    // Update price in Shopify
    const axios = require('axios');
    const { getShopAccessToken, getShopifyApiUrl } = require('../config/shopify');
    const accessToken = await getShopAccessToken(shop);

    if (!accessToken) {
      return res.status(401).json({ error: 'Shop not authenticated' });
    }

    const updateUrl = getShopifyApiUrl(shop, `products/${targetProduct.shopifyId}.json`);
    const response = await axios.put(updateUrl, {
      product: {
        id: targetProduct.shopifyId,
        variants: [
          {
            id: parseInt(variantId),
            price: newPrice.toString(),
          },
        ],
      },
    }, {
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
    });

    // Update price in Firestore
    const productRef = db.collection('products').doc(`${shop}_${targetProduct.shopifyId}`);
    const productData = (await productRef.get()).data();
    const updatedVariants = productData.variants.map(v => 
      v.id === variantId ? { ...v, price: parseFloat(newPrice) } : v
    );
    
    await productRef.update({
      variants: updatedVariants,
      lastPriceUpdate: new Date(),
    });

    // Log price change
    await db.collection('price_changes').add({
      shop,
      productId: targetProduct.shopifyId,
      variantId,
      oldPrice: targetVariant.price,
      newPrice: parseFloat(newPrice),
      changedAt: new Date(),
    });

    res.json({
      success: true,
      message: 'Price updated successfully',
      variant: {
        id: variantId,
        oldPrice: targetVariant.price,
        newPrice: parseFloat(newPrice),
      },
    });
  } catch (error) {
    console.error('Error applying price:', error);
    res.status(500).json({ 
      error: 'Failed to apply price',
      message: error.message 
    });
  }
});

module.exports = router;

