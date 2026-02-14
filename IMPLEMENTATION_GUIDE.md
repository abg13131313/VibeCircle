# Implementation Guide: Security & Reliability Fixes

This guide covers implementing all P0 (blocker) and P1 (high priority) fixes for the Strategic Marketing Intelligence System.

---

## **✅ Completed Fixes**

### **P0 Fixes (Deployment Blockers)**
- ✅ P0.1: Move API Key to Backend
- ✅ P0.2: Implement Authentication
- ✅ P0.3: Enable Proper RLS Policies
- ✅ P0.4: Add Rate Limiting

### **P1 Fixes (Next Priority)**
- ✅ P1.1: Replace Public CORS Proxies
- ✅ P1.2: Add Error Recovery for AI
- ✅ P1.3: Add Input Validation
- ✅ P1.4: Remove Hardcoded Anonymous UUID

---

## **📋 Deployment Checklist**

### **1. Environment Setup**

#### **Update .env File**
```bash
# Backend (server-side only - NEVER expose)
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Frontend (client-side)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Production deployment
NODE_ENV=production
```

#### **Install Dependencies**
```bash
npm install @supabase/supabase-js@latest
npm install @vercel/node  # For serverless functions
npm install zod  # For validation (recommended)
```

---

### **2. Supabase Setup**

#### **Step 1: Enable Authentication**
1. Go to Supabase Dashboard → Authentication
2. Enable **Email/Password** provider
3. (Optional) Enable social providers (Google, GitHub, etc.)
4. Configure email templates (optional)

#### **Step 2: Run Database Migrations**

Execute in this order:

```bash
# 1. Create usage tracking tables
psql -h db.PROJECT_ID.supabase.co -U postgres -d postgres -f SUPABASE_USAGE_TRACKING_SCHEMA.sql

# 2. Enable secure RLS policies (removes anonymous access)
psql -h db.PROJECT_ID.supabase.co -U postgres -d postgres -f SUPABASE_SECURE_RLS_POLICIES.sql

# 3. Verify policies are active
SELECT tablename, rowsecurity FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('brands', 'strategies', 'generated_content');
```

Expected output:
```
  tablename        | rowsecurity
-------------------+-------------
 brands            | t
 strategies        | t
 generated_content | t
```

#### **Step 3: Create Service Role User**
```sql
-- Grant service role access to functions
GRANT EXECUTE ON FUNCTION check_user_quota TO service_role;
GRANT EXECUTE ON FUNCTION record_api_usage TO service_role;
```

---

### **3. Code Integration**

#### **Update App.tsx to Use Auth**

Replace the anonymous user section with:

```typescript
// App.tsx (lines 140-150 approximately)
import { useAuth } from './src/hooks/useAuth';
import { AuthUI } from './src/components/AuthUI';

function AppContent() {
  const { user, session, loading, isAuthenticated, signOut } = useAuth();

  // Show auth screen if not logged in
  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <AuthUI />;
  }

  // User is authenticated - show main app
  return (
    <div>
      <button onClick={signOut}>Sign Out</button>
      {/* Rest of app */}
    </div>
  );
}
```

#### **Replace Database Service**

```typescript
// OLD (INSECURE):
import { db } from './src/services/database';

// NEW (SECURE):
import { authDb } from './src/services/authDatabase';

// Usage:
const brands = await authDb.brands.getAll();  // Only returns authenticated user's brands
```

#### **Replace Gemini Service**

```typescript
// OLD (API key exposed):
import { runAgent } from './services/geminiService';

// NEW (Secure backend):
import { runAgentWithRetry } from './services/secureGeminiService';

// Usage:
const result = await runAgentWithRetry(agentId, state, session.user.id);
```

#### **Replace Website Scraper**

```typescript
// OLD (Public CORS proxies):
import { scrapeWebsite } from './services/websiteScraperService';

// NEW (Secure backend):
import { scrapeWebsiteSecure } from './services/secureWebsiteScraperService';

// Usage:
const data = await scrapeWebsiteSecure(url);
```

#### **Add Input Validation**

```typescript
import { validateUserInput } from './utils/validation';

// Before saving to database:
const validation = validateUserInput(formData);

if (!validation.success) {
  alert('Validation errors: ' + validation.errors.join(', '));
  return;
}

// Save validated data
await authDb.strategies.create({ user_input: validation.data });
```

#### **Replace Anonymous UUID**

```typescript
// OLD (App.tsx line 146):
const ANONYMOUS_USER_ID = '00000000-0000-0000-0000-000000000000';

// NEW:
import { getOrCreateSessionId } from './utils/sessionManager';

// In component:
const sessionId = getOrCreateSessionId();

// Use sessionId for all operations
await authDb.brands.create({ brand_name: 'Acme', owner_id: sessionId });
```

---

### **4. Vercel Deployment**

