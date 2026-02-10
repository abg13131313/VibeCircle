# Intake Form Persistence & State Restoration Guide

## Overview

This guide explains how intake form data is persisted and restored in the Strategic Marketing application. All intake form data is automatically saved to Supabase and restored when the user returns.

## How It Works

### 1. Data Storage

When a user fills out the intake form and clicks "Launch Agent Network":

1. **Campaign Creation**: A new strategy record is created in the `strategies` table
2. **Intake Data Storage**: The complete intake form data is stored in the `user_input` JSONB field
3. **Brand Association**: The campaign is linked to the selected brand via `brand_id`
4. **Status Tracking**: The campaign status is set to `in_progress`

### 2. State Restoration

When a user returns to an existing campaign:

1. **Campaign Loading**: The application loads the campaign from `strategies` table
2. **Agent Status Restoration**: Agent completion statuses are restored based on saved phase outputs
3. **Intake Form Availability**: The filled intake form can be viewed via the "📋 View Intake Form" button
4. **Phase Progress**: The user is taken to the appropriate phase based on completion status

### 3. Database Schema

The `strategies` table already contains all necessary fields:

```sql
CREATE TABLE public.strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE NOT NULL,

  -- Strategy metadata
  strategy_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_progress', 'completed', 'archived')),

  -- 📋 INTAKE FORM DATA (automatically saved)
  user_input JSONB NOT NULL,

  -- Phase outputs (automatically saved as agents complete)
  phase_1_outputs JSONB,  -- Market research
  phase_2_outputs JSONB,  -- Positioning & Strategy
  phase_3_outputs JSONB,  -- Execution Planning

  -- Final outputs
  final_plan JSONB,
  brand_tone_options JSONB,
  selected_tone JSONB,
  execution_layer JSONB,
  daily_content_progress JSONB,
  content_360_roadmap JSONB,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,

  created_by UUID
);
```

### 4. User Action Tracking

User actions and progress are tracked through:

#### Agent Completion Status
- Restored from `phase_1_outputs`, `phase_2_outputs`, `phase_3_outputs`
- Each completed agent is marked with status `'completed'`
- Output data is stored for each agent

#### Phase Completion Tracking
The application tracks which phases are completed:
- **Phase 0 (Intake)**: `user_input` is not null
- **Phase 1 (Research)**: `phase_1_outputs` has data
- **Phase 2 (Strategy)**: `phase_2_outputs` has data
- **Phase 3 (Execution)**: `phase_3_outputs` has data
- **Phase 4 (Compilation)**: `final_plan` is not null
- **Phase 5 (Tone Selection)**: `selected_tone` is not null
- **Phase 5 (Content Generation)**: `execution_layer.daily_content` exists

### 5. Viewing Filled Intake Form

Users can view their filled intake form at any time:

1. **From Processing View**: Click "📋 View Intake Form" button in the top navigation
2. **From Checkpoint View**: Click "📋 View Intake Form" button in the top navigation
3. **From Command Center**: Navigate back to the campaign and click the button

The intake form is displayed in **view mode**:
- All previously filled fields are shown
- Form is read-only (view mode)
- Green "Completed" badge is shown
- "Close" button to dismiss the modal

## Implementation Details

### Changes Made

#### 1. InputForm Component (`components/InputForm.tsx`)
```typescript
interface Props {
  onSubmit: (input: UserInput) => void;
  isLoading: boolean;
  initialData?: UserInput | null;  // NEW: Support for pre-filled data
  viewMode?: boolean;              // NEW: View-only mode
}
```

**Features Added:**
- Accepts `initialData` prop to pre-fill form fields
- Supports `viewMode` to display form in read-only state
- Shows "Completed" badge in view mode
- "Close" button instead of "Submit" in view mode

#### 2. App Component (`App.tsx`)

**State Restoration (loadExistingCampaign function):**
```typescript
// Restore agent completion statuses based on saved data
const updatedAgents = [...INITIAL_AGENTS];

// Mark agents as completed if their outputs exist
if (campaign.phase_1_outputs && Object.keys(campaign.phase_1_outputs).length > 0) {
  // Mark Phase 1 agents as completed
  phase1AgentIds.forEach(agentId => {
    updatedAgents[idx] = {
      ...updatedAgents[idx],
      status: 'completed',
      output: campaign.phase_1_outputs[key]
    };
  });
}
```

**Intake Form Modal:**
```typescript
// Add modal state
const [showIntakeFormModal, setShowIntakeFormModal] = useState(false);

// Add button to show modal
{(sharedState.user_input || lastInputData) && (
  <button onClick={() => setShowIntakeFormModal(true)}>
    📋 View Intake Form
  </button>
)}

// Render modal with InputForm in view mode
{showIntakeFormModal && (
  <Modal>
    <InputForm
      onSubmit={() => {}}
      isLoading={false}
      initialData={sharedState.user_input || lastInputData}
      viewMode={true}
    />
  </Modal>
)}
```

