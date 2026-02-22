# Strategic Marketing Intelligence System — App Documentation

> **Last Updated:** 2026-02-22
> **Purpose:** Single source of truth for what this app does, its full flow, and every capability — including what is visible vs invisible to the user.
> **Update this file after every feature change.**

---

## Table of Contents
1. [What This App Does](#1-what-this-app-does)
2. [Tech Stack](#2-tech-stack)
3. [Full User Flow](#3-full-user-flow)
4. [All Capabilities](#4-all-capabilities)
5. [UI vs Background — Gap Analysis](#5-ui-vs-background--gap-analysis)
6. [Component Map](#6-component-map)
7. [Database Schema](#7-database-schema)
8. [Background Services](#8-background-services)
9. [API Endpoints](#9-api-endpoints)
10. [Environment Variables](#10-environment-variables)
11. [Known UI Gaps (Action Required)](#11-known-ui-gaps-action-required)

---

## 1. What This App Does

**Strategic Marketing Intelligence System** turns a product description into a complete, execution-ready 90-day marketing campaign using 18 specialized AI agents.

A user enters basic product info → AI runs market research, writes strategy, plans content, generates 30+ days of social posts, and publishes them automatically to Instagram, LinkedIn, Twitter, YouTube, and Facebook.

**In plain English:**
- Input: product URL + description + target customer
- Output: brand strategy + content calendar + auto-published social media posts

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Vite |
| Routing | React Router v7 |
| Charts | Recharts |
| Icons | lucide-react |
| PDF Export | html2pdf.js |
| HTML Sanitization | DOMPurify |
| Backend | Vercel Serverless Functions (`/api`) |
| Database | Supabase (PostgreSQL + RLS) |
| Auth | Supabase Auth (email + OAuth) |
| AI Engine | Google Gemini 2.0 Flash (text) + Gemini 2.5 Flash (images) |
| Social OAuth | Facebook, Instagram, LinkedIn, Twitter, YouTube |

---

## 3. Full User Flow

```
STEP 1 — Authentication
  └─ User signs up / logs in
  └─ Landing page shown to unauthenticated users

STEP 2 — Brand Selection
  └─ User picks existing brand or creates a new one
  └─ Each brand is isolated; data never mixes across brands

STEP 3 — Brand Dashboard
  └─ Lists all campaigns for the selected brand
  └─ User clicks "New Campaign" or resumes an existing one

STEP 4 — Strategy Intake Form (8 steps)
  └─ Stage 1 (Quick Launch): website URL, product description, target customer
  └─ Stage 2 (Deep Refinement): goals, budget, competitors, channels, tone hints
  └─ Website scraping: app auto-fetches product info from the URL
  └─ PDF upload: user can upload docs for context extraction
  └─ Form saved to Supabase automatically

STEP 5 — AI Orchestration (18 Agents, ~10–20 min)
  ├─ Phase 1 (Market Research) — 7 agents run in PARALLEL:
  │   ├─ Market Intelligence Agent
  │   ├─ Competitor Analysis Agent
  │   ├─ Audience Discovery Agent
  │   ├─ Channel Intelligence Agent
  │   ├─ Trend Detection Agent
  │   ├─ Voice of Customer (VOC) Agent
  │   └─ Psychological Architecture Agent
  │
  ├─ [HUMAN CHECKPOINT 1] Research Validation
  │   └─ User confirms/edits competitor list and audience assumptions
  │
  ├─ Phase 2 (Strategy) — 4 agents run SEQUENTIALLY:
  │   ├─ Positioning Strategy Agent
  │   ├─ Messaging Architect Agent
  │   ├─ Narrative Designer Agent
  │   └─ Campaign Planner Agent
  │
  ├─ [HUMAN CHECKPOINT 2] Positioning Approval
  │   └─ User approves brand positioning before strategy locks in
  │
  ├─ [HUMAN CHECKPOINT 3] Message Approval
  │   └─ User stars favorite messages, flags unwanted angles
  │
  ├─ Phase 3 (Execution Planning) — 3 agents SEQUENTIALLY:
  │   ├─ Content Strategy Agent
  │   ├─ Community Outreach Agent
  │   └─ Performance Framework Agent
  │
  ├─ Phase 4 — Plan Consolidation (final compilation)
  │
  └─ Brand Tone Selection
      └─ AI generates 3–5 tone options; user picks one

STEP 6 — Content Generation (30+ Days)
  └─ AI generates daily content for 30 days consecutively
  └─ Quality Gate Agent rewrites any generic/banned-phrase content
  └─ Image Art Director Agent creates cinematic image briefs
  └─ [HUMAN CHECKPOINT 4] Content Batch Review — user stars best posts
  └─ [HUMAN CHECKPOINT 5] Visual Direction — user picks visual concept

STEP 7 — Content 360 Dashboard
  └─ Multi-channel roadmap displayed (Owned, Paid, Social, Earned, Lifecycle)
  └─ Week-by-week campaign plan

STEP 8 — Master Content Calendar
  └─ Calendar and list view of all 30 days
  └─ Filter by channel (Instagram, LinkedIn, Blog, Email, YouTube, Twitter)
  └─ Edit, approve, schedule, or publish any post

STEP 9 — Marketing Command Center (10 tools)
  └─ Campaign HQ, Content Calendar, Content Editor, Scheduling Queue,
     Analytics Dashboard, Weekly Review, SEO Tools, Leads & CRM,
     Budget Manager, Competitor Monitor, Community Hub

STEP 10 — Background Publishing
  └─ Scheduler checks every 60 seconds for posts due to publish
  └─ Job Queue processes up to 3 concurrent publishing jobs
  └─ Retry logic: up to 3 retries with exponential backoff (2s, 4s, 8s)
  └─ Publishing history saved to Supabase
```

---

## 4. All Capabilities

### 4.1 Intake & Research
| Capability | Available | Visible in UI |
|---|---|---|
| 8-step intake form with progressive disclosure | ✅ | ✅ |
| Website URL scraping for product intelligence | ✅ | ✅ (scraping modal) |
| PDF document upload & text extraction | ✅ | ✅ |
| Form auto-save to Supabase | ✅ | ❌ (silent) |

### 4.2 AI Agent Pipeline
| Capability | Available | Visible in UI |
|---|---|---|
| 7 parallel market research agents | ✅ | ✅ (ProgressTracker) |
| 4 sequential strategy agents | ✅ | ✅ (ProgressTracker) |
| 3 execution planning agents | ✅ | ✅ (ProgressTracker) |
| Content Quality Gate (80+ banned phrases) | ✅ | ❌ (runs silently) |
| Image Art Director Agent (cinematic briefs) | ✅ | ❌ (runs silently) |
| Per-agent status (running / done / failed / queued) | ✅ | ✅ (ProgressTracker) |
| Overall progress bar | ✅ | ✅ (ProgressTracker) |
| Error banner on agent failure | ✅ | ✅ (ProgressTracker) |
| Elapsed time / ETA per agent | ❌ | ❌ |

### 4.3 Human Checkpoints (5 Gates)
| Checkpoint | Available | Visible in UI |
|---|---|---|
| Checkpoint 1: Research Validation | ✅ | ✅ |
| Checkpoint 2: Positioning Approval | ✅ | ✅ |
| Checkpoint 3: Message Approval (starring) | ✅ | ✅ |
| Checkpoint 4: Content Batch Review (starring) | ✅ | ✅ |
| Checkpoint 5: Visual Direction Selection | ✅ | ✅ |

### 4.4 Brand & Tone
| Capability | Available | Visible in UI |
|---|---|---|
| Multi-brand management | ✅ | ✅ |
| Brand isolation (RLS) | ✅ | ❌ (infrastructure) |
| AI-generated tone options (3–5) | ✅ | ✅ (BrandToneSelector) |
| Voice & personality guidelines | ✅ | ✅ |

### 4.5 Content Generation
| Capability | Available | Visible in UI |
|---|---|---|
| 30 days of daily social content | ✅ | ✅ (DailyContentProgress) |
| Day-by-day progress tracker | ✅ | ✅ (progress bar + day boxes) |
| Multi-format content (Posts, Carousels, Threads, Articles) | ✅ | ✅ |
| Context-aware generation (uses previous days) | ✅ | ❌ (invisible) |
| Style reference from starred posts | ✅ | ❌ (invisible) |
| Estimated time per day / completion | ❌ | ❌ |
| Failed day error state | ❌ | ❌ |

### 4.6 Content 360 Dashboard
| Capability | Available | Visible in UI |
|---|---|---|
| Owned media roadmap (Blog, Email, Landing Pages) | ✅ | ✅ |
| Paid media roadmap (Google, Meta, LinkedIn Ads) | ✅ | ✅ |
| Social media roadmap (all 5 platforms) | ✅ | ✅ |
| Earned media roadmap (PR, Influencer) | ✅ | ✅ |
| Lifecycle sequences (Welcome, Nurture, Launch) | ✅ | ✅ |

### 4.7 Master Content Calendar
| Capability | Available | Visible in UI |
|---|---|---|
| Calendar view (week/day) | ✅ | ✅ |
| List view | ✅ | ✅ |
| Channel filter (6 platforms) | ✅ | ✅ |
| Edit posts inline | ✅ | ✅ (ContentEditor) |
| AI rewrite posts | ✅ | ✅ |
| "Publish Now" button | ✅ | ✅ |
| Schedule for later | ✅ | ✅ |
| Image generation per post | ✅ | ✅ |
| Publishing status on each post card | ✅ | ✅ |

### 4.8 Marketing Command Center (10 Tools)
| Tool | Available | Visible in UI |
|---|---|---|
| Campaign HQ Dashboard | ✅ | ✅ |
| Content Calendar | ✅ | ✅ |
| Content Editor (edit + AI rewrite + variants) | ✅ | ✅ |
| Scheduling Queue | ✅ | ✅ |
| Analytics Dashboard (Recharts) | ✅ | ✅ |
| Weekly Review (grades + recommendations) | ✅ | ✅ |
| SEO Tools | ✅ | ✅ |
| Leads & CRM | ✅ | ✅ |
| Budget Manager | ✅ | ✅ |
| Competitor Monitor | ✅ | ✅ |
| Community Hub | ✅ | ✅ |

### 4.9 Social Media Integration
| Capability | Available | Visible in UI |
|---|---|---|
| OAuth connect: Instagram, LinkedIn, Twitter, YouTube, Facebook | ✅ | ✅ |
| Token refresh (auto) | ✅ | ❌ (silent) |
| Multi-platform publishing | ✅ | ✅ |
| Media upload support | ✅ | ✅ |
| Publishing history log | ✅ | ✅ |
| Real-time engagement metrics | ✅ | ✅ (Analytics) |

### 4.10 Background Services
| Service | Available | Visible in UI |
|---|---|---|
| Auto-scheduler (checks every 60s) | ✅ | ⚠️ Partial (status badge only) |
| Job Queue (3 concurrent slots) | ✅ | ⚠️ Partial (counts only) |
| Retry logic with exponential backoff | ✅ | ❌ (completely invisible) |
| Job failure error details | ✅ (in code) | ❌ (not shown in UI) |
| Pause / cancel individual jobs | ✅ (in code) | ❌ (no UI button) |
| Scheduler pause / resume | ✅ (in code) | ❌ (no UI button) |
| Job completion toast/notification | ❌ | ❌ |

---

## 5. UI vs Background — Gap Analysis

### What Happens Completely Invisible to the User

These are real, functional processes running in the background with **zero UI feedback**:

| Background Process | File | What User Sees | What User Should See |
|---|---|---|---|
| Form auto-save to Supabase | `authDatabase.ts` | Nothing | "Saved" indicator |
| Quality Gate Agent rewrites bad content | `geminiService.ts` | Nothing | "Improving content quality..." message |
| Image Art Director Agent generates briefs | `geminiService.ts` | Nothing | "Creating image briefs..." message |
| Context-aware content (uses day N-1 for day N) | `geminiService.ts` | Nothing | Could mention "Using previous days for context" |
| Style reference from starred posts injected into prompts | `geminiService.ts` | Nothing | Could mention "Applying your starred style references" |
| OAuth token auto-refresh | `socialAuth.ts` | Nothing | Nothing (OK — this is fine) |
| Scheduler fires a scheduled post | `scheduler.ts` | Nothing | Toast: "Post published to Instagram!" |
| Job retry after failure | `jobQueue.ts` | Nothing | Toast: "Retrying failed post (attempt 2/3)..." |
| Job queue processes 3 concurrent jobs | `jobQueue.ts` | Counts only | Visual slot indicators |
| Job fails permanently (all retries exhausted) | `jobQueue.ts` | Nothing | Error notification with reason |
| Completed jobs auto-removed after 1 min | `jobQueue.ts` | Disappears silently | Could briefly show "Completed" state |

---

## 6. Component Map

| Component | File | Purpose |
|---|---|---|
| App | `App.tsx` | Root orchestrator, all state, routing logic |
| LandingPage | `LandingPage.tsx` | Marketing page for unauthenticated users |
| AuthUI | `AuthUI.tsx` | Login, signup, password reset |
| BrandSelection | `BrandSelection.tsx` | Pick or create a brand |
| CreateBrandModal | `CreateBrandModal.tsx` | New brand creation form |
| BrandDashboard | `BrandDashboard.tsx` | Campaign list per brand |
| CampaignDashboard | `CampaignDashboard.tsx` | Campaign overview & status |
| InputForm | `InputForm.tsx` | 8-step intake form |
| ProgressTracker | `ProgressTracker.tsx` | Live agent pipeline progress |
| StrategyDisplay | `StrategyDisplay.tsx` | Renders phase outputs |
| PhaseCheckpoint | `PhaseCheckpoint.tsx` | Generic checkpoint gate |
| PhaseNavigator | `PhaseNavigator.tsx` | Phase-to-phase navigation |
| PhaseReports | `PhaseReports.tsx` | Detailed phase analysis view |
| HumanCheckpoints | `HumanCheckpoints.tsx` | All 5 checkpoint UIs |
| BrandToneSelector | `BrandToneSelector.tsx` | Tone option picker |
| DailyContentProgress | `DailyContentProgress.tsx` | 30-day generation progress bar |
| Content360Dashboard | `Content360Dashboard.tsx` | Multi-channel roadmap |
| MasterContentCalendar | `MasterContentCalendar.tsx` | Full content calendar (~3000 lines) |
| ContentEditor | `ContentEditor.tsx` | Edit + AI rewrite posts |
| ContentViewer | `ContentViewer.tsx` | Read-only content view |
| SchedulingQueue | `SchedulingQueue.tsx` | Schedule & publish queue |
| WeeklyReview | `WeeklyReview.tsx` | Weekly performance analysis |
| AnalyticsDashboard | `AnalyticsDashboard.tsx` | Recharts engagement metrics |
| SEOTools | `SEOTools.tsx` | SEO optimization |
| BudgetManager | `BudgetManager.tsx` | Campaign spend tracking |
| LeadsCRM | `LeadsCRM.tsx` | Lead management |
| CompetitorMonitor | `CompetitorMonitor.tsx` | Competitive tracking |
| CommunityHub | `CommunityHub.tsx` | Engagement management |
| WebsiteScrapingResults | `WebsiteScrapingResults.tsx` | Scraping preview modal |
| WeeklyPhaseBanner | `WeeklyPhaseBanner.tsx` | Weekly progress banner |
| ErrorBoundary | `ErrorBoundary.tsx` | Error handling wrapper |

---

## 7. Database Schema

| Table | Purpose |
|---|---|
| `profiles` | User profile data (extends auth.users) |
| `brands` | Brand entities with owner, logo, website, settings |
| `brand_members` | Team roles: owner, admin, editor, viewer |
| `strategies` | Campaigns with all phase outputs stored as JSON |
| `campaign_phases` | Weekly phase plans per campaign |
| `generated_content` | All content pieces with status (draft/scheduled/published) |
| `phase_feedback` | Checkpoint feedback from human gates |
| `campaign_adjustments` | Strategy modifications over time |
| `social_accounts` | OAuth credentials per platform per brand |
| `publishing_history` | Post publish records (success/fail, timestamp, platform) |

**All tables have Row-Level Security (RLS)** — users can only access their own brand's data.

---

## 8. Background Services

### 8.1 Scheduler (`src/services/scheduler.ts`)
- **Runs:** Every 60 seconds after app loads
- **Does:** Checks `generated_content` for posts with `scheduledAt <= now` and status `scheduled`
- **Then:** Creates a job in the Job Queue for each due post
- **Retry:** Up to 3 retries with exponential backoff (2s, 4s, 8s)
- **Cancel:** `scheduler.cancelJob(jobId)` exists but has no UI button
- **UI:** Scheduling Queue shows ACTIVE/PAUSED badge + pending count

### 8.2 Job Queue (`src/services/jobQueue.ts`)
- **Runs:** Processes 3 concurrent jobs maximum
- **Handlers registered:** `publish_post`, `schedule_post`, `delete_post`
- **Priority:** critical → high → medium → low
- **Retry:** Exponential backoff on failure
- **Auto-cleanup:** Completed jobs removed from memory after 1 minute
- **Cancel:** `jobQueue.cancelJob(jobId)` exists but has no UI button
- **UI:** Scheduling Queue shows slot count (X/3 ACTIVE) + queued/running/completed counts

### 8.3 Social Publisher (`src/services/socialPublisher.ts`)
- **Does:** Sends posts to platform APIs (Instagram, LinkedIn, Twitter, YouTube, Facebook)
- **Supports:** Text posts + media upload
- **Saves:** Publishing result to `publishing_history` table

### 8.4 Analytics Sync (`src/services/socialAnalytics.ts`)
- **Does:** Pulls engagement metrics from social platform APIs
- **Aggregates:** Daily/weekly stats
- **Caches:** In localStorage

---

## 9. API Endpoints

| Endpoint | File | Purpose |
|---|---|---|
| `POST /api/generate-agent` | `api/generate-agent.ts` | Serverless AI agent calls (keeps Gemini key server-side) |
| `POST /api/scrape-website` | `api/scrape-website.ts` | Website content extraction |
| `POST /api/oauth/token` | `api/oauth/token.ts` | OAuth token exchange |
| `POST /api/oauth/refresh` | `api/oauth/refresh.ts` | OAuth token refresh |

All endpoints validate auth tokens, limit request sizes, and implement rate limiting.

---

## 10. Environment Variables

```env
# AI
VITE_GEMINI_API_KEY=         # Client-side Gemini key (for dev)
API_KEY=                     # Server-side Gemini key (Vercel functions)

# Supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# Social OAuth (all optional)
VITE_FACEBOOK_APP_ID=
VITE_FACEBOOK_APP_SECRET=
VITE_LINKEDIN_CLIENT_ID=
VITE_LINKEDIN_CLIENT_SECRET=
VITE_TWITTER_CLIENT_ID=
VITE_TWITTER_CLIENT_SECRET=
VITE_GOOGLE_CLIENT_ID=
VITE_GOOGLE_CLIENT_SECRET=
```

---

## 11. Known UI Gaps (Action Required)

These are features that work in code but are **completely invisible to the user**. The user has to read logs to know if the app is doing anything.

### 🔴 Critical — User Has No Idea What's Happening

| Gap | Impact | Fix Needed |
|---|---|---|
| Job fails silently (retries exhausted) | User doesn't know post was never published | Toast notification + error card in Scheduling Queue |
| Retry attempts are invisible | User thinks app is broken or stuck | Show "Retrying... (attempt 2/3)" in job card |
| Quality Gate Agent runs silently | User doesn't know content was auto-improved | "Improving content quality..." status during generation |
| Image Art Director Agent runs silently | User doesn't know image briefs are being created | "Creating image briefs..." status during generation |
| Scheduler fires a post with zero feedback | User has no idea if publish succeeded | Toast: "✓ Published to Instagram" or "✗ Failed to publish" |
| No pause/cancel buttons anywhere | User can't stop a runaway queue | Add Pause Queue + Cancel Job buttons to Scheduling Queue |

### 🟡 High — Degrades User Confidence

| Gap | Impact | Fix Needed |
|---|---|---|
| Form auto-save is silent | User worries data is lost | "Auto-saved" indicator (subtle, bottom of form) |
| Daily content generation has no ETA | User doesn't know how long to wait | "~12 min remaining" estimate on DailyContentProgress |
| No toast notification system exists at all | No feedback for any background completion | Implement a global toast/notification component |
| Scheduler has no pause/resume UI | No way to temporarily halt publishing | Add toggle button in Scheduling Queue header |
| Job Queue slot visualization missing | User can't see if queue is stressed (3/3 full) | Add 3 slot indicators: ● ● ○ = 2/3 used |
| Failed days in content generation not shown | User doesn't know day 14 failed to generate | Add red error state to day boxes in DailyContentProgress |

### 🟢 Medium — Nice to Have

| Gap | Impact | Fix Needed |
|---|---|---|
| No elapsed time on ProgressTracker | Long waits feel broken | Add "Running for 2m 34s" to each agent |
| No per-agent error detail | Generic error message on failure | Expandable error section on failed agent cards |
| Job priority not color-coded in queue | Can't tell critical vs low priority jobs | Add priority badge (🔴 Critical, 🟡 High, etc.) |
| Weekly Review has no loading state | Stale data looks like fresh data | Add "Last updated X min ago" + refresh button |
| No connection status for long AI runs | App looks frozen during 10–20 min generation | Add "Connected — AI is working..." heartbeat indicator |

---

## How to Update This File

After **every** feature addition or change:

1. Update the relevant capability row in Section 4 (change ❌ to ✅ or ⚠️)
2. If you fixed a UI gap, remove it from Section 11
3. If you added a new background process, add it to Sections 4.10 and 8
4. If you added a new component, add it to Section 6
5. Update the "Last Updated" date at the top

---

*This document was generated by analyzing the full codebase on 2026-02-22.*
