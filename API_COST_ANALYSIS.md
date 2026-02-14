# API Cost Analysis & Payment Plans

## **API Usage Breakdown for One Campaign**

Based on the actual code implementation, here's the complete API call structure:

---

### **Phase 1: Initial Campaign Creation** (One-time per campaign)

#### **Strategic Foundation (12-13 API calls)**
1. **Orchestrator Agent** (1 call) - Analyzes user input
2. **Phase 1 - Market Research** (5 calls):
   - Market Intelligence Agent
   - Competitor Analysis Agent
   - Audience Discovery Agent
   - Channel Intelligence Agent
   - Trend Detection Agent

3. **Phase 2 - Strategy Development** (4 calls):
   - Positioning Strategy Agent
   - Messaging Architect Agent
   - Narrative Designer Agent
   - Campaign Planner Agent

4. **Phase 3 - Execution Planning** (3 calls):
   - Content Strategy Agent
   - Community Outreach Agent
   - Performance Framework Agent

5. **Final Compilation** (1 call) - Consolidates all outputs

**Subtotal Phase 1:** 13-14 API calls

---

#### **Brand Tone Selection** (3-5 API calls)
- **Brand Tone Curator** (1 call) - Generates 3-5 tone options
- User selects preferred tone (no API cost)

**Subtotal:** 1 API call

---

### **Phase 2: Content Generation** (Monthly/Ongoing)

#### **Daily Content for Instagram/Social** (30-90 API calls/month)
Based on `services/geminiService.ts:getSingleDayContentPrompt()`:

**For 30 days of content:**
- Each day = 1 API call (generates: hook, body, CTA, hashtags, visual concept)
- **30 days = 30 API calls**

**For 90 days (quarterly):**
- **90 API calls**

---

#### **Content 360 Roadmap Generation** (5-15 API calls)
From `components/Content360Dashboard.tsx`:

**Per channel content generation:**
- Owned Media (Blog, Website, Email) - 3-5 calls
- Paid Media (Google Ads, Facebook Ads) - 2-3 calls
- Social Media (LinkedIn, Instagram, Twitter) - 3-5 calls
- Lifecycle (Onboarding, Retention) - 2-3 calls
- Earned Media (PR, Partnerships) - 1-2 calls

**Subtotal:** 10-15 API calls per Content 360 generation

---

#### **Visual Concepts Generation** (10-30 API calls/month)
Based on `services/imagePromptAgent.ts`:

- Each Instagram post can have visual concept generation
- Typically 10-30 concepts per month

**Subtotal:** 10-30 API calls

---

## **Total API Calls Per Month**

### **First Month (Campaign Setup + Content)**
```
Initial Campaign Creation:     14 calls
Brand Tone Selection:           1 call
30 Days Content:               30 calls
Content 360 Roadmap:           15 calls
Visual Concepts:               20 calls
─────────────────────────────────────
TOTAL FIRST MONTH:            ~80 API calls
```

### **Ongoing Months (Content Only)**
```
30 Days Content:               30 calls
Content 360 Updates:            5 calls
Visual Concepts:               20 calls
─────────────────────────────────────
TOTAL ONGOING:                ~55 API calls/month
```

---

## **Cost Estimation**

### **Gemini API Pricing (as of 2024)**

| Model | Input Price | Output Price | Avg Cost/Call |
|-------|-------------|--------------|---------------|
| **Gemini 2.0 Flash Exp** | $0.00 | $0.00 | **$0.00** (Free during preview) |
| **Gemini 1.5 Flash** | $0.075/1M tokens | $0.30/1M tokens | ~$0.008/call |
| **Gemini 1.5 Pro** | $1.25/1M tokens | $5.00/1M tokens | ~$0.125/call |

**Assumptions:**
- Average call uses 2,000 tokens input + 2,000 tokens output
- Current code uses `gemini-2.0-flash-exp` (FREE during preview)
- Production will likely use `gemini-1.5-flash` (paid)

---

### **Cost Scenarios**

#### **Scenario 1: Using Gemini 2.0 Flash Exp (Current)**
```
First Month:  80 calls × $0.00 = $0.00
Ongoing:      55 calls × $0.00 = $0.00/month
```
**✅ FREE** (while in preview)

---

#### **Scenario 2: Using Gemini 1.5 Flash (Production)**
```
First Month:  80 calls × $0.008 = $0.64
Ongoing:      55 calls × $0.008 = $0.44/month
```
**💰 ~$0.50/month per campaign**

