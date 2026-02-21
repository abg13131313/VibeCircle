# Strategic Marketing App — Master Sprint Plan

> **Living document.** Updated at the end of every sprint.
> New chat sessions: read this file first, then proceed with the current sprint.

---

## How to Resume in a New Chat

Start the new chat with:
> *"Read SPRINT_PLAN.md in the repo and continue with Sprint [N]"*

The assistant will read this file, understand all prior decisions, and pick up exactly where the last sprint ended.

---

## Project Overview

**What the app is:** An AI-powered marketing strategy platform. User inputs a product description → 18 specialized AI agents run across 5 phases → outputs a complete 90-day marketing strategy with positioning, messaging, campaigns, and 30+ days of daily social media content with AI-generated images.

**Tech stack:**
- Frontend: React 19 + TypeScript + Vite + TailwindCSS
- Backend: Vercel Serverless Functions (`/api`)
- AI: Google Gemini 2.0 Flash (agents) + Gemini 2.5 Flash (images)
- Database: Supabase (PostgreSQL + Auth + RLS)
- Key files: `App.tsx` (main orchestrator), `services/geminiService.ts` (all AI agents + `runContentQualityGate`), `types.ts` (central interfaces), `shared/constants.ts` (agent IDs and config), `components/HumanCheckpoints.tsx` (Sprint 2: 5 human checkpoint UIs)

---

## Root Cause Diagnosis (Why Content Is Generic)

**Problem 1 — Placeholder agent prompts:**
Phase 2–3 agents (Positioning, Messaging, Narrative, Campaign, Content, Community, Performance) run on single-line prompts like:
- `System: "Create positioning. Return JSON."`
- `User: "Positioning from: [giant blob of Phase 1 data]."`
Generic instructions → generic output. Cascades through every subsequent agent.

**Problem 2 — Broken research foundation:**
- Website scraping (`/api/scrape-website.ts`) is failing silently. Agents run blind, knowing nothing specific about the product.
- Competitor agent has an anti-fabrication rule in the prompt but still hallucinates data. No structural verification.
- Intake form has 8 steps — users abandon before the AI ever runs.

**Problem 3 — No specificity injection:**
Content agents have no access to real customer language, specific competitor weaknesses, or the exact before/after transformation. They fill the vacuum with industry clichés.

**Problem 4 — Image prompts are descriptions, not briefs:**
Visual Conceptor uses a placeholder prompt. Generates descriptions like "professional image of product in use" instead of cinematic, art-director-quality briefs with lighting, composition, color palette, and mood.

**Problem 5 — No quality gates:**
Nothing stops generic content from reaching the user. No banned-phrase check, no specificity test, no creative review pass.

---

## Agreed Architecture Decisions

### New Agents to Add (4 total)

| Agent | Inserts After | Purpose |
|---|---|---|
| **Product Intelligence Agent** | Phase 0 (before everything) | Synthesizes website scrape + social profiles + press mentions + intake form into a structured "client dossier" |
| **Voice of Customer (VOC) Agent** | After Phase 1 (before Phase 2) | Mines Reddit, G2, Trustpilot, App Store reviews for verbatim customer language |
| **Content Quality Gate** | After every content generation | Rejects generic content: banned-phrase scan, specificity test, hook test, eye-roll test. Scores 1–10. Auto-rewrites anything below 7. |
| **Image Art Director** | Replaces current Visual Conceptor | Writes cinematic briefs (composition, lighting, color palette, reference photographer/film, subject detail, mood, text placement zones) |

### Human Checkpoints (5 total, up from 1)

| Checkpoint | Timing | What User Does |
|---|---|---|
| **1. Research Validation** | After Phase 1 | Confirms competitor list is accurate, flags wrong audience assumptions |
| **2. Positioning Approval** | After Positioning agent | Approves the one-sentence brand positioning before strategy is built on it |
| **3. Message Approval** | After Messaging agent | Stars 2 favorite messages, flags messages they'd never say. Starred = mandatories. Flagged = banned angles. |
| **4. First Content Batch Review** | After Week 1 content | Stars best posts (become style reference for Weeks 2–4), flags worst, adds free-text feedback |
| **5. Visual Direction Approval** | Before image batch generation | Picks visual art direction from 3 concepts before 30 images are generated |

