# Strategic Campaign System Architecture

## 📊 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                            BRAND                                     │
│  (e.g., "Nike Marketing Team")                                      │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                 ┌───────────┴───────────┐
                 │                       │
        ┌────────▼────────┐    ┌────────▼────────┐
        │   CAMPAIGN 1    │    │   CAMPAIGN 2    │
        │ "Q1 Launch"     │    │ "Summer Push"   │
        └────────┬────────┘    └────────┬────────┘
                 │                       │
    ┌────────────┼────────────┐         │
    │            │            │         │
┌───▼───┐  ┌───▼───┐  ┌───▼───┐  ┌───▼───┐
│Week 1 │  │Week 2 │  │Week 3 │  │Week 1 │
│Phase  │  │Phase  │  │Phase  │  │Phase  │
└───┬───┘  └───┬───┘  └───┬───┘  └───┬───┘
    │          │          │          │
    │ ┌────────┼──────────┤          │
    │ │        │          │          │
┌───▼─▼───┐ ┌─▼─┐ ┌────┐ │      ┌───▼───┐
│Content  │ │...│ │...  │ │      │Content│
│Items    │ └───┘ └─────┘ │      │Items  │
└─────────┘               │      └───────┘
                          │
                    ┌─────▼──────┐
                    │  Feedback  │
                    │  & Adjust  │
                    └────────────┘
```

## 🔄 Campaign Lifecycle

```
1. PLANNING PHASE
   ├── Create Brand
   ├── Define Campaign
   ├── AI Analysis (existing 3-phase process)
   ├── Generate Week-by-Week Plan
   └── Approve Strategy

2. EXECUTION PHASE (Week 1)
   ├── Activate Phase 1
   ├── Generate Content (aligned with phase strategy)
   ├── Track Performance (real-time metrics)
   ├── Monitor Feedback (AI + manual)
   └── Adjust if Needed (mid-week changes)

3. REVIEW PHASE (End of Week 1)
   ├── Weekly Performance Review
   │   ├── Compare Results vs Goals
   │   ├── AI Analysis & Insights
   │   └── Generate Recommendations
   ├── User Decision:
   │   ├── Approve AI Recommendations
   │   ├── Make Manual Adjustments
   │   └── Keep Original Plan
   └── Apply Changes to Next Phase

4. TRANSITION PHASE
   ├── Mark Week 1 Complete
   ├── Update Week 2 Plan (if adjusted)
   ├── Activate Week 2
   └── Repeat Execution → Review Loop

5. COMPLETION PHASE (End of Campaign)
   ├── Final Campaign Analysis
   ├── Overall Performance Report
   ├── Archive Campaign
   └── Extract Learnings for Next Campaign
```

## 🏗️ Database Schema Relationships

```
brands (1) ──────< (many) strategies/campaigns
                           │
                           │ strategy_id
                           │
campaign_phases (many) ────┤
                           │
                           │ strategy_id
                           │
generated_content (many) ──┤───┬─── phase_id (links to phase)
                           │   └─── week_number
                           │
phase_feedback (many) ─────┤───┬─── phase_id
                           │   └─── feedback_type
                           │
campaign_adjustments (many)────┬─── phase_id (optional)
                               └─── adjustment_type
