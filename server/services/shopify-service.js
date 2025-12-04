const axios = require('axios');
const { getShopAccessToken, getShopifyApiUrl } = require('../config/shopify');
const { getFirestore } = require('../config/firebase');

/**
 * Fetch all products from Shopify store
 */
async function fetchProducts(shop) {
  try {
    const accessToken = await getShopAccessToken(shop);
    if (!accessToken) {
      throw new Error('Shop not authenticated');
    }

    const products = [];
    let hasNextPage = true;
    let cursor = null;

    while (hasNextPage) {
      let url = getShopifyApiUrl(shop, 'products.json') + '?limit=250';
      if (cursor) {
        url += `&page_info=${cursor}`;
      }

      const response = await axios.get(url, {
        headers: {
          'X-Shopify-Access-Token': accessToken,
        },
      });

      const pageProducts = response.data.products || [];
      products.push(...pageProducts);

      // Check for next page
      const linkHeader = response.headers.link;
      if (linkHeader && linkHeader.includes('rel="next"')) {
        const nextMatch = linkHeader.match(/page_info=([^>]+)/);
        cursor = nextMatch ? nextMatch[1] : null;
        hasNextPage = !!cursor;
      } else {
        hasNextPage = false;
      }
    }

    return products;
  } catch (error) {
    console.error(`Error fetching products for ${shop}:`, error.message);
    throw error;
  }
}

/**
 * Fetch orders from last N days
 */
async function fetchRecentOrders(shop, days = 60) {
  try {
    const accessToken = await getShopAccessToken(shop);
    if (!accessToken) {
      throw new Error('Shop not authenticated');
    }

    const orders = [];
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - days);
    const sinceId = Math.floor(sinceDate.getTime() / 1000);

    let hasNextPage = true;
    let cursor = null;

    while (hasNextPage) {
      let url = getShopifyApiUrl(shop, 'orders.json') + `?limit=250&created_at_min=${sinceDate.toISOString()}`;
      if (cursor) {
        url += `&page_info=${cursor}`;
      }

      const response = await axios.get(url, {
        headers: {
          'X-Shopify-Access-Token': accessToken,
        },
      });

      const pageOrders = response.data.orders || [];
      orders.push(...pageOrders);

      // Check for next page
      const linkHeader = response.headers.link;
      if (linkHeader && linkHeader.includes('rel="next"')) {
        const nextMatch = linkHeader.match(/page_info=([^>]+)/);
        cursor = nextMatch ? nextMatch[1] : null;
        hasNextPage = !!cursor;
      } else {
        hasNextPage = false;
      }
    }

    return orders;
  } catch (error) {
    console.error(`Error fetching orders for ${shop}:`, error.message);
    throw error;
  }
}

/**
 * Store products in Firestore
 */
async function storeProducts(shop, products) {
  const db = getFirestore();
  const batch = db.batch();
  
  products.forEach((product) => {
    const productRef = db.collection('products').doc(`${shop}_${product.id}`);
    batch.set(productRef, {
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
      syncedAt: new Date(),
    }, { merge: true });
  });

  await batch.commit();
  return products.length;
}

/**
 * Store orders in Firestore
 */
async function storeOrders(shop, orders) {
  const db = getFirestore();
  const batch = db.batch();
  
  orders.forEach((order) => {
    const orderRef = db.collection('orders').doc(`${shop}_${order.id}`);
    
    // Extract line items with product information
    const lineItems = order.line_items.map(item => ({
      productId: item.product_id,
      variantId: item.variant_id,
      title: item.title,
      quantity: item.quantity,
      price: parseFloat(item.price),
      sku: item.sku,
    }));

    batch.set(orderRef, {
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
  });

  await batch.commit();
  return orders.length;
}

/**
 * Sync all data from Shopify (products + orders)
 */
async function syncShopifyData(shop) {
  try {
    console.log(`🔄 Syncing data for ${shop}...`);
    
    // Fetch and store products
    const products = await fetchProducts(shop);
    await storeProducts(shop, products);
    console.log(`✅ Synced ${products.length} products`);

    // Fetch and store orders (last 60 days)
    const orders = await fetchRecentOrders(shop, 60);
    await storeOrders(shop, orders);
    console.log(`✅ Synced ${orders.length} orders`);

    // Update shop sync status
    const db = getFirestore();
    await db.collection('shops').doc(shop).update({
      lastSyncAt: new Date(),
      productCount: products.length,
      orderCount: orders.length,
    });

    return {
      products: products.length,
      orders: orders.length,
    };
  } catch (error) {
    console.error(`Error syncing data for ${shop}:`, error);
    throw error;
  }
}

module.exports = {
  fetchProducts,
  fetchRecentOrders,
  storeProducts,
  storeOrders,
  syncShopifyData,
};