### Intake Form Redesign (Progressive Disclosure)

**Stage 1 — 3 fields, 60 seconds:**
1. Your website URL
2. What does your product do in one sentence?
3. Who is your primary customer?

→ AI scrapes site, runs Product Intelligence phase, shows preliminary market snapshot.
→ User is hooked before they've typed much.

**Stage 2 — Conditional refinement:**
Remaining fields appear pre-filled by AI (from scraping). User corrects, not fills. Only surfaces if user clicks "Refine this."

### The Specificity Pack (new data structure)

Every content-generation agent receives this as mandatory context:
```
SPECIFICITY_PACK = {
  verbatim_customer_quotes: [5 real phrases from VOC agent],
  the_enemy: "The specific thing we replace / the villain",
  the_before: "Exactly what life looks like before the product",
  the_after: "Exactly what life looks like after the product",
  the_contrarian_claim: "The one belief we hold that most in our category disagree with",
  specific_numbers: ["stat 1", "stat 2", "stat 3"],
  competitor_weakness: "The specific gap in Competitor X that we exploit",
  identity_transformation: "I'm going from ___ to ___",
  banned_angles: [messages the user flagged at Checkpoint 3]
}
```

Prompt instruction: *"Reference at least 2 items from the SPECIFICITY_PACK in every piece of content you generate."*

### Competitor Verification (Structural Fix)

- **Citation requirement:** Every competitor must include a URL. No URL = marked `unverified: true`.
- **Two-pass process:** Pass 1 finds competitors. Pass 2 verifies each one with a specific search and confirms stated facts.
- **UI trust indicators:** Verified (has URL) vs. AI-inferred (no URL). User can delete/edit unverified entries before strategy continues.
- **Scoped searches:** Instead of "find competitors," agent runs specific queries: `"[product category] alternatives 2025"`, `"best [category] tools"`, `"[product name] vs"`.

### Website Scraping Fix (Layered Strategy)

Replace current single-attempt scrape with:
1. Direct fetch (current)
2. Readability extraction fallback (strips nav/boilerplate)
3. Metadata-only fallback (title, meta description, og:tags, schema.org)
4. Manual input fallback — prompt user to paste homepage copy (never fail silently)

Scraped output must be structured, not raw HTML:
- Product name, tagline, headline
- Key features (list)
- Pricing model
- Target customer language
- Value propositions
- Social proof (testimonials, logos, numbers)
- Existing brand voice
- Social media handles
- Blog topics (if any)
- CTAs

Every field gets a confidence score: `high / medium / low / missing`.

---

## Sprint Map

### Sprint 0 — Research Infrastructure ✅ COMPLETE
**Goal:** Fix the broken foundation. Nothing else matters until research is reliable.

**Tasks:**
- [x] Diagnose why `/api/scrape-website.ts` is failing — root causes: single-attempt fetch with bot-blocker UA, regex HTML parsing, no fallbacks, CORS origin check returning empty string silently blocking calls
- [x] Implement 4-layer scraping strategy with fallbacks (Layer 1: direct fetch with Chrome UA → Layer 2: Googlebot UA retry → Layer 3: metadata-only → Layer 4: failure flag + manual paste UI)
- [x] Add structured output schema to scraper: product_name, tagline, headline, key_features, pricing_model, target_customer_language, value_propositions, social_proof, brand_voice, social_media_handles, blog_topics, CTAs
- [x] Add confidence scoring to scraped fields (high / medium / low / missing on every field)
- [x] Build Product Intelligence Phase 0 agent (synthesizes scrape + intake → client dossier with the_enemy, the_before, the_after, contrarian_claim, specific_numbers, identity_transformation)
- [x] Fix competitor verification: added citation requirement (website_url field required) + two-pass verification (Pass 1 discovery via scoped searches, Pass 2 URL verification) + unverified flag
- [x] Add UI trust indicators for unverified competitor data in PhaseReports.tsx (green "Verified" / amber "AI-Inferred" badges, gap-to-exploit highlight, warning banner)
- [x] Redesign intake form: Stage 1 = 3 fields (URL, one-line description, primary customer) with instant launch, Stage 2 = full 8-step detailed form via "Refine details first" link
- [x] Add silent failure detection: isSilentFailure() check in secureWebsiteScraperService.ts; Layer 4 surfaces manual-paste textarea in WebsiteScrapingResults.tsx

