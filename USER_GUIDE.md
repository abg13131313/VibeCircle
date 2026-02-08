# Strategic Marketing Intelligence System - Complete User Guide

## What Is This System?

The Strategic Marketing Intelligence System is an AI-powered marketing platform that takes you from **zero marketing knowledge** to a **fully executable 90-day marketing strategy** with daily content, analytics, and campaign management -- all driven by 13 specialized AI agents working behind the scenes.

In plain terms: you tell the system about your brand and business, and it produces a complete marketing plan with ready-to-publish content for Instagram, LinkedIn, Blog, Email, YouTube, and more.

---

## Table of Contents

1. [Before You Start (Setup)](#1-before-you-start-setup)
2. [Step 1: Brand Selection](#2-step-1-brand-selection)
3. [Step 2: Creating a New Campaign](#3-step-2-creating-a-new-campaign)
4. [Step 3: The 8-Step Strategy Intake Form](#4-step-3-the-8-step-strategy-intake-form)
5. [Step 4: AI Processing (What Happens Behind the Scenes)](#5-step-4-ai-processing)
6. [Step 5: Phase Checkpoint (Review Your Strategy)](#6-step-5-phase-checkpoint)
7. [Step 6: Brand Tone Selection](#7-step-6-brand-tone-selection)
8. [Step 7: Content Generation and 360 Roadmap](#8-step-7-content-generation-and-360-roadmap)
9. [Step 8: The Marketing Command Center](#9-step-8-the-marketing-command-center)
10. [Step 9: Weekly Campaign Execution Cycle](#10-step-9-weekly-campaign-execution-cycle)
11. [All Features at a Glance](#11-all-features-at-a-glance)
12. [Tips for Getting the Best Results](#12-tips-for-getting-the-best-results)
13. [Troubleshooting Common Issues](#13-troubleshooting-common-issues)

---

## 1. Before You Start (Setup)

### What You Need

| Requirement | Where to Get It |
|---|---|
| **Node.js** (v18 or higher) | https://nodejs.org |
| **Google Gemini API Key** | https://aistudio.google.com/app/apikey |
| **Supabase Project** (URL + Anon Key) | https://supabase.com |

### Installation Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd Strategic-markeiting

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env.local
```

### Configure Your `.env.local`

Open `.env.local` and fill in your keys:

```env
# Gemini API Key - powers all 13 AI agents and content generation
API_KEY=your_gemini_api_key_here
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Supabase - stores your brands, campaigns, content, and analytics
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Set Up the Database

Before using the system, you need to create the database tables in Supabase:

1. Go to your Supabase project dashboard
2. Open the **SQL Editor**
3. Copy and paste the contents of `SUPABASE_STRATEGIC_CAMPAIGN_SCHEMA.sql` (found in the project root)
4. Run the SQL -- this creates all 8 tables with proper relationships and security policies

### Start the App

```bash
npm run dev
```

The app will open at **http://localhost:3000**. You are now ready to use the system.

---

## 2. Step 1: Brand Selection

**URL:** `/brands`

When you first open the app, you land on the **Brand Selection** screen. This is your starting hub.

### What You Can Do Here

- **View all your brands** -- Each brand appears as a card with its name, logo, industry, and website
- **Create a new brand** -- Click the "Create Brand" button to open the brand creation modal
- **Select an existing brand** -- Click on any brand card to enter that brand's dashboard

### Creating a New Brand

When you click "Create Brand", a modal appears asking for:

| Field | What to Enter | Required? |
|---|---|---|
| **Brand Name** | Your business or brand name | Yes |
| **Logo URL** | A link to your brand logo image | No |
| **Website** | Your business website URL | No |
| **Industry** | What industry you operate in (e.g., "SaaS", "E-commerce", "Health & Fitness") | No |
| **Description** | A brief description of your brand | No |

After saving, the brand is stored in your Supabase database and appears in your brand list. Click on it to proceed.

---

## 3. Step 2: Creating a New Campaign

**URL:** `/brands/{brandId}/campaigns`

After selecting a brand, you arrive at the **Brand Dashboard**. This is the hub for all campaigns under that brand.

### What You See Here

- **Brand header** with name, logo, industry, and website link
- **List of existing campaigns** with their status (draft, in_progress, completed, archived)
- **"Create New Campaign"** button to start a fresh strategy

### Campaign Statuses

| Status | Meaning |
|---|---|
| **Draft** | Campaign created but AI strategy not yet run |
| **In Progress** | Campaign is actively being executed week-by-week |
| **Completed** | All campaign weeks finished |
| **Archived** | Campaign stored for reference, no longer active |

Click **"Create New Campaign"** to begin the strategy intake process.

---

## 4. Step 3: The 8-Step Strategy Intake Form

**URL:** `/brands/{brandId}/campaigns/{campaignId}/create`

This is the most important step. The quality of the AI-generated strategy depends directly on the quality of information you provide here. The form has 8 steps with a progress bar at the top.

### Step 1 of 8: Brand Foundation

*"Who you are and what you offer"*

| Field | What to Enter | Example |
|---|---|---|
| **Campaign Name** | A name for this specific campaign | "Q1 2026 Product Launch" |
| **Product/Service Name** | What you are marketing | "FitTracker Pro" |
| **Brand Logo URL** | Link to your logo | https://example.com/logo.png |
| **Website URL** | Your website (the AI will scrape it for context) | https://fittracker.com |
| **One-Line Description** | Elevator pitch in one sentence | "AI-powered fitness tracker that adapts workouts to your recovery patterns" |

**Pro tip:** Providing your website URL is highly recommended. The system scrapes your website to extract product features, value propositions, and brand context -- this significantly improves the AI output.

### Step 2 of 8: Business Context

*"Your industry, stage, and goals"*

| Field | Options |
|---|---|
| **Industry** | Free text (e.g., "Health Tech", "B2B SaaS", "Fashion") |
| **Business Stage** | Pre-launch / Early Traction / Growing / Established / Enterprise |
| **Primary Goal** | Lead Generation / Brand Awareness / Sales / Community Building / Product Launch |
| **Goal Details** | Free text describing your specific objectives |

### Step 3 of 8: Target Audience

*"Who you serve and their struggles"*

| Field | What to Enter |
|---|---|
| **Ideal Customer** | Describe your perfect customer in detail |
| **Pain Point** | The #1 problem your product solves for them |
| **Geography** | Select target regions (multi-select: US, Canada, UK, Europe, India, Global, etc.) |
| **Company Size** | If B2B, the size of companies you target |

### Step 4 of 8: Competitive Landscape

*"How you stand apart"*

| Field | What to Enter |
|---|---|
| **Known Competitors** | List your competitors (comma-separated) |
| **Differentiation** | What makes you different/better than competitors |

### Step 5 of 8: Brand Identity

*"Your values, story, and promise"*

| Field | What to Enter |
|---|---|
| **Brand Values** | Select from presets (Innovation, Transparency, Quality, Sustainability, Community, Simplicity, Trust, Empowerment, Speed, Affordability, Education, Creativity) or add your own |
| **Brand Promise** | The core commitment you make to customers |
| **Brand Story** | Your origin story -- why you started, what drives you |
| **Tone Keywords** | Select from presets (Authoritative, Friendly, Witty, Inspirational, Direct, Empathetic, Bold, Educational, Conversational, Provocative) |
| **Visual Style** | Modern Minimal / Bold Vibrant / Corporate Professional / Organic Natural |

### Step 6 of 8: Brand Voice

*"How you communicate"*

| Field | Options |
|---|---|
| **Communication Style** | Founder Authentic / Corporate Professional / Community Leader / Expert Authority |
| **Content Creator** | Founder / Marketing Team / Agency / AI-Assisted |
| **Available Time** | Low (1-2 hrs/week) / Medium (3-5 hrs/week) / High (5+ hrs/week) |

**Why this matters:** The AI adjusts content volume and complexity based on your available time. If you select "Low", it prioritizes high-impact, low-effort content.

### Step 7 of 8: Current Channels

*"Where you are today"*

| Field | What to Enter |
|---|---|
| **Active Channels** | Multi-select from: Instagram, LinkedIn, Twitter/X, YouTube, TikTok, Blog, Email Marketing, Facebook, Pinterest, Podcast |
| **Biggest Challenge** | Free text -- what is your biggest marketing struggle right now? |
| **Current Audience Size** | Approximate total followers/subscribers across all channels |
| **Content Frequency** | Rarely / Few per week / Daily / Multiple daily |
| **Monthly Budget** | Your marketing budget in dollars |

### Step 8 of 8: Review & Launch

*"Confirm your strategy brief"*

This step shows a summary of everything you entered. Review it carefully -- once you click **"Launch Strategy"**, the AI agents begin processing.

---

## 5. Step 4: AI Processing

**URL:** `/brands/{brandId}/campaigns/{campaignId}/processing`

After launching, you see the **Progress Tracker** screen. This is where 13 AI agents analyze your inputs and build your strategy. The screen shows each agent's status in real time.

### What the AI Agents Do (In Order)

The system runs 5 phases of AI analysis. Each phase builds on the previous one.

#### Phase 0: Data Preparation
| Agent | What It Does |
|---|---|
| **Orchestrator** | Combines your form data + scraped website content into a structured brief. Extracts product features, value propositions, and audience hints. Flags any gaps in data. |

#### Phase 1: Market Intelligence (Runs in Parallel)
| Agent | What It Does |
|---|---|
| **Market Intelligence** | Researches your industry: market size, growth rates, key trends, opportunities, and threats. Creates target personas. Uses Google Search for real-time data. |
| **Competitor Analysis** | Maps your competitive landscape: direct/indirect competitors, their strengths/weaknesses, pricing, market gaps, and where you can win. Uses Google Search. |
| **Audience Discovery** | Identifies target audience segments, online communities (Reddit, Discord, forums), content preferences, buying triggers, and objections. Uses Google Search. |
| **Channel Intelligence** | Recommends the best marketing channels for your business. Estimates ROI potential per channel. Suggests content types for each. Factors in your available time. |
| **Trend Detection** | Finds emerging trends in your industry, viral content patterns, seasonal opportunities, and content hooks you can leverage. Uses Google Search. |

#### Phase 2: Strategic Synthesis (Runs in Parallel)
| Agent | What It Does |
|---|---|
| **Positioning** | Defines your unique market position. Creates a positioning statement that differentiates you from every competitor identified in Phase 1. |
| **Messaging** | Crafts your core messages, taglines, value propositions, and unique selling points. Creates message variants for different audiences. |
| **Narrative** | Designs your brand story framework: emotional hooks, customer transformation narrative, and storytelling structure for content. |
| **Campaign Planner** | Creates the full 90-day campaign roadmap with weekly milestones, objectives, and a phased execution timeline. |

#### Phase 3: Tactical Execution
| Agent | What It Does |
|---|---|
| **Content Strategy** | Defines 3-5 content pillars, content mix per channel, editorial calendar structure, and weekly content themes. |
| **Community Playbook** | Creates community engagement tactics, relationship-building strategies, outreach approaches, and conversation starters. |
| **Performance Framework** | Sets KPIs per channel, success metrics, tracking frameworks, and reporting templates. |

#### Phase 4: Plan Compilation
All outputs from Phases 1-3 are consolidated into a single comprehensive strategy document (the `final_plan`).

### What You See On Screen

Each agent shows as a card with a status indicator:

| Status | Meaning |
|---|---|
| **Idle** (gray) | Not yet started |
| **Running** (blue, animated) | Currently processing |
| **Complete** (green) | Successfully finished |
| **Error** (red) | Failed (system auto-retries up to 5 times) |

The whole process typically runs for 1-3 minutes depending on API response times. The system has built-in retry logic with exponential backoff -- if an agent fails due to rate limits or temporary API issues, it automatically retries up to 5 times.

---

## 6. Step 5: Phase Checkpoint

**URL:** `/brands/{brandId}/campaigns/{campaignId}/checkpoint`

After AI processing completes, you arrive at the **Phase Checkpoint**. This is a review gate where you can examine what the AI has produced before moving forward.

### What You Can Do Here

- **Read the full strategy** -- See market research, competitive analysis, audience insights, positioning, messaging, and the 90-day campaign plan
- **Export to PDF** -- Download any phase's output as a formatted PDF document
- **Review phase-by-phase** -- Navigate through Phase 1 (Market Intelligence), Phase 2 (Strategy), Phase 3 (Execution Plan), and Phase 4 (Final Compiled Plan)
- **Approve and continue** -- Move forward to brand tone selection

### Phase Reports

The Phase Reports component lets you view detailed outputs from each AI agent organized by phase. You can expand/collapse sections and export individual phase reports as PDFs.

---

## 7. Step 6: Brand Tone Selection

After approving the strategy, the system runs the **Brand Tone Curator** agent. This agent generates 3-5 distinct tone options based on your brand identity and strategy.

### What You See

Each tone option includes:

- **Tone name** (e.g., "Confident Mentor", "Friendly Expert", "Bold Challenger")
- **Description** of the tone's personality
- **5 example posts** showing how the tone sounds in practice across different platforms

### What You Do

1. Read through all tone options
2. See how each tone would sound on Instagram, LinkedIn, email, etc.
3. **Select the tone that best represents your brand**

Your selection is saved and used for all subsequent content generation. This ensures every piece of content the system generates sounds consistent with your brand voice.

### After Tone Selection

The system triggers the **Execution Layer** generation:

| Agent | What It Does |
|---|---|
| **Daily Content Scheduler** | Generates Day 1 through Day 7 content for Week 1, aligned with your selected tone |
| **Visual Conceptor** | Creates a visual design system: color palettes, typography, layout styles, imagery guidelines, and AI image prompts |
| **Package Assembler** | Compiles everything into a final execution package |

---

## 8. Step 7: Content Generation and 360 Roadmap

### 360-Degree Content Roadmap

**URL:** `/brands/{brandId}/campaigns/{campaignId}/roadmap`

The system generates a comprehensive content roadmap covering every marketing channel:

| Channel Category | Channels Covered |
|---|---|
| **Owned Media** | Blog posts, Email newsletters, Landing pages, Lead magnets |
| **Paid Media** | Google Ads, Meta/Facebook Ads, YouTube Ads |
| **Social Media** | Instagram, LinkedIn, Twitter/X, YouTube, TikTok |
| **Lifecycle Marketing** | Onboarding sequences, Retention campaigns, Upsell flows |
| **Earned Media** | PR outreach, Case studies, Reviews, Guest posts |

For each channel, the roadmap includes:
- Recommended content types
- Posting frequency
- Content themes aligned with your strategy
- Expected outcomes

### Generating Content

From the roadmap or the Content Calendar, you can **generate content for any channel**. When you click "Generate" on a channel:

1. The AI creates platform-specific content following your selected tone
2. Content includes: headline/caption, body text, call-to-action, hashtags (where relevant)
3. For Instagram, the system also generates AI images using Pollinations.ai
4. Generated content is saved to the database with status "generated"

---

## 9. Step 8: The Marketing Command Center

**URL:** `/brands/{brandId}/campaigns/{campaignId}`

This is where you spend most of your time during campaign execution. The Command Center is a full marketing dashboard with a sidebar navigation containing 11 tools.

### Campaign HQ (Dashboard Tab)

The main overview screen showing:

- Campaign name, status, and progress
- Current week indicator (e.g., "Week 2 of 4")
- Phase status for each week (pending / active / completed / adjusted)
- Quick stats: content generated, content published, overall progress
- Quick actions to generate content, start a weekly review, or adjust the plan

### Content Calendar

A calendar view of all your content mapped across the campaign timeline.

**What you can do:**
- View content by week or as a list
- See which content is generated, scheduled, or published
- Click on any content item to edit it
- Generate new content for specific days/channels
- Filter by channel (Instagram, LinkedIn, Blog, etc.)

### Content Editor

A full content editing interface where you can:

- **Edit any generated content** -- Modify captions, body text, CTAs, hashtags
- **Create content variants** -- A/B test different versions of the same piece
- **Track edit history** -- See all previous versions
- **Change content status** -- Move through the workflow: Draft -> Review -> Approved -> Scheduled -> Published
- **SEO scoring** -- For blog content, see an SEO score and optimization suggestions
- **Preview** -- See how the content will look before publishing

### Scheduling Queue

Manage your content publishing schedule:

- View all content ready to be scheduled
- Set publish dates and times
- Reorder the queue by drag priority
- See content grouped by platform
- Track what is scheduled vs. what is still in draft

### Analytics Dashboard

Track campaign performance with visual charts:

- **Time ranges:** 30-day, 60-day, or 90-day views
- **Metrics tracked:**
  - Impressions and Reach
  - Engagement (likes, comments, shares)
  - Click-through Rate (CTR)
  - Conversions
  - Follower growth
- **Visualizations:** Line charts, bar charts, and summary cards powered by Recharts
- **Channel breakdown:** See performance per platform
- **Top performing content:** Identify what is working best

### Weekly Review

The automated weekly performance review system:

**How it works:**
1. At the end of each campaign week, click "Generate Weekly Review"
2. The AI analyzes your actual metrics vs. target KPIs
3. You get a detailed report with:
   - **Performance summary** -- How did the week go overall?
   - **Actual vs. target metrics** -- Side-by-side comparison
   - **Top performing content** -- What worked best and why
   - **Channel performance** -- Which platforms over/under-performed
   - **Budget impact** -- Spending efficiency and ROI
   - **Competitor movements** -- Notable competitive changes
   - **AI recommendations** -- Specific suggestions for next week

**After the review, you have 3 options:**
1. **Approve AI recommendations** -- Let the system adjust next week's plan automatically
2. **Manual adjustments** -- Make your own changes to the upcoming week
3. **Keep original plan** -- Proceed with the original strategy unchanged

This iterative review loop is what makes the system powerful -- each week's plan can be refined based on real performance data.

### SEO Tools

Search engine optimization features:

- Keyword suggestions based on your strategy
- Content SEO scoring
- Title and meta description optimization
- Readability analysis
- Internal linking recommendations

### Leads & CRM

Basic lead management:

- Track leads generated from campaigns
- Lead status tracking (new, contacted, qualified, converted)
- Source attribution (which channel/content generated the lead)
- Lead notes and follow-up tracking

### Budget Manager

Financial tracking for your campaigns:

- Set monthly/weekly budgets
- Track spending by channel
- ROI calculations per channel and per content piece
- Budget vs. actual comparison
- Spending alerts when approaching limits
- Budget optimization recommendations

### Competitors

Competitive intelligence monitoring:

- Track competitor activities
- Monitor competitor content strategies
- Competitive positioning comparison
- Market share insights
- Alert system for significant competitor moves

### Community Hub

Community engagement tracking:

- Monitor community interactions
- Track engagement metrics
- Community growth tracking
- Conversation and outreach management
- Relationship mapping

---

## 10. Step 9: Weekly Campaign Execution Cycle

The system is designed for a **weekly execution loop** over your campaign duration (typically 4 weeks for a 90-day strategy broken into phases).

### Week-by-Week Flow

```
WEEK 1
  |-- Phase 1 activates automatically
  |-- Generate content for Week 1
  |-- Publish content daily
  |-- Track metrics
  |-- End of week: Run Weekly Review
  |-- Review AI recommendations
  |-- Approve/adjust plan for Week 2
  |
WEEK 2
  |-- Phase 2 activates with any adjustments
  |-- Generate content for Week 2
  |-- Publish content daily
  |-- Track metrics
  |-- End of week: Run Weekly Review
  |-- ...
  |
WEEK 3 & 4: Same cycle
  |
CAMPAIGN COMPLETE
  |-- Final performance report
  |-- Learnings extracted
  |-- Campaign archived
```

### Phase Navigation

The **Phase Navigator** component lets you:

- See all campaign phases at a glance
- Jump between weeks
- View phase-specific KPIs and targets
- Track content generation progress per phase
- See which phases are pending, active, completed, or adjusted

### Mid-Campaign Adjustments

At any point during the campaign, you can make adjustments:

| Adjustment Type | What It Means |
|---|---|
| **Content Pivot** | Change the type of content being produced |
| **Timeline Shift** | Extend or compress the campaign timeline |
| **Goal Update** | Modify campaign objectives based on learnings |
| **Resource Reallocation** | Shift budget between channels |
| **Tactical Change** | Modify specific tactics within a phase |

Each adjustment is tracked with:
- Before/after state
- Rationale for the change
- Estimated impact
- Actual impact (measured after implementation)
- Approval status

---

## 11. All Features at a Glance

### Strategy & Planning
- 13 AI agents for comprehensive market research and strategy creation
- Website scraping for automatic brand context extraction
- 90-day campaign roadmap with weekly milestones
- Multi-phase execution planning
- Competitive landscape analysis with real-time search data
- Audience persona generation with community discovery

### Content Creation
- Platform-specific content generation (Instagram, LinkedIn, Blog, Email, YouTube, Twitter/X, TikTok)
- AI image generation for Instagram (via Pollinations.ai)
- Brand tone customization with multiple options and examples
- 360-degree content roadmap across all marketing channels
- Content variants for A/B testing
- Daily content scheduling (Day 1-7 per week)
- Visual design system generation (colors, typography, layout)

### Campaign Management
- Multi-brand support -- manage multiple businesses from one account
- Named campaigns with objectives and timelines
- Week-by-week phased execution
- Phase activation and completion tracking
- Content status workflow (draft -> review -> approved -> scheduled -> published)
- Mid-campaign adjustment system with tracking

### Analytics & Optimization
- Real-time analytics dashboard (30/60/90 day views)
- Metrics: impressions, reach, engagement, clicks, conversions, follower growth
- Channel-specific performance breakdown
- Top performing content identification
- AI-powered weekly reviews with recommendations
- Budget vs. ROI tracking
- Competitor monitoring and alerts

### Export & Reporting
- PDF export for strategy documents and phase reports
- Phase-by-phase reporting
- Weekly review reports
- Campaign performance summaries

### Data & Storage
- All data persisted in Supabase (PostgreSQL)
- Local storage fallback for temporary state
- Row-Level Security for data isolation
- Team collaboration support (owner, admin, editor, viewer roles)

---

## 12. Tips for Getting the Best Results

### During Strategy Intake (The 8-Step Form)

1. **Always provide your website URL.** The system scrapes it for product features, value props, and context. This dramatically improves AI output quality.

2. **Be specific about your ideal customer.** Instead of "small business owners", write "B2B SaaS founders with 10-50 employees who struggle with customer retention and have tried at least 2 other solutions."

3. **Name your actual competitors.** The AI uses Google Search to research them. Real competitor names produce real competitive intelligence.

4. **Write a genuine brand story.** The narrative agent uses this to create emotionally resonant content. Generic stories produce generic content.

5. **Be honest about your available time.** The system adjusts content volume and complexity accordingly. Overcommitting leads to a plan you cannot execute.

6. **Select your actual active channels.** The AI prioritizes channels you are already on while recommending new ones strategically.

### During Tone Selection

7. **Read all example posts carefully.** The tone you select affects every piece of content the system generates for the entire campaign. Take your time here.

### During Campaign Execution

8. **Run weekly reviews consistently.** The review system is the core feedback loop. Skipping reviews means missing optimization opportunities.

9. **Use the AI recommendations.** The system learns from your actual performance data. Its Week 2 suggestions are better informed than your original Week 2 plan.

10. **Generate content in batches, not all at once.** Generate Week 1 content first, execute it, review performance, then generate Week 2 content with adjustments.

---

## 13. Troubleshooting Common Issues

### "AI agents keep failing"

- **Check your Gemini API key** -- Make sure `VITE_GEMINI_API_KEY` is set correctly in `.env.local`
- **Rate limits** -- The Gemini API has rate limits. The system retries up to 5 times with exponential backoff (waits up to 90 seconds between retries). If you are hitting rate limits consistently, wait a few minutes and try again.
- **API quota exceeded** -- Check your Gemini API usage dashboard. Free tier has daily limits.

### "No data showing up / campaigns not saving"

- **Check Supabase connection** -- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- **Database tables not created** -- Make sure you ran the SQL schema file in Supabase SQL Editor
- **RLS policies** -- Ensure Row-Level Security policies are correctly applied (they are included in the schema SQL file)

### "Website scraping not working"

- The system uses a CORS proxy (allorigins.win) to scrape websites. Some websites block scraping entirely. If scraping fails, the system continues gracefully without website context -- your strategy will still be generated, just with less context.

### "Images not generating"

- Instagram images are generated via Pollinations.ai (a free external service). If the service is down or slow, image generation may fail. The content itself (captions, text) will still be generated.

### "App not starting"

```bash
# Make sure dependencies are installed
npm install

# Check that .env.local exists with all required keys
cat .env.local

# Start the dev server
npm run dev
```

The app should be accessible at http://localhost:3000.

---

## Quick Reference: User Journey Map

```
[Open App] --> [Select/Create Brand] --> [Create Campaign]
                                              |
                                    [Fill 8-Step Form]
                                              |
                                    [AI Agents Process]
                                    (1-3 minutes, 13 agents)
                                              |
                                    [Review Strategy at Checkpoint]
                                              |
                                    [Select Brand Tone]
                                              |
                                    [View 360 Content Roadmap]
                                              |
                                    [Enter Command Center]
                                              |
                          +-------------------+-------------------+
                          |                   |                   |
                    [Generate          [Track via           [Run Weekly
                     Content]          Analytics]            Reviews]
                          |                   |                   |
                    [Schedule &         [Monitor             [Apply AI
                     Publish]           Performance]         Adjustments]
                          |                   |                   |
                          +-------------------+-------------------+
                                              |
                                    [Complete Campaign]
```

---

*This document covers the complete user workflow of the Strategic Marketing Intelligence System from first launch to campaign completion. For technical architecture details, see `STRATEGIC_CAMPAIGN_ARCHITECTURE.md`. For database schema details, see `SUPABASE_DATABASE_SCHEMA.md`.*
