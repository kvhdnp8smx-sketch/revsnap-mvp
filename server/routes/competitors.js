const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const { getFirestore } = require('../config/firebase');

const router = express.Router();

/**
 * Add competitor URL for a product variant
 * POST /api/competitors
 */
router.post('/', async (req, res) => {
  try {
    const { shop, productId, variantId, competitorUrl } = req.body;

    if (!shop || !productId || !variantId || !competitorUrl) {
      return res.status(400).json({ 
        error: 'Missing required fields: shop, productId, variantId, competitorUrl' 
      });
    }

    const db = getFirestore();
    const competitorRef = db.collection('competitor_urls').doc(`${shop}_${productId}_${variantId}`);

    await competitorRef.set({
      shop,
      productId,
      variantId,
      url: competitorUrl,
      createdAt: new Date(),
      lastScrapedAt: null,
    }, { merge: true });

    // Trigger immediate scrape
    try {
      const price = await scrapePrice(competitorUrl);
      if (price) {
        await db.collection('competitor_prices').doc(`${shop}_${productId}_${variantId}`).set({
          shop,
          productId,
          variantId,
          url: competitorUrl,
          price: parseFloat(price),
          scrapedAt: new Date(),
        }, { merge: true });

        await competitorRef.update({ lastScrapedAt: new Date() });
      }
    } catch (scrapeError) {
      console.error('Error scraping price:', scrapeError);
      // Continue even if scrape fails
    }

    res.json({
      success: true,
      message: 'Competitor URL added successfully',
    });
  } catch (error) {
    console.error('Error adding competitor:', error);
    res.status(500).json({ error: 'Failed to add competitor' });
  }
});

/**
 * Get competitor prices for a product
 * GET /api/competitors?shop=example.myshopify.com&productId=xxx
 */
router.get('/', async (req, res) => {
  try {
    const { shop, productId } = req.query;

    if (!shop) {
      return res.status(400).json({ error: 'Shop parameter is required' });
    }

    const db = getFirestore();
    let query = db.collection('competitor_prices').where('shop', '==', shop);
    
    if (productId) {
      query = query.where('productId', '==', productId);
    }

    const snapshot = await query.get();
    const competitors = [];

    snapshot.forEach((doc) => {
      competitors.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({ competitors });
  } catch (error) {
    console.error('Error fetching competitors:', error);
    res.status(500).json({ error: 'Failed to fetch competitors' });
  }
});

/**
 * Manually trigger price scrape for a competitor URL
 * POST /api/competitors/scrape
 */
router.post('/scrape', async (req, res) => {
  try {
    const { shop, productId, variantId } = req.body;

    if (!shop || !productId || !variantId) {
      return res.status(400).json({ 
        error: 'Missing required fields: shop, productId, variantId' 
      });
    }

    const db = getFirestore();
    const competitorDoc = await db.collection('competitor_urls')
      .doc(`${shop}_${productId}_${variantId}`)
      .get();

    if (!competitorDoc.exists) {
      return res.status(404).json({ error: 'Competitor URL not found' });
    }

    const { url } = competitorDoc.data();
    const price = await scrapePrice(url);

    if (!price) {
      return res.status(404).json({ error: 'Could not extract price from URL' });
    }

    await db.collection('competitor_prices').doc(`${shop}_${productId}_${variantId}`).set({
      shop,
      productId,
      variantId,
      url,
      price: parseFloat(price),
      scrapedAt: new Date(),
    }, { merge: true });

    await db.collection('competitor_urls')
      .doc(`${shop}_${productId}_${variantId}`)
      .update({ lastScrapedAt: new Date() });

    res.json({
      success: true,
      price: parseFloat(price),
      scrapedAt: new Date(),
    });
  } catch (error) {
    console.error('Error scraping competitor price:', error);
    res.status(500).json({ 
      error: 'Failed to scrape price',
      message: error.message 
    });
  }
});

/**
 * Basic price scraping function
 * Extracts price from common e-commerce patterns
 */
async function scrapePrice(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    // Try multiple price selectors (common patterns)
    const priceSelectors = [
      'meta[property="product:price:amount"]',
      '[class*="price"]',
      '[id*="price"]',
      '.product-price',
      '.price',
      '[data-price]',
    ];

    let price = null;

    for (const selector of priceSelectors) {
      const element = $(selector).first();
      
      if (selector.includes('meta')) {
        price = element.attr('content');
      } else {
        price = element.attr('data-price') || element.text();
      }

      if (price) {
        // Extract numeric value
        const match = price.toString().match(/[\d,]+\.?\d*/);
        if (match) {
          price = match[0].replace(/,/g, '');
          break;
        }
      }
    }

    return price ? parseFloat(price) : null;
  } catch (error) {
    console.error(`Error scraping ${url}:`, error.message);
    return null;
  }
}

module.exports = router;