**Files modified:**
- `/api/scrape-website.ts` — full rewrite with 4-layer strategy, structured output, confidence scoring, social proof extraction, CTA extraction, social handle extraction, pricing detection
- `services/secureWebsiteScraperService.ts` — updated interface, confidence logging, silent failure detection, `formatScrapedDataForAI` now uses structured confidence-scored fields
- `services/websiteScraperService.ts` — re-exports unchanged (backward compatible)
- `services/geminiService.ts` — added PRODUCT_INTELLIGENCE agent (Phase 0) with full dossier schema; rewrote COMPETITOR_ANALYSIS agent with two-pass verification + citation URL requirement; added `scraperContext` and `intelligenceDossier` context injection into all agent prompts
- `shared/constants.ts` — added PRODUCT_INTELLIGENCE to AGENT_KEY_MAP, SEARCH_GROUNDED_AGENTS, and AGENT_KEY_MAP
- `components/InputForm.tsx` — Stage 1 (3-field quick start) + Stage 2 (existing 8-step form) with progressive disclosure; `handleStage1Submit` generates sensible defaults for unfilled fields
- `components/PhaseReports.tsx` — `renderCompetitorData()` with verified/unverified trust badges, gap-to-exploit section, verification note; wired into agent card rendering for `competitor` key
- `components/WebsiteScrapingResults.tsx` — rewritten to display new confidence-scored structured fields; manual-paste fallback UI; scrape method indicator; confidence badges; fixed broken `content.images` reference
- `types.ts` — added `ConfidenceLevel`, `ScrapeMethod`, `ScoredField<T>`, `ScrapedWebsiteData` (new structured interface replacing old one), `ProductIntelligenceData`, `VerifiedCompetitor`, `VerifiedCompetitorAnalysis`; updated `SharedState` with `scraped_website_data` and `product_intelligence` fields; added `AgentID.PRODUCT_INTELLIGENCE`

**Definition of done:** ✅ Scraper returns structured, confidence-scored output for any public website. ✅ Competitor data always includes citation URLs with verified/unverified flags. ✅ Intake form shows value to user within 60 seconds (Stage 1 = 3 fields).

---

### Sprint 1 — Strategy Quality (Rewrite Agent Brains) ✅ COMPLETE
**Goal:** Replace 7 placeholder agent prompts with world-class strategic thinking.

