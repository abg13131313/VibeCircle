# Strategic Marketing Intelligence System — App Documentation

> **Last Updated:** 2026-02-23 (rev 2)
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
| Form auto-save to Supabase | ✅ | ⚠️ "Auto-saved" indicator shown (Supabase write is background) |

### 4.2 AI Agent Pipeline
| Capability | Available | Visible in UI |
|---|---|---|
| 7 parallel market research agents | ✅ | ✅ (ProgressTracker) |
| 4 sequential strategy agents | ✅ | ✅ (ProgressTracker) |
| 3 execution planning agents | ✅ | ✅ (ProgressTracker) |
| Content Quality Gate (80+ banned phrases) | ✅ | ✅ ("Improving content quality…" badge in DailyContentProgress) |
| Image Art Director Agent (cinematic briefs) | ✅ | ✅ ("Creating image briefs…" badge in DailyContentProgress) |
| Per-agent status (running / done / failed / queued) | ✅ | ✅ (ProgressTracker) |
| Overall progress bar | ✅ | ✅ (ProgressTracker) |
| Error banner on agent failure | ✅ | ✅ (ProgressTracker — expandable error detail) |
| Elapsed time per running agent | ✅ | ✅ (live timer in ProgressTracker agent cards) |
| Heartbeat / connection indicator during long runs | ✅ | ✅ ("Connected — AI is working…" in ProgressTracker) |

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
| Context-aware generation (uses previous days) | ✅ | ✅ ("Using previous days for context" badge from day 2 onward in DailyContentProgress) |
| Style reference from starred posts | ✅ | ✅ ("Applying your starred style references" badge when starred posts exist in DailyContentProgress) |
| Estimated time / ETA per day | ✅ | ✅ ("~Xm Ys remaining" estimate in DailyContentProgress) |
| Failed day error state | ✅ | ✅ (red day boxes + error notice in DailyContentProgress) |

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
| Auto-scheduler (checks every 60s) | ✅ | ✅ (ACTIVE/PAUSED badge + Pause/Resume toggle button) |
| Job Queue (3 concurrent slots) | ✅ | ✅ (slot bar visualization + counts) |
| Retry logic with exponential backoff | ✅ | ✅ ("Retrying… N/M" badge on job cards + toast) |
| Job failure error details | ✅ | ✅ (persistent error card with reason + Dismiss button) |
| Cancel individual jobs | ✅ | ✅ (Cancel Job button per queued post row) |
| Scheduler pause / resume | ✅ | ✅ (Pause/Resume button in Scheduling Queue header) |
| Job completion toast/notification | ✅ | ✅ (ToastNotification — success/failure/retry/cancel) |
| Job priority color-coded in queue | ✅ | ✅ (🔴/🟡/🔵/🟢 priority badge on every post row) |
| Completed job flash before removal | ✅ | ✅ (green "Completed — published to X" badge for 5s) |

---

## 5. UI vs Background — Gap Analysis

### What Happens Completely Invisible to the User

Processes still running with **zero UI feedback** (remaining gaps):

| Background Process | File | What User Sees | What User Should See |
|---|---|---|---|
| OAuth token auto-refresh | `socialAuth.ts` | Nothing | Nothing (OK — this is fine) |
| Completed jobs auto-removed after 1 min | `jobQueue.ts` | Brief "Completed" flash for 5s, then disappears | ✅ Addressed |

### What Was Fixed (now visible to the user)

| Background Process | File | What User Now Sees |
|---|---|---|
| Form auto-save to Supabase | `authDatabase.ts` | "Saving…" → "Auto-saved ✓" indicator in InputForm |
| Quality Gate Agent rewrites bad content | `geminiService.ts` | "Improving content quality…" badge in DailyContentProgress |
| Image Art Director Agent generates briefs | `geminiService.ts` | "Creating image briefs…" badge in DailyContentProgress |
| Context-aware content (uses day N-1 for day N) | `geminiService.ts` | "Using previous days for context" badge from day 2 onward |
| Style reference from starred posts injected into prompts | `geminiService.ts` | "Applying your starred style references" badge when starred posts exist |
| Scheduler fires a scheduled post | `scheduler.ts` | Toast: "Post published to [Channel]" or "Failed to publish" |
| Job retry after failure | `jobQueue.ts` | "Retrying… N/M" badge on job card + warning toast |
| Job queue processes 3 concurrent jobs | `jobQueue.ts` | Visual slot bar (3 filled/empty segments) |
| Job fails permanently (all retries exhausted) | `jobQueue.ts` | Persistent error card in Scheduling Queue + error toast |
| Scheduler running / paused state | `scheduler.ts` | ACTIVE/PAUSED badge + Pause/Resume button |
| Agent elapsed time | `geminiService.ts` | Live timer per running agent in ProgressTracker |
| Agent error details | `geminiService.ts` | Expandable error block on failed agent cards |
| Job priority not visible | `jobQueue.ts` | 🔴/🟡/🔵/🟢 priority badge on every post row in Scheduling Queue |
| Completed jobs disappear silently | `jobQueue.ts` | Green "Completed — published to X" flash badge for 5s before removal |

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
| ToastNotification | `ToastNotification.tsx` | Global event-driven toast system (success/error/warning/info) |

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
- **Cancel:** `scheduler.cancelJob(jobId)` — also exposed via Cancel Job button in Scheduling Queue
- **UI:** Scheduling Queue shows ACTIVE/PAUSED badge + pending count + **Pause/Resume toggle button**
- **Toast:** Fires success/failure toast when a scheduled post is published

### 8.2 Job Queue (`src/services/jobQueue.ts`)
- **Runs:** Processes 3 concurrent jobs maximum
- **Handlers registered:** `publish_post`, `schedule_post`, `delete_post`
- **Priority:** critical → high → medium → low
- **Retry:** Exponential backoff on failure — "Retrying… N/M" badge shown in job card + warning toast
- **Auto-cleanup:** Completed jobs removed from memory after 1 minute
- **Cancel:** `jobQueue.cancelJob(jobId)` — exposed via **Cancel Job** button per queued post row
- **UI:** Scheduling Queue shows 3-slot bar visualization + queued/running/completed counts
- **Failure:** Permanently failed jobs shown in persistent error card with error message + Dismiss button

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

> **All Critical, High, and Medium gaps have been resolved.** See Section 5 for the full list of what was fixed.

### No open UI gaps remain.

The only intentionally invisible background process is OAuth token auto-refresh (`socialAuth.ts`) — this is silent by design (no user action needed, and showing it would be noisy).

---

## How to Update This File

After **every** feature addition or change:

1. Update the relevant capability row in Section 4 (change ❌ to ✅ or ⚠️)
2. If you fixed a UI gap, remove it from Section 11
3. If you added a new background process, add it to Sections 4.10 and 8
4. If you added a new component, add it to Section 6
5. Update the "Last Updated" date at the top

---

*This document was originally generated by analyzing the full codebase on 2026-02-22. Last updated 2026-02-23 (rev 2) — all UI gaps resolved.*