---

#### **Scenario 3: Using Gemini 1.5 Pro (High Quality)**
```
First Month:  80 calls × $0.125 = $10.00
Ongoing:      55 calls × $0.125 = $6.88/month
```
**💰 ~$7/month per campaign**

---

### **Real-World Cost Estimates**

#### **For Solopreneurs (1-3 campaigns)**
```
Model: Gemini 1.5 Flash
Campaigns: 2 active campaigns
Monthly Cost: 2 × $0.50 = $1.00/month
Annual Cost: $12/year
```

#### **For Marketing Agencies (10-50 clients)**
```
Model: Gemini 1.5 Flash
Campaigns: 30 active campaigns
Monthly Cost: 30 × $0.50 = $15/month
Annual Cost: $180/year
```

#### **For Heavy Users (High Quality, Many Campaigns)**
```
Model: Gemini 1.5 Pro
Campaigns: 50 active campaigns
Monthly Cost: 50 × $7 = $350/month
Annual Cost: $4,200/year
```

---

## **Current Rate Limits (from code)**

From `SUPABASE_USAGE_TRACKING_SCHEMA.sql`:

```sql
monthly_budget_usd: $50.00 (default)
daily_request_limit: 100 requests
hourly_request_limit: 20 requests
```

**What this means:**
- User can generate ~55 API calls/month before hitting budget cap
- Can generate ~1.8 campaigns per month at $50 budget (using Gemini 1.5 Flash)
- Can generate ~7 campaigns per month at $50 budget (using Gemini 1.5 Pro)

---

## **💰 Recommended Payment Plans**

### **1. FREE TIER** (Loss Leader / Freemium)
```
Price: $0/month
Limits:
  - 1 active campaign
  - 30 API calls/month (enough for 30 days of content)
  - Gemini 2.0 Flash Exp only (while free)
  - No Content 360 generation
  - No visual concepts

Cost to You: $0 (using free preview model)
Target: Solopreneurs, trial users
```

---

### **2. STARTER PLAN** (Solopreneur)
```
Price: $19/month
Limits:
  - 3 active campaigns
  - 200 API calls/month
  - All features unlocked
  - Gemini 1.5 Flash

Cost to You: ~$3/month (3 campaigns × $1)
Margin: $16/month (84%)
Target: Solo entrepreneurs, small businesses
```

---

### **3. PRO PLAN** (Small Agency)
```
Price: $49/month
Limits:
  - 10 active campaigns
  - 600 API calls/month
  - Priority support
  - Gemini 1.5 Flash or Pro (user choice)
  - Team collaboration (when implemented)

Cost to You: ~$10/month (10 campaigns × $1)
Margin: $39/month (80%)
Target: Small marketing agencies, consultants
```

---

### **4. AGENCY PLAN** (Mid-Size Agency)
```
Price: $149/month
Limits:
  - 50 active campaigns
  - 3,000 API calls/month
  - Priority support
  - Gemini 1.5 Pro
  - White-label branding
  - Team collaboration
  - API access

Cost to You: ~$50/month (50 campaigns × $1)
Margin: $99/month (66%)
Target: Marketing agencies with 10-50 clients
```

---

### **5. ENTERPRISE PLAN** (Large Agency)
```
Price: Custom ($499+/month)
Limits:
  - Unlimited campaigns
  - Unlimited API calls
  - Dedicated support
  - Custom model fine-tuning
  - On-premise deployment option
  - SLA guarantees

Cost to You: $200-500/month (depends on usage)
Margin: 50-70%
Target: Large agencies, enterprises
```

---

## **💡 Pricing Strategy Recommendations**

### **1. Value-Based Pricing (Recommended)**

**Why it works:**
- Your cost is $0.50-$7 per campaign per month
- Agencies charge clients $500-$5,000/month for content marketing
- Your tool saves them 10-20 hours/month of work

**Price based on value delivered, not cost:**
```
If tool saves 10 hours/month at $100/hour = $1,000 value
Your price should be 10-30% of value = $100-$300/month
Actual cost to you = $5-$50/month
Margin = 80-95%
```

---

### **2. Usage-Based Pricing (Alternative)**

```
Base: $9/month (includes 1 campaign)
+ $5 per additional campaign
+ $0.01 per API call over quota

Example for 10 campaigns:
  Base: $9
  9 extra campaigns: $45
  Total: $54/month
  Your cost: ~$10
  Margin: $44 (81%)
```