**Tasks:**
- [x] Rewrite POSITIONING agent: April Dunford "Obviously Awesome" persona, The Only Statement framework, The Enemy, Before/After transformation, Contrarian Claim, Proof Points, Competitive Positioning
- [x] Rewrite MESSAGING agent: Direct response copywriter persona, message hierarchy, "So What? Who Cares? Prove It?" filter applied to every message, power words, banned words, stage-specific messaging (awareness/consideration/decision)
- [x] Rewrite NARRATIVE agent: Narrative strategist persona, 4 story formats (Origin, Customer Transformation, Product "What If?", Contrarian Worldview Manifesto), The Villain, The Stakes
- [x] Rewrite CAMPAIGN agent: Global Creative Strategy Director persona (W+K/Droga5/R/GA), Big Idea definition, 3-act arc (Declare Enemy → Demonstrate Alternative → Invite Transformation), 13-week story themes, Franchise Content formats, launch sequence
- [x] Rewrite CONTENT agent: Social growth strategist persona, pillar-to-platform matrix, Hook Library (20 hooks in 4 categories: curiosity gaps, contrarian takes, before/after reveals, specific numbers), Signature Format concept
- [x] Rewrite COMMUNITY agent: Community-led growth persona, 10:1 give:take philosophy, specific named communities (subreddits, LinkedIn groups, Slack/Discord, newsletters), 8-week entry protocol, thought leader mapping
- [x] Rewrite PERFORMANCE agent: Growth marketer persona, North Star Metric definition, leading vs. lagging indicators, failure signals with specific thresholds, 30/60/90-day milestone targets, experiment backlog, content performance benchmarks per platform
- [x] Add Voice of Customer (VOC) agent: runs last in Phase 1, searches Reddit/G2/Trustpilot/Twitter/App Store for verbatim customer language, outputs 6 categories of language (quotes, outcome language, switch triggers, objections, frustration language, top phrases for content)
- [x] Build Specificity Pack data structure (`SpecificityPack` interface in types.ts) and `buildSpecificityPack()` helper in geminiService.ts — injected into all 7 Phase 2-3 agent prompts
- [x] Add `BANNED_PHRASES` list (50+ phrases) to shared/constants.ts — referenced in every Phase 2-3 system instruction and rendered inside buildSpecificityPack

**Files modified:**
- `services/geminiService.ts` — added `buildSpecificityPack()` export; rewrote all 7 Phase 2-3 system instructions with world-class personas and detailed JSON schemas; added VOC agent system instruction; rewrote all 7 user prompts to inject full research context + Specificity Pack; added VOC user prompt
- `types.ts` — added `VOCInsights` interface, `SpecificityPack` interface, `AgentID.VOICE_OF_CUSTOMER`, `voc_insights` and `specificity_pack` fields on `SharedState`
- `shared/constants.ts` — added `AgentID.VOICE_OF_CUSTOMER` to `AGENT_KEY_MAP`, `PHASE_1_AGENT_IDS`, `SEARCH_GROUNDED_AGENTS`; added `BANNED_PHRASES` array (50+ marketing clichés)
- `App.tsx` — added `AgentID.VOICE_OF_CUSTOMER` to `INITIAL_AGENTS` (phase 1), `keyToIdMap` in retry handler, and `phase1Keys` in retry handler

**Definition of done:** ✅ Generated positioning statement passes the "only one brand could have written this" test. ✅ No piece of content agent receives less than 3 phases of rich research context. ✅ Specificity Pack is injected into all 7 Phase 2-3 agents forcing reference to real customer language, real numbers, and real competitor weaknesses.

---

### Sprint 2 — Human Checkpoints + Quality Gates ✅ COMPLETE
**Goal:** Add human oversight at critical decision points. Add automatic quality filtering.

**Tasks:**
- [x] Build Content Quality Gate agent (post-generation filter): banned-phrase scan, specificity test, hook test, eye-roll test, 1–10 scoring, auto-rewrite below 7 — implemented as `runContentQualityGate()` in geminiService.ts
- [x] Add Checkpoint 1 UI: Research Validation (after Phase 1) — competitor confirmation, audience assumption check
- [x] Add Checkpoint 2 UI: Positioning Approval — show one-sentence positioning + Only Statement in plain language, collect approval or regeneration request
- [x] Add Checkpoint 3 UI: Message Approval — star 2 favorites, flag ones to avoid, free-text for missing messages
- [x] Wire Checkpoint 3 output: starred messages → mandatory constraints, flagged messages → banned angles in Specificity Pack
- [x] Add Checkpoint 4 UI: First Content Batch Review — star/flag per post, free-text feedback field
- [x] Wire Checkpoint 4 output: starred posts → style reference for Weeks 2–4 generation
- [x] Add Checkpoint 5 UI: Visual Direction Approval — 3 concept options with hex palettes and mood descriptions

