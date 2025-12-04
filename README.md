# RevSnap MVP - Shopify Pricing Optimization SaaS

A Shopify-native pricing optimization SaaS that helps merchants optimize their product pricing using rule-based algorithms, sales data analysis, and competitor price tracking.

## Features

- 🔐 **Shopify OAuth Integration** - Secure authentication with Shopify stores
- 📦 **Product & Order Sync** - Automatically sync products and last 60 days of orders
- 🤖 **Smart Pricing Engine** - Rule-based algorithm that recommends price changes based on:
  - Sales velocity trends
  - Inventory levels
  - Conversion rates
  - Competitor prices
  - Trending products
- 💰 **Price Recommendations** - Get actionable pricing recommendations with confidence scores
- 📊 **Analytics Dashboard** - Visualize sales data, trends, and performance metrics
- 🔍 **Competitor Tracking** - Monitor competitor prices with automated scraping
- ⚙️ **Auto-apply Settings** - Option to automatically apply price changes

## Tech Stack

### Backend
- Node.js + Express
- Firebase Firestore (database)
- Firebase Admin SDK
- Shopify Admin API
- Cheerio (web scraping)
- Node-cron (scheduled tasks)

### Frontend
- React
- Tailwind CSS
- Recharts (data visualization)
- Axios (API calls)
- React Router

## Project Structure

```
revsnap-mvp/
├── server/                 # Backend Express server
│   ├── config/            # Configuration files (Firebase, Shopify)
│   ├── routes/            # API route handlers
│   ├── services/          # Business logic (pricing engine, scraping)
│   └── index.js           # Server entry point
├── client/                # React frontend
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── config/        # API and Firebase config
│   │   ├── pages/         # Page components
│   │   └── App.js         # Main app component
│   └── package.json
├── .env.example           # Environment variables template
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Firebase project with Firestore enabled
- Shopify Partner account and app

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd revsnap-mvp

# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Firestore Database
3. Get your Firebase configuration:
   - Go to Project Settings > General
   - Copy the config values
4. For backend, either:
   - **Option A**: Generate a service account key (Project Settings > Service Accounts)
   - **Option B**: Use Firebase CLI (`firebase login`)

### 3. Shopify App Setup

1. Create a Shopify Partner account at [partners.shopify.com](https://partners.shopify.com)
2. Create a new app
3. Get your API credentials (API Key and API Secret)
4. Set OAuth redirect URL: `http://localhost:5000/api/shopify/auth/callback`
5. Configure scopes:
   - `read_products`
   - `read_orders`
   - `write_products`

### 4. Environment Variables

Create `.env` file in the root directory:

```bash
cp .env.example .env
```

Fill in the values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_REDIRECT_URI=http://localhost:5000/api/shopify/auth/callback
SHOPIFY_APP_HOST=localhost:5000

FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
```

Create `client/.env.local`:

```env
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_API_URL=http://localhost:5000
```

### 5. Run the Application

From the root directory:

```bash
# Start both server and client concurrently
npm run dev
```

Or run them separately:

```bash
# Terminal 1: Start backend server
cd server
npm start

# Terminal 2: Start frontend
cd client
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Usage

### 1. Connect Shopify Store

1. Navigate to http://localhost:3000
2. Enter your Shopify store domain (e.g., `your-store`)
3. Click "Connect to Shopify"
4. Authorize the app in Shopify's OAuth screen

### 2. Sync Data

1. Go to the Dashboard or Products page
2. Click "Sync from Shopify"
3. Wait for products and orders to sync

### 3. View Recommendations

1. Navigate to "Pricing Recommendations"
2. Review AI-generated price recommendations
3. Click "Apply" to update prices in Shopify

### 4. Add Competitor Tracking

1. Go to Settings
2. Select a product and variant
3. Enter competitor URL
4. Prices will be scraped automatically every 24 hours

## API Endpoints

### Shopify OAuth
- `GET /api/shopify/auth` - Initiate OAuth flow
- `GET /api/shopify/auth/callback` - OAuth callback handler

### Products
- `GET /api/products?shop=xxx` - Get all products
- `POST /api/products/sync?shop=xxx` - Sync products from Shopify
- `GET /api/products/:id?shop=xxx` - Get specific product

### Pricing
- `GET /api/pricing/recommendations?shop=xxx` - Get all recommendations
- `GET /api/pricing/recommendations/:productId?shop=xxx` - Get product recommendations
- `POST /api/pricing/apply` - Apply price change to Shopify

### Competitors
- `GET /api/competitors?shop=xxx` - Get competitor prices
- `POST /api/competitors` - Add competitor URL
- `POST /api/competitors/scrape` - Manually trigger price scrape

### Webhooks
- `POST /api/shopify/webhooks/products/update` - Handle product updates
- `POST /api/shopify/webhooks/orders/create` - Handle new orders

## Pricing Engine Rules

The pricing recommendation engine uses these rules:

1. **High Demand + Low Inventory** → Increase price (5-15%)
2. **Low Sales + Lower Competitor Price** → Decrease price
3. **Low Conversion Rate** → Test lower price (5-10% decrease)
4. **High Demand + Low Price** → Increase price (10%)
5. **Trending Product** → Increase price (8-15%)

Each recommendation includes:
- Current and recommended price
- Confidence score (0-95%)
- Reasoning explanation
- Sales velocity metrics

## Deployment

### Backend Deployment (Heroku Example)

1. Create a Heroku app
2. Set environment variables in Heroku dashboard
3. Deploy:

```bash
git subtree push --prefix server heroku main
```

### Frontend Deployment (Vercel Example)

1. Connect your GitHub repo to Vercel
2. Set root directory to `client`
3. Add environment variables
4. Deploy automatically on push

### Environment Variables for Production

Update these values for production:

- `CLIENT_URL` - Your frontend URL (e.g., `https://revsnap.vercel.app`)
- `SHOPIFY_REDIRECT_URI` - Full callback URL (e.g., `https://api.revsnap.com/api/shopify/auth/callback`)
- `SHOPIFY_APP_HOST` - Your backend domain

## Firestore Collections

- `shops` - Store shop information and access tokens
- `products` - Product data synced from Shopify
- `orders` - Order data (last 60 days)
- `competitor_urls` - Competitor URLs to track
- `competitor_prices` - Scraped competitor prices
- `price_changes` - History of price changes
- `oauth_states` - Temporary OAuth state storage

## Limitations & Future Improvements

### Current Limitations
- Basic price scraping (works for common e-commerce sites)
- Simplified conversion rate estimation
- No cost data integration (margin calculations are estimates)

### Future Enhancements
- Machine learning-based pricing models
- Advanced competitor price aggregation
- A/B testing framework
- Historical price performance tracking
- Email notifications for recommendations
- Bulk price updates
- Price change scheduling

## Troubleshooting

### OAuth Errors
- Verify Shopify app credentials
- Check redirect URI matches exactly
- Ensure scopes are correctly configured

### Firestore Errors
- Verify Firebase service account credentials
- Check Firestore is enabled in Firebase Console
- Verify collection permissions

### Price Scraping Not Working
- Some sites block automated scraping
- Check URL is accessible
- Verify price selectors (may need to update selectors)

## License

MIT

## Support

For issues or questions, please open a GitHub issue.

