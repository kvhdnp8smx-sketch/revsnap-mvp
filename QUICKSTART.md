# Quick Start Guide - RevSnap MVP

Get RevSnap up and running in 10 minutes!

## Step 1: Prerequisites (5 minutes)

1. **Install Node.js** (v16+)
   ```bash
   node --version  # Should be 16+
   ```

2. **Get Firebase Account**
   - Go to [firebase.google.com](https://firebase.google.com)
   - Create a new project
   - Enable Firestore Database
   - Note your project ID

3. **Get Shopify Partner Account**
   - Go to [partners.shopify.com](https://partners.shopify.com)
   - Create a partner account (free)
   - Create a new app
   - Note your API Key and API Secret

## Step 2: Clone and Install (2 minutes)

```bash
# If you haven't already cloned
cd revsnap-mvp

# Install all dependencies
npm run install-all
```

## Step 3: Configure Environment (3 minutes)

### Backend Configuration

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

SHOPIFY_API_KEY=your_shopify_api_key_here
SHOPIFY_API_SECRET=your_shopify_api_secret_here
SHOPIFY_REDIRECT_URI=http://localhost:5000/api/shopify/auth/callback
SHOPIFY_APP_HOST=localhost:5000

FIREBASE_PROJECT_ID=your_firebase_project_id
# For local development, use Firebase CLI: firebase login
# Or paste service account JSON as single line
```

### Frontend Configuration

Create `client/.env.local`:

```env
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_API_URL=http://localhost:5000
```

**Where to find Firebase config:**
1. Go to Firebase Console > Project Settings
2. Scroll to "Your apps" section
3. Click Web app icon (</>) to create web app
4. Copy the config values

**Where to find Shopify credentials:**
1. Go to Shopify Partner Dashboard
2. Open your app
3. Go to "Client credentials" tab
4. Copy API Key and API Secret

## Step 4: Start the Application (30 seconds)

```bash
# From root directory
npm run dev
```

This starts both:
- Backend server at http://localhost:5000
- Frontend at http://localhost:3000

## Step 5: Connect Your Store (2 minutes)

1. Open http://localhost:3000
2. Enter your Shopify store name (e.g., `my-test-store`)
3. Click "Connect to Shopify"
4. Authorize the app in Shopify
5. You'll be redirected back to the dashboard

## Step 6: Sync Your Data (1 minute)

1. Click "Sync from Shopify" button
2. Wait for products and orders to sync (may take 30-60 seconds)
3. Navigate to "Products" to see your catalog
4. Navigate to "Pricing" to see recommendations

## Troubleshooting

### "Cannot connect to Firestore"
- Make sure Firebase project exists
- Check `FIREBASE_PROJECT_ID` is correct
- Run `firebase login` if using CLI auth

### "Shopify OAuth failed"
- Verify API Key and Secret are correct
- Check redirect URI matches: `http://localhost:5000/api/shopify/auth/callback`
- Ensure your Shopify store is accessible

### "No products found"
- Click "Sync from Shopify" on Products page
- Check console for errors
- Verify shop is authenticated (check Settings)

### Port already in use
```bash
# Change port in server/.env
PORT=5001

# Update client/.env.local
REACT_APP_API_URL=http://localhost:5001
```

## Next Steps

1. **Add Competitor Tracking**
   - Go to Settings
   - Add competitor URLs for products
   - Prices will be scraped automatically

2. **Review Recommendations**
   - Go to Pricing Recommendations
   - Review AI-generated suggestions
   - Apply price changes directly

3. **Configure Auto-Apply**
   - Enable auto-apply in Settings
   - Price changes will be applied automatically

## Testing with a Development Store

1. Create a development store in Shopify Partner Dashboard
2. Add some test products
3. Create a few test orders
4. Connect RevSnap to your dev store
5. Test the full flow!

## Need Help?

- Check the full [README.md](./README.md) for detailed documentation
- See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment
- Review code comments for implementation details