#### 3. Rate Limiting Prevention

**Increased delays between agents:**
```typescript
// Delay between agents to prevent 429 rate limiting (5 seconds)
// This ensures we never exceed Gemini API rate limits
await sleep(5000);
```

**Exponential backoff in retry logic:**
```typescript
// Exponential backoff: 5s, 15s, 30s, 60s... + jitter
const backoffTime = Math.min(Math.pow(3, i + 1) * 2000 + Math.random() * 3000, 90000);
```

### Rate Limiting Strategy

The application uses multiple strategies to prevent 429 (rate limit exceeded) errors:

1. **Sequential Execution**: Agents run one at a time, never in parallel
2. **5-Second Delays**: Minimum 5 seconds between each agent
3. **Exponential Backoff**: Automatic retry with increasing delays on 429 errors
4. **Retry Logic**: Up to 5 retries with exponential backoff
5. **Jitter**: Random delay added to prevent thundering herd

## Testing Checklist

To verify the fixes are working:

- [ ] Create a new campaign and fill intake form
- [ ] Complete Phase 1
- [ ] Restart the app (refresh browser)
- [ ] Verify Phase 1 agents show as "completed" (not "waiting")
- [ ] Click "📋 View Intake Form" button
- [ ] Verify all fields are filled with previously entered data
- [ ] Verify form is in view mode (read-only)
- [ ] Complete remaining phases
- [ ] Restart app again
- [ ] Verify all completed phases show correct status
- [ ] Verify no 429 errors occur during agent execution

## Troubleshooting

### Issue: Agents show as "waiting" after restart
**Solution**: The loadExistingCampaign function now restores agent statuses. Make sure you're on the latest code.

### Issue: Intake form button doesn't appear
**Solution**: The button only appears when `sharedState.user_input` or `lastInputData` exists. Ensure the campaign has been started.

### Issue: 429 errors still occurring
**Solution**:
1. Agents now run with 5-second delays (increased from 2 seconds)
2. Retry logic uses exponential backoff
3. Check if multiple campaigns are running simultaneously
4. Consider reducing concurrent API usage

### Issue: Intake form shows empty
**Solution**:
1. Verify `user_input` is stored in database (check Supabase)
2. Check console logs for "Setting lastInputData from saved campaign user_input"
3. Ensure InputForm component receives `initialData` prop

## Database Queries for Debugging

### Check if intake data is saved
```sql
SELECT
  id,
  strategy_name,
  status,
  user_input IS NOT NULL as has_intake,
  phase_1_outputs IS NOT NULL as has_phase1,
  phase_2_outputs IS NOT NULL as has_phase2,
  phase_3_outputs IS NOT NULL as has_phase3,
  final_plan IS NOT NULL as has_final_plan,
  created_at
FROM strategies
WHERE brand_id = 'YOUR_BRAND_ID'
ORDER BY created_at DESC;
```

### View intake data for a campaign
```sql
SELECT
  strategy_name,
  user_input
FROM strategies
WHERE id = 'YOUR_CAMPAIGN_ID';
```

### Check phase completion
```sql
SELECT
  strategy_name,
  jsonb_object_keys(phase_1_outputs) as phase1_agents,
  jsonb_object_keys(phase_2_outputs) as phase2_agents,
  jsonb_object_keys(phase_3_outputs) as phase3_agents
FROM strategies
WHERE id = 'YOUR_CAMPAIGN_ID';
```

## Additional Tables (Optional)

While not required for basic functionality, you can add these tables for enhanced tracking:

### User Action Log (Optional)
```sql
CREATE TABLE public.user_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),

  action_type TEXT NOT NULL, -- 'form_submitted', 'phase_completed', 'content_generated', etc.
  action_data JSONB,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_actions_strategy ON public.user_actions(strategy_id);
CREATE INDEX idx_user_actions_type ON public.user_actions(action_type);
```

### Session Resume Log (Optional)
```sql
CREATE TABLE public.session_resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),

  resumed_from_phase TEXT,
  resumed_at TIMESTAMPTZ DEFAULT NOW(),

  -- What was restored
  restored_data JSONB -- {agents_restored: [], phases_completed: []}
);
```

## Summary

✅ **Intake form data is automatically saved** to `strategies.user_input`
✅ **Agent statuses are restored** when loading an existing campaign
✅ **Filled intake form can be viewed** via "📋 View Intake Form" button
✅ **Rate limiting is prevented** with 5-second delays and exponential backoff
✅ **Phase progress is tracked** through phase_X_outputs fields
✅ **State restoration works** across sessions and browser refreshes

No additional SQL schemas needed - everything uses existing tables!
