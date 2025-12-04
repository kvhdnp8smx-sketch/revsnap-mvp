const { getFirestore } = require('../config/firebase');

/**
 * Calculate sales velocity for a product
 * Sales velocity = total quantity sold / number of days
 */
function calculateSalesVelocity(lineItems, days) {
  const totalQuantity = lineItems.reduce((sum, item) => sum + item.quantity, 0);
  return days > 0 ? totalQuantity / days : 0;
}

/**
 * Calculate average sales velocity from historical data
 */
function calculateAverageSalesVelocity(historicalOrders, days) {
  if (!historicalOrders || historicalOrders.length === 0) return 0;
  
  const totalQuantity = historicalOrders.reduce((sum, order) => {
    return sum + order.lineItems.reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);
  
  return days > 0 ? totalQuantity / days : 0;
}

/**
 * Calculate conversion rate (orders / views)
 * For MVP, we'll use a simplified metric based on order frequency
 */
function estimateConversionRate(orderCount, days) {
  // Simplified: assume higher order frequency = higher conversion
  // In production, this would use actual analytics data
  const dailyOrders = days > 0 ? orderCount / days : 0;
  // Rough estimate: 1 order per day = ~2% conversion rate
  return Math.min(dailyOrders * 0.02, 1.0);
}

/**
 * Calculate profit margin percentage
 */
function calculateMargin(currentPrice, costPrice) {
  if (!costPrice || costPrice <= 0) return null;
  return ((currentPrice - costPrice) / currentPrice) * 100;
}

/**
 * Rule-based pricing recommendation engine
 * Returns recommended price, confidence score, and reasoning
 */
async function generatePriceRecommendation(product, variant, shop) {
  const db = getFirestore();
  
  // Get orders from last 60 days
  const ordersSnapshot = await db.collection('orders')
    .where('shop', '==', shop)
    .where('createdAt', '>=', new Date(Date.now() - 60 * 24 * 60 * 60 * 1000))
    .get();

  const orders = [];
  ordersSnapshot.forEach((doc) => {
    orders.push(doc.data());
  });

  // Filter orders for this specific variant
  const variantOrders = orders.filter(order => 
    order.lineItems.some(item => item.variantId === variant.id)
  );

  // Calculate metrics
  const currentPrice = variant.price;
  const currentInventory = variant.inventory || 0;
  const days = 60;
  
  // Sales velocity (last 60 days)
  const salesVelocity = calculateSalesVelocity(
    variantOrders.flatMap(o => o.lineItems.filter(item => item.variantId === variant.id)),
    days
  );

  // Sales velocity (last 48 hours for trending)
  const recentOrders = orders.filter(order => {
    const orderDate = order.createdAt?.toDate ? order.createdAt.toDate() : new Date(order.createdAt);
    return orderDate > new Date(Date.now() - 48 * 60 * 60 * 1000);
  });
  
  const recentVariantOrders = recentOrders.filter(order =>
    order.lineItems.some(item => item.variantId === variant.id)
  );
  
  const trendingVelocity = calculateSalesVelocity(
    recentVariantOrders.flatMap(o => o.lineItems.filter(item => item.variantId === variant.id)),
    2 // 2 days
  );

  // Average sales velocity (for comparison)
  const avgVelocity = salesVelocity; // Simplified - in production, use longer historical data

  // Conversion rate estimate
  const conversionRate = estimateConversionRate(variantOrders.length, days);

  // Get competitor price (if available)
  const competitorDoc = await db.collection('competitor_prices')
    .doc(`${shop}_${product.shopifyId}_${variant.id}`)
    .get();
  
  const competitorPrice = competitorDoc.exists ? competitorDoc.data().price : null;

  // Initialize recommendation
  let recommendedPrice = currentPrice;
  let confidence = 50; // Base confidence
  const reasons = [];
  let direction = 'maintain'; // 'increase', 'decrease', 'maintain'

  // RULE 1: Sales velocity ↑ and inventory ↓ → increase price
  if (salesVelocity > 0 && currentInventory < 10 && salesVelocity > avgVelocity * 0.5) {
    const increase = Math.min(currentPrice * 0.05, currentPrice * 0.15); // 5-15% increase
    recommendedPrice = currentPrice + increase;
    confidence += 20;
    reasons.push(`High demand (${salesVelocity.toFixed(1)} units/day) with low inventory (${currentInventory} units) suggests price increase`);
    direction = 'increase';
  }

  // RULE 2: Sales velocity ↓ and competitor price < ours → lower price
  if (salesVelocity < avgVelocity * 0.5 && competitorPrice && competitorPrice < currentPrice) {
    const decrease = Math.min((currentPrice - competitorPrice) * 0.5, currentPrice * 0.1); // Match up to 10% lower
    recommendedPrice = Math.max(competitorPrice * 0.95, currentPrice - decrease);
    confidence += 15;
    reasons.push(`Low sales velocity and competitor price ($${competitorPrice.toFixed(2)}) is lower than current price`);
    direction = 'decrease';
  }

  // RULE 3: Conversion < 1% → test lower price
  if (conversionRate < 0.01 && salesVelocity > 0) {
    const decrease = currentPrice * 0.05; // 5% decrease
    recommendedPrice = Math.max(currentPrice - decrease, currentPrice * 0.8); // Minimum 20% decrease
    confidence += 10;
    reasons.push(`Low conversion rate (${(conversionRate * 100).toFixed(2)}%) suggests price may be too high`);
    if (direction === 'maintain') direction = 'decrease';
  }

  // RULE 4: Margin low but demand high → increase price
  // Note: We don't have cost data, so we'll use a heuristic based on price vs sales
  if (salesVelocity > avgVelocity * 1.5 && currentPrice < 50) {
    const increase = currentPrice * 0.10; // 10% increase
    recommendedPrice = currentPrice + increase;
    confidence += 15;
    reasons.push(`High demand (${salesVelocity.toFixed(1)} units/day) suggests room for price increase`);
    if (direction === 'maintain') direction = 'increase';
  }

  // RULE 5: Item is trending (sales in last 48h > average) → increase price
  if (trendingVelocity > avgVelocity * 1.5 && trendingVelocity > 1) {
    const increase = Math.min(currentPrice * 0.08, currentPrice * 0.15); // 8-15% increase
    recommendedPrice = currentPrice + increase;
    confidence += 25;
    reasons.push(`Trending item: ${trendingVelocity.toFixed(1)} units in last 48h vs ${avgVelocity.toFixed(1)} daily average`);
    if (direction === 'maintain') direction = 'increase';
  }

  // Cap confidence at 95
  confidence = Math.min(confidence, 95);

  // Round recommended price to 2 decimal places
  recommendedPrice = Math.round(recommendedPrice * 100) / 100;

  // Ensure recommended price is reasonable (not negative, not more than 3x current)
  if (recommendedPrice <= 0) {
    recommendedPrice = currentPrice;
    confidence = 30;
    reasons.push('Price adjustment would result in invalid price - maintaining current price');
    direction = 'maintain';
  }

  if (recommendedPrice > currentPrice * 3) {
    recommendedPrice = currentPrice * 1.5; // Cap at 50% increase
    confidence = Math.max(confidence - 10, 40);
    reasons.push('Price increase capped to prevent extreme pricing');
  }

  return {
    variantId: variant.id,
    currentPrice,
    recommendedPrice,
    priceChange: recommendedPrice - currentPrice,
    priceChangePercent: ((recommendedPrice - currentPrice) / currentPrice) * 100,
    direction,
    confidence: Math.round(confidence),
    reasons: reasons.length > 0 ? reasons : ['No significant factors detected - maintaining current price'],
    metrics: {
      salesVelocity: parseFloat(salesVelocity.toFixed(2)),
      trendingVelocity: parseFloat(trendingVelocity.toFixed(2)),
      conversionRate: parseFloat((conversionRate * 100).toFixed(2)),
      inventory: currentInventory,
      competitorPrice,
    },
  };
}

/**
 * Generate recommendations for all variants of a product
 */
async function generateProductRecommendations(product, shop) {
  const recommendations = [];
  
  for (const variant of product.variants) {
    const recommendation = await generatePriceRecommendation(product, variant, shop);
    recommendations.push(recommendation);
  }

  return recommendations;
}

/**
 * Generate recommendations for all products in a shop
 */
async function generateAllRecommendations(shop) {
  const db = getFirestore();
  const productsSnapshot = await db.collection('products')
    .where('shop', '==', shop)
    .get();

  const allRecommendations = [];

  for (const productDoc of productsSnapshot.docs) {
    const product = productDoc.data();
    const recommendations = await generateProductRecommendations(product, shop);
    
    allRecommendations.push({
      productId: productDoc.id,
      productTitle: product.title,
      recommendations,
    });
  }

  return allRecommendations;
}

module.exports = {
  generatePriceRecommendation,
  generateProductRecommendations,
  generateAllRecommendations,
};

