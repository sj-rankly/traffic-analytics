# 🚀 Quick Start Guide

## Prerequisites
✅ MongoDB Atlas connection string in `.env.local`
✅ Google OAuth credentials configured
✅ Node.js installed

## Start the Project

```bash
# 1. Navigate to project
cd /Users/tushark/agent-analytics-dashboard

# 2. Kill any existing processes
pkill -f "next dev" 2>/dev/null || true

# 3. Start the dev server
npm run dev
```

The app will start on **http://localhost:3005**

---

## What Happens Next

### 1️⃣ Open the App
```
http://localhost:3005/agent-analytics
```

### 2️⃣ Connect Google Analytics
- Click "Connect with Google Analytics"
- Complete Google OAuth
- Select your GA4 property
- Dashboard loads with REAL data

### 3️⃣ Monitor Console (Important!)
Open browser DevTools → Console to see debug logs:

**✅ Successful Flow:**
```
📊 [platform-split] Starting request
✅ [platform-split] Session found
📊 [platform-split] Request params: { propertyId: "properties/...", dateRange: "30 days" }
📊 [platform-split] No cache found, fetching from GA4
🔍 [platform-split] Calling GA4 API
✅ [platform-split] GA4 API success: { rowCount: 150 }
✅ [platform-split] Transformed data: { platformCount: 5, totalSessions: 12345 }
✅ [platform-split] Cached to MongoDB
```

**❌ Error Indicators:**
```
❌ [platform-split] No session found → Need to authenticate
❌ [platform-split] No property selected → Complete property selection
❌ [platform-split] GA4 API failed → Check token/permissions
```

---

## Debug Mode

All APIs now have comprehensive logging with emojis:
- 📊 Platform Split API
- 🤖 LLM Platforms API  
- 📈 Platform Trends API
- ✅ Success indicators
- ❌ Error indicators
- 🔍 Debug details

---

## Verify Everything Works

### ✅ Check MongoDB Connection
```bash
# Should show your connection (use your actual MongoDB URI from .env.local)
mongosh "YOUR_MONGODB_URI" \
  --eval "db.gaconnections.find({isActive: true}).pretty()"
```

### ✅ Check Cached Data
```bash
# Should show cached analytics (use your actual MongoDB URI from .env.local)
mongosh "YOUR_MONGODB_URI" \
  --eval "db.analyticsdatas.find().limit(5).pretty()"
```

---

## Expected Behavior

### First Load (No Cache)
- Fetches from GA4 API (~3-5 sec)
- Transforms data
- Saves to MongoDB
- Displays in dashboard

### Second Load (Cached)
- Reads from MongoDB (~200ms) ⚡
- Instant display
- Cache valid for 5 minutes

### After 5 Minutes
- Cache expires
- Fetches fresh data from GA4
- Updates cache
- Displays latest data

---

## Real Data Confirmation

**NO MOCK DATA** is used - everything is real:
- ✅ OAuth tokens from Google
- ✅ GA4 data from your property
- ✅ Platform detection from actual source/medium
- ✅ Transformations applied to raw GA4 data
- ✅ Cached in MongoDB

---

## Troubleshooting

### Port Already in Use?
```bash
lsof -ti:3005 | xargs kill -9
npm run dev
```

### MongoDB Connection Failed?
Check `.env.local` has correct MongoDB URI (should already be configured)

### No Data Showing?
1. Check console for error logs
2. Verify GA4 property has data
3. Try different date range
4. Re-authenticate if needed

### Clear Everything & Restart
```bash
# Clear cache & restart
rm -rf .next
npm run dev
```

---

## Environment Variables

Your `.env.local` is already configured with:
- ✅ MONGODB_URI (MongoDB Atlas connection)
- ✅ GOOGLE_CLIENT_ID
- ✅ GOOGLE_CLIENT_SECRET  
- ✅ GOOGLE_REDIRECT_URI=http://localhost:3005/api/auth/google/callback

---

## Success! 🎉

When working correctly, you'll see:
- Real GA4 data in charts
- Platform breakdown (ChatGPT, Claude, Gemini, etc.)
- Traffic trends over time
- Console logs showing data flow
- Fast subsequent loads (from cache)

**Enjoy your Traffic Analytics Dashboard!** 🚀