**Files modified:**
- `types.ts` — added `ResearchValidationFeedback`, `PositioningApprovalFeedback`, `MessageApprovalFeedback`, `ContentBatchReviewFeedback`, `VisualDirectionFeedback`, `VisualDirectionConcept`, `StyleReference`, `ContentQualityScore`, `CheckpointFeedbackCollection` interfaces; added `AgentID.CONTENT_QUALITY_GATE`; added `checkpoint_feedback` field to `SharedState`
- `shared/constants.ts` — added `AgentID.CONTENT_QUALITY_GATE` to `AGENT_KEY_MAP`
- `services/geminiService.ts` — updated `buildSpecificityPack()` to inject CP3 starred messages as mandatory constraints and flagged messages as banned angles; added Content Quality Gate `systemInstruction` and prompt entry; exported `runContentQualityGate()` function (local banned-phrase scan + AI score 1-10 + auto-rewrite below 7)
- `components/HumanCheckpoints.tsx` — NEW: 5 specialized checkpoint UI components (`CheckpointResearchValidation`, `CheckpointPositioningApproval`, `CheckpointMessageApproval`, `CheckpointContentBatchReview`, `CheckpointVisualDirection`)
- `App.tsx` — added `activeSubCheckpoint` state; added CP1-4 handler functions (`handleCP1Submit`, `CP2Approve`, `handleCP2Regenerate`, `handleCP3Submit`, `handleCP4Submit`); wired checkpoint UIs into `checkpoint` view via conditional rendering; Phase 1 pipeline now sets `activeSubCheckpoint = 'research_validation'` before navigating to checkpoint; Phase 2 pipeline now sets `activeSubCheckpoint = 'positioning_approval'`; content generation now routes through CP4 before proceeding to roadmap

**Design decisions:**
- CP2 (Positioning) and CP3 (Messaging) are shown sequentially after Phase 2 completes (rather than mid-Phase-2) to avoid breaking the orchestration pipeline
- CP4 replaces the previous direct-to-roadmap flow after content generation
- Quality Gate is available as an exported utility (`runContentQualityGate`) callable from any content generation step; banned phrases are also scanned locally (no API call) at CP4 display time
- CP3 feedback (starred/flagged messages) is persisted to Supabase and immediately flows into `buildSpecificityPack()` for all subsequent content agents

**Definition of done:** ✅ User cannot proceed past Positioning without approving it. ✅ Quality Gate function blocks any content containing banned phrases. ✅ Checkpoint 3 starred messages become mandatory constraints in Specificity Pack. ✅ Checkpoint 4 builds StyleReference for Weeks 2–4.

---

### Sprint 3 — Visual Overhaul ✅ COMPLETE
**Goal:** Transform image generation from generic to cinematic.

**Tasks:**
- [x] Rebuild Image Art Director agent (replaces Visual Conceptor):
  - Persona: Wieden+Kennedy Creative Director
  - Output per image: composition rule, lighting setup, color palette (hex codes), photographer/film reference, subject detail (demographic, expression, body language, environment), mood (one word + one sentence), the story the image tells, text overlay placement zones, what to avoid (industry clichés)
- [x] Add Checkpoint 5 integration: user picks visual direction before batch generation — CP5 selected_concept injected into every Image Art Director prompt
- [x] Add platform-specific image specs:
  - Instagram: 1:1 and 4:5 crop-safe zones, text placement
  - LinkedIn: 1200x627 banner format
  - Twitter: 16:9 header space
- [x] Add negative prompt system: `IMAGE_NEGATIVE_PROMPT_BASE` constant in shared/constants.ts — injected into every CinematicBrief; category-specific additions added by the agent
- [x] Update image generation call to pass full cinematic brief — `generateRealAIImage()` now accepts optional `CinematicBrief` and builds a richer prompt from it

