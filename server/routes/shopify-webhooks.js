const express = require('express');
const crypto = require('crypto');
const { shopifyConfig } = require('../config/shopify');
const { syncShopifyData } = require('../services/shopify-service');

const router = express.Router();

/**
 * Verify Shopify webhook HMAC
 */
function verifyWebhook(data, hmac) {
  const hash = crypto
    .createHmac('sha256', shopifyConfig.apiSecret)
    .update(data, 'utf8')
    .digest('base64');
  
  return hash === hmac;
}

/**
 * Handle product update webhook
 * POST /api/shopify/webhooks/products/update
 */
router.post('/products/update', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const hmac = req.get('X-Shopify-Hmac-Sha256');
    const shop = req.get('X-Shopify-Shop-Domain');

    if (!verifyWebhook(req.body, hmac)) {
      return res.status(401).send('Unauthorized');
    }

    const product = JSON.parse(req.body);
    
    // Store updated product in Firestore
    const { getFirestore } = require('../config/firebase');
    const db = getFirestore();
    const productRef = db.collection('products').doc(`${shop}_${product.id}`);
    
    await productRef.set({
      shop,
      shopifyId: product.id,
      title: product.title,
      handle: product.handle,
      vendor: product.vendor,
      productType: product.product_type,
      variants: product.variants.map(v => ({
        id: v.id,
        title: v.title,
        price: parseFloat(v.price),
        compareAtPrice: v.compare_at_price ? parseFloat(v.compare_at_price) : null,
        sku: v.sku,
        inventory: v.inventory_quantity || 0,
        inventoryManagement: v.inventory_management,
      })),
      images: product.images || [],
      tags: product.tags ? product.tags.split(', ') : [],
      updatedAt: new Date(),
    }, { merge: true });

    res.status(200).send('OK');
  } catch (error) {
    console.error('Product update webhook error:', error);
    res.status(500).send('Error');
  }
});

/**
 * Handle order create webhook
 * POST /api/shopify/webhooks/orders/create
 */
router.post('/orders/create', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const hmac = req.get('X-Shopify-Hmac-Sha256');
    const shop = req.get('X-Shopify-Shop-Domain');

    if (!verifyWebhook(req.body, hmac)) {
      return res.status(401).send('Unauthorized');
    }

    const order = JSON.parse(req.body);
    
    // Store new order in Firestore
    const { getFirestore } = require('../config/firebase');
    const db = getFirestore();
    const orderRef = db.collection('orders').doc(`${shop}_${order.id}`);
    
    const lineItems = order.line_items.map(item => ({
      productId: item.product_id,
      variantId: item.variant_id,
      title: item.title,
      quantity: item.quantity,
      price: parseFloat(item.price),
      sku: item.sku,
    }));

    await orderRef.set({
      shop,
      shopifyId: order.id,
      orderNumber: order.order_number,
      financialStatus: order.financial_status,
      fulfillmentStatus: order.fulfillment_status,
      totalPrice: parseFloat(order.total_price),
      subtotalPrice: parseFloat(order.subtotal_price),
      lineItems,
      createdAt: new Date(order.created_at),
      syncedAt: new Date(),
    }, { merge: true });

    res.status(200).send('OK');
  } catch (error) {
    console.error('Order create webhook error:', error);
    res.status(500).send('Error');
  }
});

module.exports = router;

