-- ============================================
-- SECURE ROW LEVEL SECURITY POLICIES
-- ============================================
-- This script implements proper RLS policies with user isolation
-- REPLACES: SUPABASE_TEMP_RLS_FIX.sql (which had USING (true))
-- ============================================

-- Step 1: Remove all insecure "Allow anon" policies
-- ============================================

DROP POLICY IF EXISTS "Allow anon brand creation" ON public.brands;
DROP POLICY IF EXISTS "Allow anon brand read" ON public.brands;
DROP POLICY IF EXISTS "Allow anon brand update" ON public.brands;

DROP POLICY IF EXISTS "Allow anon strategy creation" ON public.strategies;
DROP POLICY IF EXISTS "Allow anon strategy read" ON public.strategies;
DROP POLICY IF EXISTS "Allow anon strategy update" ON public.strategies;

DROP POLICY IF EXISTS "Allow anon content creation" ON public.generated_content;
DROP POLICY IF EXISTS "Allow anon content read" ON public.generated_content;
DROP POLICY IF EXISTS "Allow anon content update" ON public.generated_content;
DROP POLICY IF EXISTS "Allow anon content delete" ON public.generated_content;

-- Step 2: Ensure foreign key constraints are NOT NULL
-- ============================================

ALTER TABLE public.brands
  ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE public.strategies
  ALTER COLUMN created_by SET NOT NULL;

ALTER TABLE public.generated_content
  ALTER COLUMN created_by SET NOT NULL;

COMMENT ON COLUMN public.brands.owner_id IS 'User who owns this brand - REQUIRED for security';
COMMENT ON COLUMN public.strategies.created_by IS 'User who created this strategy - REQUIRED for security';
COMMENT ON COLUMN public.generated_content.created_by IS 'User who created this content - REQUIRED for security';

-- Step 3: Create secure RLS policies for BRANDS table
-- ============================================

-- Users can only view their own brands OR brands they're members of
CREATE POLICY "Users can view own brands" ON public.brands
  FOR SELECT
  USING (
    owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.brand_members
      WHERE brand_id = brands.id AND user_id = auth.uid()
    )
  );

-- Users can only create brands with themselves as owner
CREATE POLICY "Users can create own brands" ON public.brands
  FOR INSERT
  WITH CHECK (
    owner_id = auth.uid()
  );

-- Users can only update brands they own
CREATE POLICY "Owners can update own brands" ON public.brands
  FOR UPDATE
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- Users can only delete brands they own
CREATE POLICY "Owners can delete own brands" ON public.brands
  FOR DELETE
  USING (owner_id = auth.uid());

-- Step 4: Create secure RLS policies for STRATEGIES table
-- ============================================

-- Users can only view strategies for brands they own or are members of
CREATE POLICY "Users can view accessible strategies" ON public.strategies
  FOR SELECT
  USING (
    brand_id IN (
      SELECT id FROM public.brands
      WHERE owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = brands.id AND user_id = auth.uid()
      )
    )
  );

-- Users can only create strategies for brands they own or are members of
CREATE POLICY "Users can create strategies for accessible brands" ON public.strategies
  FOR INSERT
  WITH CHECK (
    created_by = auth.uid() AND
    brand_id IN (
      SELECT id FROM public.brands
      WHERE owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = brands.id AND user_id = auth.uid()
      )
    )
  );

-- Users can only update strategies they have access to
CREATE POLICY "Users can update accessible strategies" ON public.strategies
  FOR UPDATE
  USING (
    brand_id IN (
      SELECT id FROM public.brands
      WHERE owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = brands.id AND user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT id FROM public.brands
      WHERE owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = brands.id AND user_id = auth.uid()
      )
    )
  );

-- Only brand owners can delete strategies
CREATE POLICY "Owners can delete strategies" ON public.strategies
  FOR DELETE
  USING (
    brand_id IN (
      SELECT id FROM public.brands
      WHERE owner_id = auth.uid()
    )
  );

-- Step 5: Create secure RLS policies for GENERATED_CONTENT table
-- ============================================

-- Users can only view content for strategies they have access to
CREATE POLICY "Users can view accessible content" ON public.generated_content
  FOR SELECT
  USING (
    strategy_id IN (
      SELECT s.id FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE b.owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = b.id AND user_id = auth.uid()
      )
    )
  );

-- Users can only create content for strategies they have access to
CREATE POLICY "Users can create content for accessible strategies" ON public.generated_content
  FOR INSERT
  WITH CHECK (
    created_by = auth.uid() AND
    strategy_id IN (
      SELECT s.id FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE b.owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = b.id AND user_id = auth.uid()
      )
    )
  );

-- Users can only update content they have access to
CREATE POLICY "Users can update accessible content" ON public.generated_content
  FOR UPDATE
  USING (
    strategy_id IN (
      SELECT s.id FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE b.owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = b.id AND user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    strategy_id IN (
      SELECT s.id FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE b.owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = b.id AND user_id = auth.uid()
      )
    )
  );

-- Users can delete content they have access to
CREATE POLICY "Users can delete accessible content" ON public.generated_content
  FOR DELETE
  USING (
    strategy_id IN (
      SELECT s.id FROM public.strategies s
      INNER JOIN public.brands b ON s.brand_id = b.id
      WHERE b.owner_id = auth.uid() OR
      EXISTS (
        SELECT 1 FROM public.brand_members
        WHERE brand_id = b.id AND user_id = auth.uid()
      )
    )
  );

-- Step 6: Enable RLS on all tables (if not already enabled)
-- ============================================

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_content ENABLE ROW LEVEL SECURITY;

-- Step 7: Verification Queries
-- ============================================

-- Run these queries to verify policies are active:

-- Check that RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('brands', 'strategies', 'generated_content');

-- Check active policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('brands', 'strategies', 'generated_content')
ORDER BY tablename, policyname;

-- Test: Try to access another user's data (should return 0 rows)
-- SET ROLE authenticated;
-- SET request.jwt.claims.sub = 'user-id-1';
-- SELECT * FROM brands WHERE owner_id != 'user-id-1';  -- Should return nothing

-- ============================================
-- MIGRATION NOTES
-- ============================================
--
-- BEFORE running this script:
-- 1. Ensure Supabase Auth is enabled
-- 2. Update all existing brands/strategies/content with proper owner_id/created_by
--    (or delete test data)
-- 3. Test with real user accounts
--
-- AFTER running this script:
-- 1. Verify RLS is enabled: All queries in Step 7 should show active policies
-- 2. Test login as User A → should ONLY see User A's brands
-- 3. Test login as User B → should ONLY see User B's brands
-- 4. Update frontend to use authDb instead of db for all operations
--
-- ============================================