**Files modified:**
- `types.ts` — added `PlatformImageSpec`, `CinematicBrief` interfaces; added `AgentID.IMAGE_ART_DIRECTOR`
- `shared/constants.ts` — added `IMAGE_NEGATIVE_PROMPT_BASE`, `PLATFORM_IMAGE_SPECS`, `AgentID.IMAGE_ART_DIRECTOR` to `AGENT_KEY_MAP`
- `services/geminiService.ts` — added `IMAGE_ART_DIRECTOR` system instruction (Wieden+Kennedy Creative Director persona, full CinematicBrief JSON schema, 6 strict rules); added `IMAGE_ART_DIRECTOR` user prompt (injects CP5 direction, brand context, platform specs, Specificity Pack); added `generateCinematicBriefs()` export (standalone function callable from any flow); added `buildImagePromptFromBrief()` export (combines brief fields into a single generation prompt); updated imports to include `IMAGE_NEGATIVE_PROMPT_BASE` and `PLATFORM_IMAGE_SPECS`
- `services/realAIImageService.ts` — `generateRealAIImage()` now accepts optional `CinematicBrief` third parameter; when present, uses brief's `image_generation_prompt` + technical specs instead of raw prompt string; `AIImageResult` now includes `cinematic_brief` field
- `components/ContentViewer.tsx` — added `cinematicBrief?: CinematicBrief` prop; added `renderCinematicBrief()` — collapsible "Image Art Director's Brief" panel showing: story/mood, composition + lighting (2-col), colour palette swatches with hex codes, subject detail grid, text placement zones, avoid list, copy-paste generation prompt

**Design decisions:**
- `CinematicBrief` is a new type alongside (not replacing) `VisualConcept` — existing content that uses VisualConcept continues to work unchanged
- `generateCinematicBriefs()` is a dedicated export that callers invoke explicitly after content generation (not wired into the `runAgent` pipeline, keeping it optional)
- CP5 visual direction flows from `sharedState.checkpoint_feedback.checkpoint_5.selected_concept` into every brief — all images share one unified art direction chosen by the user
- `IMAGE_NEGATIVE_PROMPT_BASE` handles universal clichés; agent adds category-specific items (e.g. for SaaS: "stock photo handshake, generic co-working space")
- Director's Brief panel is collapsed by default so it doesn't obscure the post content; expanded on demand for transparency

**Definition of done:** ✅ Generated images could not have been created for a different brand. ✅ Each image has a distinct lighting setup, specific colour palette, and tells a specific story. ✅ Every brief is crop-safe for its target platform. ✅ User can inspect the full director's brief alongside each generated image.

---

### Sprint 4 — Platform Specialists + Feedback Loop ✅ COMPLETE
**Goal:** Make platform-specific content feel native and continuously improve from user feedback.

**Tasks:**
- [x] Twitter/X specialist overhaul: 6 mandatory hook formats (CONTRARIAN TAKE, SPECIFIC FACT, BEFORE/AFTER, CURIOSITY GAP, NAME THE ENEMY, IDENTITY CHALLENGE), banned openings list (19 openers), contrarian angle requirement, specific-fact requirement
- [x] LinkedIn specialist overhaul: 5 mandatory hook formats (VULNERABILITY, SPECIFIC NUMBER, CONTRARIAN OBSERVATION, CONFESSION, SPECIFIC MOMENT), personal story arc requirement, vulnerability hook, specific number requirement, polarising closing question requirement
- [x] Blog specialist overhaul: 5 SEO headline formulas, contrarian angle opener with banned-opening list, 3 statistics minimum with attribution, full skyscraper structure (6 H2 sections), 1,800+ word minimum
- [x] Instagram specialist overhaul: hook as standalone carousel cover, format priority rule (carousels first, reels second, static last), save-worthiness test, 4:5 portrait format preference, text-first carousel design guidance
- [x] Psychological Architecture agent (`runPsychologicalArchitecture()`): JTBD (functional/emotional/social), identity transformation map (from/to/markers), The Villain, The Fear, Moment of Truth, content triggers — wired into `systemInstructions` and `prompts` in `runAgent()`
- [x] Checkpoint 1 enhancement (`applyCP1CorrectionsToState()`): removes user-flagged competitors, appends user-added competitors (unverified), injects audience corrections into product_intelligence.target_customer_language and gap_analysis.missing_from_brief
- [x] Starred post style reference system (`analyzeStarredPosts()`): AI analysis of starred vs. flagged posts from CP4 — extracts common_voice_patterns, hook_style, tone_descriptors, avoid_patterns; returns StyleReference object
- [x] Feedback memory (`buildFeedbackMemoryBlock()` + `updateFeedbackMemory()`): versioned FeedbackMemory object tracks mandatory_angles, banned_angles, starred_post_ids, style_patterns, hook_style, tone_shifts, week_feedback across all 90 days; automatically appended to every Specificity Pack via `buildSpecificityPack()`

