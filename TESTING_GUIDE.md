# Testing Guide - Traffic Analytics Dashboard

## Quick Test Script

### Step 1: Clean Start
```bash
# Kill existing processes
pkill -f "next dev"

# Clear MongoDB data (optional - for fresh test)
# mongosh "your-connection-string" --eval "db.gaconnections.deleteMany({}); db.analyticsdatas.deleteMany({})"

# Start fresh
cd /Users/tushark/agent-analytics-dashboard
rm -rf .next
npm run dev
```

### Step 2: Test OAuth Flow
1. Open http://localhost:3005/agent-analytics
2. Click "Connect with Google Analytics"
3. Complete Google OAuth
4. **Verify:** Console shows "✅ Created new GA connection in MongoDB"

### Step 3: Test Property Selection  
1. You should see property selection screen
2. Select a GA4 property from dropdown
3. Click property to connect
4. **Verify:** Console shows "✅ Updated MongoDB - connection now active"
5. Should redirect to /agent-analytics/platforms

### Step 4: Test Data Fetching
1. Dashboard should load with real data
2. **Verify Console Logs:**
   - "🔍 Fetching real GA4 data..."
   - "📊 Platform split response status: 200"
   - "🤖 LLM platforms response status: 200"
   - "✅ Cached platform split data to MongoDB"
   - "✅ Cached LLM platforms data to MongoDB"

### Step 5: Test Caching
1. Refresh the page (Cmd+R)
2. **Verify Console Logs:**
   - "✅ Returning cached platform split data"
   - "✅ Returning cached LLM platforms data"
3. Should load instantly!

### Step 6: Test Date Range Change
1. Change date range from "30 days" to "7 days"
2. Should fetch new data
3. **Verify:** New cache entries created for "7 days"

### Step 7: Test Disconnect
1. Click Settings icon
2. Click "Disconnect"
3. **Verify:** Console shows "✅ Marked GA connection as inactive"
4. Should return to welcome screen

---

## Expected Console Output (Full Flow)

### OAuth Callback
```
Tokens received: { has_access: true, has_refresh: true, expiry: 1734567890 }
User info: { id: '123456...', email: 'user@example.com' }
✅ Updated existing GA connection in MongoDB: 123456...
Session created: { userId: '123456...', email: 'user@example.com' }
```

### Property Selection
```
✅ Updated MongoDB - connection now active: {
  userId: '123456...',
  propertyId: 'properties/417960995',
  isActive: true
}
```

### First Data Fetch (No Cache)
```
🔍 Fetching real GA4 data...
📊 Fetching platform split data...
📊 Platform split response status: 200
✅ Cached platform split data to MongoDB
🤖 Fetching LLM platforms data...
🤖 LLM platforms response status: 200
✅ Cached LLM platforms data to MongoDB
🎯 Final combined data: { data: { platformSplit: [...], rankings: [...] } }
```

### Second Data Fetch (Cached)
```
🔍 Fetching real GA4 data...
✅ Returning cached platform split data
✅ Returning cached LLM platforms data
🎯 Final combined data: { data: { platformSplit: [...], rankings: [...] } }
```

---

## MongoDB Verification

### Check Connections
```javascript
// Should show your connection with isActive: true
db.gaconnections.find({ isActive: true }).pretty()
```

Expected:
```javascript
{
  _id: ObjectId("..."),
  userId: "123456...",
  email: "user@example.com",
  accessToken: "ya29...",
  refreshToken: "1//...",
  accessTokenExpiry: ISODate("2025-01-15T..."),
  propertyId: "properties/417960995",
  accountId: "294766712",
  accountName: "FIbr New Website",
  propertyName: "Fibr.ai website",
  isActive: true,
  deleted: false,
  createdAt: ISODate("..."),
  updatedAt: ISODate("...")
}
```

### Check Cached Data
```javascript
// Should show cached analytics data
db.analyticsdatas.find().pretty()
```

Expected:
```javascript
{
  _id: ObjectId("..."),
  userId: "123456...",
  propertyId: "properties/417960995",
  dateRange: "30 days",
  dataType: "platform_split",
  data: {
    platformSplit: [
      { name: "Organic", value: 45.2, color: "#34a853" },
      { name: "Direct", value: 30.1, color: "#ea4335" },
      ...
    ],
    rankings: [...],
    totalSessions: 12345,
    summary: {...}
  },
  fetchedAt: ISODate("2025-01-15T..."),
  createdAt: ISODate("..."),
  updatedAt: ISODate("...")
}
```