#### **Project Setup**
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Link project
vercel link
```

#### **Configure Environment Variables**
```bash
# Add secrets via Vercel dashboard or CLI
vercel env add GEMINI_API_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production
```

#### **Deploy**
```bash
# Deploy to production
vercel --prod
```

---

### **5. Testing**

#### **Test Authentication**
1. Visit deployed URL
2. Should see auth screen (not main app)
3. Click "Sign Up" → create account
4. Check email for confirmation link
5. Click link → should be logged in
6. Refresh page → should stay logged in

#### **Test RLS (Row Level Security)**
1. Login as User A
2. Create a brand "Brand A"
3. Logout
4. Login as User B
5. Should NOT see "Brand A" in brand list
6. ✅ **Test passes if User B cannot see User A's data**

#### **Test Rate Limiting**
1. Login
2. Open browser console
3. Run this script to trigger rate limit:
```javascript
// Spam API calls
for (let i = 0; i < 25; i++) {
  fetch('/api/generate-agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId: 'test', state: {} })
  });
}
```
4. Should get "Quota exceeded" error after ~20 requests
5. ✅ **Test passes if rate limit kicks in**

#### **Test API Key Security**
1. Deploy to production
2. Open browser DevTools → Sources
3. Search for "GEMINI_API_KEY" or "gemini" in bundle
4. ✅ **Test passes if NO API key found in frontend code**

---

### **6. Monitoring**

#### **View Usage Stats**

```sql
-- Daily usage by user
SELECT
  user_id,
  DATE(created_at) as date,
  SUM(tokens_used) as total_tokens,
  SUM(cost_usd) as total_cost,
  COUNT(*) as requests
FROM api_usage
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY user_id, DATE(created_at)
ORDER BY date DESC;

-- Top spenders
SELECT
  user_id,
  SUM(cost_usd) as total_spend,
  COUNT(*) as request_count
FROM api_usage
WHERE created_at >= DATE_TRUNC('month', NOW())
GROUP BY user_id
ORDER BY total_spend DESC
LIMIT 10;

-- Failed requests
SELECT *
FROM api_usage
WHERE success = false
ORDER BY created_at DESC
LIMIT 20;
```

#### **Set Up Alerts**

```sql
-- Alert if daily spend > $50
SELECT
  user_id,
  SUM(cost_usd) as daily_spend
FROM api_usage
WHERE created_at >= DATE_TRUNC('day', NOW())
GROUP BY user_id
HAVING SUM(cost_usd) > 50.00;
```

---

### **7. Rollback Plan**

If issues arise after deployment:

#### **Temporary: Re-enable Anonymous Access**
```sql
-- EMERGENCY ONLY - Run in Supabase SQL editor
DROP POLICY "Users can view own brands" ON brands;
CREATE POLICY "Temp allow all" ON brands FOR SELECT USING (true);

-- Repeat for strategies and generated_content
```

#### **Revert to Old Code**
```bash
git revert HEAD
vercel --prod
```

---

## **📊 Expected Improvements**

### **Security**
- ✅ API keys no longer exposed in frontend
- ✅ Each user can only access their own data
- ✅ Rate limiting prevents cost explosions
- ✅ Input validation blocks injection attacks
- ✅ Secure backend scraping (no data leaks)

### **Reliability**
- ✅ Auto-retry on transient failures
- ✅ Exponential backoff for rate limits
- ✅ Circuit breaker for cascading failures
- ✅ Detailed error logging

### **Cost Control**
- ✅ Per-user budget caps ($50/month default)
- ✅ Hourly request limits (20/hour)
- ✅ Daily request limits (100/day)
- ✅ Usage tracking and alerts

### **User Experience**
- ✅ Proper login/signup flow
- ✅ Session persistence (stay logged in)
- ✅ Clear error messages
- ✅ No more "all data visible to everyone" confusion

---

## **🚨 Known Limitations**

### **What Still Needs Work**

1. **Email Verification Required**
   - Users must confirm email before using app
   - Can disable in Supabase → Auth → Email → "Confirm email" toggle

2. **Password Reset Not Fully Wired**
   - Reset link goes to `/reset-password` page (doesn't exist yet)
   - Need to create password reset form

3. **Team Collaboration Not Implemented**
   - `brand_members` table exists but not used
   - No UI to invite team members
   - No role-based permissions yet

4. **Migration from Anonymous Data**
   - Existing test data with `owner_id = '00000000...'` won't show up
   - Need manual migration script to reassign to real users

5. **Social Auth Not Configured**
   - Only email/password works
   - Google/GitHub login needs Supabase config

---

## **📚 Additional Resources**

- [Supabase Auth Docs](https://supabase.com/docs/guides/auth)
- [Supabase RLS Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Vercel Serverless Functions](https://vercel.com/docs/functions/serverless-functions)
- [Gemini API Pricing](https://ai.google.dev/pricing)

---

## **💬 Support**

If you encounter issues:

1. Check Supabase logs: Dashboard → Logs
2. Check Vercel logs: Dashboard → Deployments → [deployment] → Logs
3. Check browser console for frontend errors
4. Review this guide's Testing section

---

## **🎯 Next Steps**

After deploying these fixes:

1. **Test thoroughly** with real user accounts
2. **Monitor costs** for first 7 days
3. **Adjust quotas** based on usage patterns
4. **Implement missing features**:
   - Team collaboration
   - Social auth
   - Platform integrations (LinkedIn/Instagram APIs)
   - White-label branding
5. **Optimize performance**:
   - Cache AI responses
   - Batch agent operations
   - Add loading states

---

**Last Updated:** 2026-02-13
**Version:** 1.0.0
**Status:** ✅ Ready for Production (with testing)