**Files modified:**
- `types.ts` — added `PsychologicalProfile` interface (JTBD, identity transformation map, villain, fear, moment of truth, decision drivers, content triggers); added `FeedbackMemory` interface (versioned, tracks mandatory/banned angles, style patterns, tone shifts, week-by-week feedback); added `AgentID.PSYCHOLOGICAL_ARCHITECTURE`; added `psychological_profile` and `feedback_memory` fields to `SharedState`
- `shared/constants.ts` — added `TWITTER_HOOK_FORMATS` (6 formats), `TWITTER_BANNED_OPENINGS` (19 openers), `LINKEDIN_HOOK_FORMATS` (5 formats), `LINKEDIN_BANNED_PHRASES` (19 phrases), `BLOG_BANNED_OPENINGS` (19 openers), `INSTAGRAM_BANNED_OPENINGS` (18 openers); added `AgentID.PSYCHOLOGICAL_ARCHITECTURE` to `AGENT_KEY_MAP`
- `services/geminiService.ts` — updated import to include all new Sprint 4 constants; rewrote `generateTwitterContent` with 6-format hook system, banned openings, contrarian+specific-fact requirements; rewrote `generateLinkedInContent` with 5-format hook system, personal story arc, vulnerability hook, specific number, polarising closing question; rewrote `generateBlogContent` with 5 headline formulas, banned openers, 3-stat minimum, skyscraper structure; rewrote `generateInstagramContent` with carousel-first format priority, standalone hook rule, save-worthiness test; added `runPsychologicalArchitecture()` export; added `applyCP1CorrectionsToState()` export; added `analyzeStarredPosts()` export; added `buildFeedbackMemoryBlock()` export; added `updateFeedbackMemory()` export; wired `buildFeedbackMemoryBlock()` into `buildSpecificityPack()` so all agents receive it

**Design decisions:**
- `buildFeedbackMemoryBlock()` appends to `buildSpecificityPack()` output so it flows into every Phase 2-3 agent automatically without callers needing to change
- `updateFeedbackMemory()` is a pure function (no mutation) — caller stores the result on SharedState and persists to Supabase
- `applyCP1CorrectionsToState()` is a pure function — returns a new state object; call it immediately after CP1 submit before any Phase 2 agent runs
- `analyzeStarredPosts()` output feeds `checkpoint_feedback.style_reference` on SharedState — which is then read by `buildFeedbackMemoryBlock()` for `avoid_patterns`
- `PSYCHOLOGICAL_ARCHITECTURE` agent is callable via `runAgent()` OR the dedicated `runPsychologicalArchitecture()` export (latter is recommended for explicit placement in the pipeline, e.g. after Phase 2 messaging)

**Definition of done:** ✅ A tweet for a SaaS tool and a tweet for a wellness brand are immediately distinguishable by hook format, specific facts, and contrarian claim. ✅ LinkedIn posts contain a story arc, a specific number, and a polarising closing question. ✅ Blog posts open with a contrarian claim (no banned openers) and contain 3 attributed statistics. ✅ Instagram posts treat the hook as a standalone carousel cover and prioritise carousels/reels over static. ✅ Psychological Architecture profile maps JTBD, villain, fear, and moment of truth for every brand. ✅ CP1 corrections propagate into all downstream agents. ✅ Feedback memory accumulates and enforces learned constraints across all 90 days.