---

## Troubleshooting

### ❌ "UNAUTHENTICATED" Error
**Cause:** Session cookie missing or invalid
**Fix:** Clear cookies and re-authenticate

### ❌ "NO_PROPERTY_SELECTED" Error  
**Cause:** Property not selected or not saved to session
**Fix:** Go back to property selection

### ❌ "DATA_API_FAILED" Error
**Cause:** GA4 API error (wrong property, no permission, expired token)
**Fix:** 
1. Check property ID is correct
2. Verify token hasn't expired
3. Check GA4 permissions

### ❌ MongoDB Connection Error
**Cause:** MongoDB URI wrong or network issue
**Fix:** Verify MONGODB_URI in .env.local

### ❌ No Data Showing
**Cause:** GA4 property has no data or wrong date range
**Fix:** 
1. Check GA4 has data for selected date range
2. Try different date range
3. Check console for API errors

---

## Platform Detection Test

The transformer should detect these platforms:

| GA4 Source/Medium | Detected Platform | Color |
|------------------|------------------|-------|
| chatgpt.com / referral | ChatGPT | #10a37f |
| claude.ai / referral | Claude | #c96dd8 |
| gemini.google.com / referral | Gemini | #4285f4 |
| perplexity.ai / referral | Perplexity | #1fb0e8 |
| google / organic | Organic | #34a853 |
| (direct) / (none) | Direct | #ea4335 |
| facebook.com / social | Social | #ff6d01 |
| newsletter / email | Email | #46bdc6 |
| google / cpc | Paid | #9334e6 |

---

## Success Criteria

✅ **OAuth & Authentication**
- [ ] OAuth flow completes successfully
- [ ] Tokens saved to MongoDB
- [ ] Session cookie created
- [ ] Property selection works
- [ ] MongoDB updated with isActive=true

✅ **Data Fetching**
- [ ] First load fetches from GA4
- [ ] Data transformed correctly
- [ ] Data cached to MongoDB
- [ ] Platform detection works
- [ ] Colors assigned correctly

✅ **Caching**
- [ ] Second load uses cache (instant)
- [ ] Cache expires after 5 minutes
- [ ] New data fetched after expiry
- [ ] Different date ranges cached separately

✅ **UI/UX**
- [ ] Charts display correctly
- [ ] Rankings table shows data
- [ ] Date range selector works
- [ ] Platform split donut chart works
- [ ] No console errors

✅ **Disconnect Flow**
- [ ] Disconnect marks connection inactive
- [ ] Session cleared
- [ ] Redirects to welcome screen
- [ ] Re-authentication works

---

## Performance Benchmarks

### First Load (No Cache)
- OAuth: ~2-3 seconds
- Property fetch: ~1-2 seconds
- Data fetch: ~3-5 seconds
- **Total: ~6-10 seconds**

### Subsequent Loads (Cached)
- Auth check: ~100ms
- Data fetch: ~200ms (from MongoDB)
- **Total: ~300ms** ⚡

### After Cache Expires (5+ minutes)
- Auth check: ~100ms
- Data fetch: ~3-5 seconds (from GA4)
- Cache save: ~100ms
- **Total: ~3-6 seconds**

---

## Manual Test Checklist

### Pre-Testing
- [ ] Environment variables set correctly
- [ ] MongoDB Atlas accessible
- [ ] Google Cloud credentials valid
- [ ] Server running on correct port (3005)
- [ ] Browser dev tools open

### OAuth Flow
- [ ] Click "Connect Google Analytics"
- [ ] Google OAuth screen appears
- [ ] Select Google account
- [ ] Grant permissions
- [ ] Redirected back to app
- [ ] MongoDB connection created
- [ ] Session cookie set

### Property Selection
- [ ] Property list loads
- [ ] Multiple properties shown (if applicable)
- [ ] Select property
- [ ] MongoDB updated
- [ ] Session updated
- [ ] Redirect to dashboard

### Dashboard
- [ ] Platform split chart shows
- [ ] Rankings table populated
- [ ] Platform colors correct
- [ ] Session counts accurate
- [ ] No "No data" messages

### Caching
- [ ] Refresh page
- [ ] Data loads instantly
- [ ] Console shows "cached" messages
- [ ] MongoDB has analytics data
- [ ] 5+ minute wait shows fresh fetch

### Error Handling
- [ ] Invalid property handled
- [ ] Token expiry handled
- [ ] Network errors handled
- [ ] MongoDB errors fallback to session

---

**Happy Testing! 🚀**