---

### **3. Tiered + Overage (Hybrid - Best)**

```
Starter: $19/month (3 campaigns, 200 calls)
Pro: $49/month (10 campaigns, 600 calls)
Agency: $149/month (50 campaigns, 3000 calls)

Overages:
  Extra campaign: $5/month
  Extra 100 API calls: $2

Example: Pro user with 12 campaigns
  Base: $49
  2 extra campaigns: $10
  Total: $59/month
  Your cost: ~$12
  Margin: $47 (80%)
```

---

## **⚠️ Important Considerations**

### **1. Gemini 2.0 Flash Exp Won't Be Free Forever**
- Currently FREE during preview
- Will likely switch to paid model in 6-12 months
- Plan for Gemini 1.5 Flash pricing ($0.008/call)

### **2. Rate Limits Are Conservative**
Current limits in code:
```javascript
monthly_budget_usd: $50.00  // Too low for agencies
hourly_request_limit: 20    // Too low for bulk generation
```

**Recommended adjustments:**
```javascript
// FREE TIER
monthly_budget_usd: $0
daily_request_limit: 30
hourly_request_limit: 5

// STARTER
monthly_budget_usd: $5
daily_request_limit: 100
hourly_request_limit: 20

// PRO
monthly_budget_usd: $25
daily_request_limit: 300
hourly_request_limit: 50

// AGENCY
monthly_budget_usd: $100
daily_request_limit: 1000
hourly_request_limit: 200
```

### **3. Image Generation Costs Extra**
- Gemini Imagen: $0.04 per image
- If you add image generation (not just concepts):
  - 30 images/month = $1.20/month additional
  - Include this in pricing

### **4. Platform Integration Costs**
- LinkedIn API, Instagram API, Twitter API all have their own costs
- If you integrate publishing:
  - LinkedIn: Free (rate limited)
  - Instagram: Requires Facebook Business account
  - Twitter: $100-$5,000/month for API access

---

## **📊 Profit Projection**

### **Year 1 Projection (Conservative)**

```
Customers:
  Free: 100 users × $0 = $0
  Starter: 50 users × $19 = $950/month
  Pro: 20 users × $49 = $980/month
  Agency: 5 users × $149 = $745/month

Total Revenue: $2,675/month × 12 = $32,100/year

Costs:
  API costs (75 paid users × $5/month): $375/month
  Supabase (Pro plan): $25/month
  Vercel (Pro plan): $20/month
  Support/ops: $200/month

Total Costs: $620/month × 12 = $7,440/year

NET PROFIT: $24,660/year (77% margin)
```

### **Year 2 Projection (Growth)**

```
Customers:
  Free: 500 users × $0 = $0
  Starter: 200 users × $19 = $3,800/month
  Pro: 100 users × $49 = $4,900/month
  Agency: 30 users × $149 = $4,470/month
  Enterprise: 5 users × $499 = $2,495/month

Total Revenue: $15,665/month × 12 = $188,000/year

Costs:
  API costs (335 paid users × $10/month): $3,350/month
  Infrastructure: $500/month
  Support (2 people): $4,000/month

Total Costs: $7,850/month × 12 = $94,200/year

NET PROFIT: $93,800/year (50% margin)
```

---

## **🎯 Final Recommendations**

### **Recommended Pricing (Launch)**
```
FREE:     $0/month  (1 campaign, 30 calls, limited features)
STARTER:  $19/month (3 campaigns, 200 calls)
PRO:      $49/month (10 campaigns, 600 calls)
AGENCY:   $149/month (50 campaigns, 3000 calls)
ENTERPRISE: Custom ($499+)
```

### **Key Metrics to Track**
1. **Average API calls per user** - Adjust quotas
2. **Overage frequency** - Indicates plan fit
3. **Churn rate by plan** - Price sensitivity
4. **Cost per customer** - Ensure margins stay >70%

### **Pricing Evolution**
- **Month 1-3:** Launch with conservative limits to control costs
- **Month 4-6:** Adjust quotas based on actual usage data
- **Month 7-12:** Introduce overages and premium add-ons
- **Year 2:** Launch Enterprise plan with custom pricing

---

**Last Updated:** 2026-02-13
**Based on Code Version:** 1.0.0
**Gemini Pricing Source:** https://ai.google.dev/pricing