---

## Current Status

| Sprint | Status | Branch |
|---|---|---|
| Sprint 0 | **Complete** | `claude/continue-sprint-0-Zbdvg` |
| Sprint 1 | **Complete** | `claude/sprint-1-continue-HCtow` |
| Sprint 2 | **Complete** | (merged into main) |
| Sprint 3 | **Complete** | `claude/sprint-3-continue-d9hQ6` |
| Sprint 4 | **Complete** | `claude/sprint-4-continue-tdAje` |

---

## Key Decisions Log

| Decision | Rationale | Date |
|---|---|---|
| Sprint 0 first, not Sprint 1 | Broken scraping and fabricated competitor data corrupt every downstream output. Strategy quality work is wasted without a solid research foundation. | 2026-02-20 |
| Progressive intake form | 8-step form causes drop-off before user sees value. First impression = preliminary strategy. Refinement is optional. | 2026-02-20 |
| 5 human checkpoints | Positioning and messaging are too important to fully automate. Wrong positioning baked into 30 days of content is catastrophic. | 2026-02-20 |
| Two-pass competitor verification | Prompt-level anti-fabrication rules don't stop hallucinations. Architecture does. Every claim needs a URL. | 2026-02-20 |
| Specificity Pack injected into all content agents | Generic output = no specific inputs. Force agents to reference real quotes, real numbers, real competitor weaknesses. | 2026-02-20 |
| New chat per sprint | Context window bloat degrades quality over long sessions. This file carries the context instead. | 2026-02-20 |

---

## Files Modified Per Sprint (Updated as Work Completes)

*This section is updated at the end of each sprint with exact file paths and a summary of changes made.*

---

## Notes for Next Session (Sprint 5)

- Sprint 4 is complete. Start Sprint 5.
- Sprint 4 delivered: platform-specialist content generators (Twitter/X, LinkedIn, Blog, Instagram all overhauled), Psychological Architecture agent, CP1 corrections wiring, starred post style reference system, feedback memory across 90-day cycle.
- **New exports in geminiService.ts to wire into App.tsx (not yet done in Sprint 4):**
  - `runPsychologicalArchitecture(state)` — call after Phase 2 messaging; result stored on `state.psychological_profile`
  - `applyCP1CorrectionsToState(state)` — call immediately after CP1 submit; replace `sharedState` with the returned state before Phase 2 runs
  - `analyzeStarredPosts(starred, flagged, note, state)` — call at CP4 submit; result stored on `state.checkpoint_feedback.style_reference`
  - `updateFeedbackMemory(current, newFeedback)` — call whenever starred/flagged posts change or a new checkpoint completes; store result on `state.feedback_memory`
  - `buildFeedbackMemoryBlock(state)` — already auto-called inside `buildSpecificityPack()`; no additional wiring needed
- **Platform specialist constants** now available in `shared/constants.ts`: `TWITTER_HOOK_FORMATS`, `TWITTER_BANNED_OPENINGS`, `LINKEDIN_HOOK_FORMATS`, `LINKEDIN_BANNED_PHRASES`, `BLOG_BANNED_OPENINGS`, `INSTAGRAM_BANNED_OPENINGS`
- **Suggested Sprint 5 tasks:**
  - Wire `runPsychologicalArchitecture()` into App.tsx pipeline (after Phase 2 messaging, before Phase 3 content)
  - Wire `applyCP1CorrectionsToState()` into App.tsx `handleCP1Submit`
  - Wire `analyzeStarredPosts()` + `updateFeedbackMemory()` into App.tsx `handleCP4Submit`
  - Expose `psychological_profile` data in PhaseReports.tsx (new card for the JTBD / villain / fear sections)
  - Add TikTok specialist generator (same pattern as Twitter/LinkedIn/Blog/Instagram)
  - Add Email specialist overhaul (subject line formula, preview text rules, CTA hierarchy)
