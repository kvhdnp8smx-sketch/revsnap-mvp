const cron = require('node-cron');
const { getFirestore } = require('../config/firebase');
const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Scrape price from a URL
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

    // Try multiple price selectors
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

/**
 * Scrape all competitor URLs
 */
async function scrapeAllCompetitors() {
  try {
    const db = getFirestore();
    const competitorUrls = await db.collection('competitor_urls').get();

    console.log(`🕷️  Scraping ${competitorUrls.size} competitor URLs...`);

    for (const doc of competitorUrls.docs) {
      const { shop, productId, variantId, url } = doc.data();

      try {
        const price = await scrapePrice(url);
        
        if (price) {
          await db.collection('competitor_prices').doc(doc.id).set({
            shop,
            productId,
            variantId,
            url,
            price,
            scrapedAt: new Date(),
          }, { merge: true });

          await doc.ref.update({ lastScrapedAt: new Date() });
          console.log(`✅ Scraped ${url}: $${price}`);
        } else {
          console.log(`⚠️  Could not extract price from ${url}`);
        }

        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`Error scraping ${url}:`, error.message);
      }
    }

    console.log('✅ Competitor scraping completed');
  } catch (error) {
    console.error('Error in competitor scraper:', error);
  }
}

/**
 * Initialize competitor price scraper scheduler
 * Runs every 24 hours
 */
function initializeScraperScheduler() {
  // Run every day at 2 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('🕷️  Starting scheduled competitor price scraping...');
    await scrapeAllCompetitors();
  });

  console.log('✅ Competitor scraper scheduler initialized (runs daily at 2 AM)');
}

module.exports = {
  scrapeAllCompetitors,
  initializeScraperScheduler,
};

