# Deployment Guide for RevSnap MVP

This guide covers deploying the RevSnap MVP to production.

## Prerequisites

- Heroku account (or similar platform) for backend
- Vercel/Netlify account for frontend
- Firebase project with Firestore enabled
- Shopify Partner account with app credentials

## Backend Deployment (Heroku)

### 1. Prepare Heroku App

```bash
# Login to Heroku
heroku login

# Create a new app
heroku create revsnap-api

# Add Node.js buildpack
heroku buildpacks:set heroku/nodejs
```

### 2. Set Environment Variables

```bash
# Shopify Configuration
heroku config:set SHOPIFY_API_KEY=your_api_key
heroku config:set SHOPIFY_API_SECRET=your_api_secret
heroku config:set SHOPIFY_REDIRECT_URI=https://revsnap-api.herokuapp.com/api/shopify/auth/callback
heroku config:set SHOPIFY_APP_HOST=revsnap-api.herokuapp.com

# Firebase Configuration
heroku config:set FIREBASE_PROJECT_ID=your_project_id
heroku config:set FIREBASE_SERVICE_ACCOUNT='{"type":"service_account",...}'

# Application Configuration
heroku config:set NODE_ENV=production
heroku config:set CLIENT_URL=https://revsnap.vercel.app
heroku config:set PORT=5000
```

### 3. Update Server for Production

Create `server/Procfile`:

```
web: node index.js
```

Update `server/package.json` to include start script (if not already present).

### 4. Deploy

```bash
# Navigate to server directory
cd server

# Initialize git if not already done
git init
git add .
git commit -m "Initial commit"

# Deploy to Heroku
heroku git:remote -a revsnap-api
git push heroku main

# Or use Heroku CLI
heroku git:remote -a revsnap-api
git subtree push --prefix server heroku main
```

### 5. Verify Deployment

```bash
# Check logs
heroku logs --tail

# Test health endpoint
curl https://revsnap-api.herokuapp.com/api/health
```

## Frontend Deployment (Vercel)

### 1. Prepare Repository

Ensure your code is in a Git repository (GitHub, GitLab, etc.).

### 2. Connect to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Import your Git repository
3. Configure project:
   - **Framework Preset**: Create React App
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`

### 3. Set Environment Variables

In Vercel dashboard, add these environment variables:

```
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_API_URL=https://revsnap-api.herokuapp.com
```

### 4. Deploy

Vercel will automatically deploy on every push to your main branch.

### 5. Configure Custom Domain (Optional)

In Vercel dashboard, go to Settings > Domains and add your custom domain.

## Firebase Configuration

### 1. Enable Firestore

1. Go to Firebase Console
2. Navigate to Firestore Database
3. Create database in production mode
4. Set up security rules (see below)

### 2. Security Rules

Basic rules for Firestore (update as needed for your security requirements):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Shops collection - readable by authenticated users
    match /shops/{shopId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    
    // Products - readable by authenticated users
    match /products/{productId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    
    // Orders - readable by authenticated users
    match /orders/{orderId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    
    // Competitor prices - readable by authenticated users
    match /competitor_prices/{docId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    
    // OAuth states - only server can write
    match /oauth_states/{stateId} {
      allow read, write: if false; // Only accessible server-side
    }
  }
}
```

### 3. Service Account Setup

1. Go to Firebase Console > Project Settings > Service Accounts
2. Generate new private key
3. Copy the JSON content and add to Heroku environment variables as `FIREBASE_SERVICE_ACCOUNT`

## Shopify App Configuration

### 1. Update App Settings

1. Go to Shopify Partner Dashboard
2. Navigate to your app
3. Update App URL: `https://revsnap.vercel.app`
4. Update Allowed redirection URL(s):
   - `https://revsnap-api.herokuapp.com/api/shopify/auth/callback`
   - `http://localhost:5000/api/shopify/auth/callback` (for development)

### 2. Webhook Configuration

Set up webhooks in Shopify Partner Dashboard:

1. Go to App > Webhooks
2. Create webhooks:
   - **Product Update**: 
     - URL: `https://revsnap-api.herokuapp.com/api/shopify/webhooks/products/update`
     - Format: JSON
   - **Order Create**: 
     - URL: `https://revsnap-api.herokuapp.com/api/shopify/webhooks/orders/create`
     - Format: JSON

### 3. API Scopes

Ensure your app has these scopes:
- `read_products`
- `read_orders`
- `write_products`

## Post-Deployment Checklist

- [ ] Backend health check returns 200 OK
- [ ] Frontend loads correctly
- [ ] Shopify OAuth flow works end-to-end
- [ ] Products sync successfully
- [ ] Pricing recommendations generate correctly
- [ ] Webhooks are receiving data
- [ ] Competitor scraping works
- [ ] Environment variables are set correctly
- [ ] Firebase security rules are configured
- [ ] SSL certificates are active (HTTPS)

## Troubleshooting

### Backend Issues

**Error: Cannot connect to Firestore**
- Verify `FIREBASE_SERVICE_ACCOUNT` is set correctly
- Check Firebase project ID matches
- Ensure service account has Firestore permissions

**Error: Shopify OAuth fails**
- Verify redirect URI matches exactly in Shopify Partner Dashboard
- Check API key and secret are correct
- Ensure HTTPS is enabled (required for production)

### Frontend Issues

**Error: API calls fail**
- Verify `REACT_APP_API_URL` is set to backend URL
- Check CORS settings on backend
- Ensure backend URL is accessible

**Error: Firebase auth fails**
- Verify all Firebase environment variables are set
- Check Firebase project settings
- Ensure Firestore is enabled

## Scaling Considerations

### Database
- Consider pagination for large product catalogs
- Implement data archiving for old orders
- Use Firestore indexes for complex queries

### Backend
- Add rate limiting for API endpoints
- Implement caching for frequently accessed data
- Consider using Redis for session storage

### Scraping
- Use a queue system (e.g., Bull) for competitor scraping
- Implement retry logic for failed scrapes
- Add proxies for rate-limited sites

## Monitoring

### Recommended Tools
- **Heroku Metrics**: Monitor backend performance
- **Vercel Analytics**: Track frontend performance
- **Firebase Performance Monitoring**: Track database queries
- **Sentry**: Error tracking and monitoring

### Key Metrics to Monitor
- API response times
- Error rates
- Shopify API rate limit usage
- Firestore read/write operations
- Competitor scraping success rate

## Security Checklist

- [ ] All environment variables are set securely
- [ ] Firebase security rules are restrictive
- [ ] HTTPS is enforced
- [ ] OAuth state validation is working
- [ ] HMAC verification for webhooks
- [ ] Rate limiting implemented
- [ ] CORS is properly configured
- [ ] Sensitive data is encrypted