```

## 📅 Weekly Phase Structure

```json
{
  "campaign_phase": {
    "phase_number": 1,
    "phase_name": "Brand Awareness Week",
    "strategic_focus": {
      "theme": "Introduce product benefits to new audience",
      "goals": [
        "Reach 50K potential customers",
        "Generate 2K website visits",
        "Achieve 5% engagement rate"
      ],
      "tactics": [
        "Visual storytelling on Instagram",
        "Educational blog content",
        "Thought leadership on LinkedIn"
      ],
      "kpis": [
        {
          "metric": "impressions",
          "target": 50000,
          "current": 28500,
          "status": "on_track"
        },
        {
          "metric": "engagement_rate",
          "target": 5.0,
          "current": 6.2,
          "status": "exceeding"
        }
      ]
    },
    "content_plan": [
      {
        "channel": "Instagram",
        "content_type": "Feed Post",
        "topic": "Product benefit showcase",
        "goal": "Drive awareness",
        "scheduled_date": "2025-01-01",
        "status": "published"
      },
      {
        "channel": "Blog",
        "content_type": "How-to Article",
        "topic": "5 ways to solve [pain point]",
        "goal": "SEO + education",
        "scheduled_date": "2025-01-02",
        "status": "draft"
      }
    ]
  }
}
```

## 🎯 Content Alignment Example

```
Campaign: "Q1 Product Launch"
├── Overall Goal: 100K awareness, 5K conversions
│
├── Week 1: Awareness Phase
│   ├── Strategic Theme: "What is [Product]?"
│   ├── Instagram Post 1:
│   │   └── Aligned to: Introduce product benefits
│   ├── Blog Post 1:
│   │   └── Aligned to: Educate about pain point
│   └── Expected Outcome: 10K impressions
│
├── Week 2: Consideration Phase
│   ├── Strategic Theme: "How [Product] Solves Your Problem"
│   ├── Instagram Post 1:
│   │   └── Aligned to: Show use cases
│   ├── LinkedIn Post 1:
│   │   └── Aligned to: Thought leadership
│   └── Expected Outcome: 15K impressions, 500 clicks
│
├── Week 3: Conversion Phase
│   ├── Strategic Theme: "Limited Time Offer"
│   ├── Instagram Post 1:
│   │   └── Aligned to: Drive urgency
│   ├── Email Campaign:
│   │   └── Aligned to: Convert warm leads
│   └── Expected Outcome: 1K conversions
│
└── Week 4: Retention Phase
    ├── Strategic Theme: "Customer Success Stories"
    └── Expected Outcome: Loyalty building
```

## 🔧 Integration Points

### 1. **Strategy Creation → Phase Generation**
When AI completes strategy analysis:
```javascript
// After final plan compilation
const phases = await generateCampaignPhases({
  strategy: finalPlan,
  duration: 4, // weeks
  objectives: userInput.goals
});

// Save phases to campaign_phases table
await Promise.all(
  phases.map(phase => db.phases.create({
    strategy_id: strategyId,
    ...phase
  }))
);
```

### 2. **Content Generation → Phase Linking**
When generating content:
```javascript
// Before generating content
const currentPhase = await db.phases.getCurrentPhase(strategyId);

// Generate content aligned with phase strategy
const content = await generateContent({
  channel: 'instagram',
  strategicTheme: currentPhase.strategic_focus.theme,
  phaseGoals: currentPhase.strategic_focus.goals
});

// Save with phase link
await db.content.create({
  ...content,
  phase_id: currentPhase.id,
  week_number: currentPhase.phase_number,
  strategic_alignment: {
    theme: currentPhase.strategic_focus.theme,
    objective: currentPhase.strategic_focus.goals[0]
  }
});
```

### 3. **Weekly Review → Adjustment**
End of each week:
```javascript
// Auto-trigger weekly review
const review = await performWeeklyReview({
  phase_id: completedPhaseId,
  strategy_id: strategyId
});

// Create feedback record
await db.feedback.create({
  phase_id: completedPhaseId,
  feedback_type: 'weekly_review',
  feedback_data: {
    insights: review.insights,
    recommendations: review.recommendations
  }
});

// If user approves recommendations
if (userApproved) {
  await applyRecommendations({
    strategy_id: strategyId,
    next_phase_number: currentWeek + 1,
    adjustments: review.recommendations
  });
}

// Advance to next phase
await advanceCampaignPhase(strategyId);
```

## 📊 Calendar View Updates

```
CURRENT VIEW:
┌──────────────────────────────────────┐
│  Master Content Calendar             │
│  [Week 1] [Week 2] [Week 3] [Week 4] │
└──────────────────────────────────────┘

NEW STRATEGIC VIEW:
┌───────────────────────────────────────────────────────────┐
│  Q1 Launch Campaign - Week 2 of 4                        │
│                                                            │
│  Phase: Engagement Push (Active)                         │
│  Strategic Focus: Drive conversations, build community   │
│  Goals: 15K impressions, 800 engagements                 │
│                                                            │
│  Progress: ████████░░░░░░░░ 55% (Day 4 of 7)          │
│                                                            │
│  [Week Overview] [Content Calendar] [Analytics]          │
└───────────────────────────────────────────────────────────┘

[Instagram] [LinkedIn] [Blog] [Twitter] [YouTube] [Email]

Week 2 Content (Aligned with Engagement Push):
┌──────────────────────────────────────┐
│ 📷 Instagram Day 8                   │
│ Topic: "Share your experience"       │ ← Aligned with
│ Goal: Engagement                      │   phase theme
│ Status: [🚀 Generate]                │
└──────────────────────────────────────┘
```

---

**This architecture ensures every piece of content is strategically aligned with the campaign plan!** 🎯
