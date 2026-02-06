-- ============================================
-- TEMPORARY RLS FIX FOR ANONYMOUS ACCESS
-- ============================================
-- This script allows anonymous users to create/read brands, strategies, and content
-- IMPORTANT: Replace with proper authentication before production!
-- ============================================

-- Step 0: Make foreign key constraints nullable temporarily
-- This allows us to use a dummy UUID without requiring auth.users record
ALTER TABLE public.brands 
  ALTER COLUMN owner_id DROP NOT NULL;

ALTER TABLE public.strategies 
  ALTER COLUMN created_by DROP NOT NULL;

ALTER TABLE public.generated_content 
  ALTER COLUMN created_by DROP NOT NULL;

COMMENT ON COLUMN public.brands.owner_id IS 'Nullable during development - will be NOT NULL in production with auth';
COMMENT ON COLUMN public.strategies.created_by IS 'Nullable during development - will be NOT NULL in production with auth';
COMMENT ON COLUMN public.generated_content.created_by IS 'Nullable during development - will be NOT NULL in production with auth';

-- 1. Allow anonymous users to create and view brands
DROP POLICY IF EXISTS "Allow anon brand creation" ON public.brands;
CREATE POLICY "Allow anon brand creation" ON public.brands
  FOR INSERT WITH CHECK (
    owner_id IS NULL OR owner_id = '00000000-0000-0000-0000-000000000000'::uuid
  );

DROP POLICY IF EXISTS "Allow anon brand read" ON public.brands;
CREATE POLICY "Allow anon brand read" ON public.brands
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anon brand update" ON public.brands;
CREATE POLICY "Allow anon brand update" ON public.brands
  FOR UPDATE USING (
    owner_id IS NULL OR owner_id = '00000000-0000-0000-0000-000000000000'::uuid
  );

-- 2. Allow anonymous users to create and view strategies
DROP POLICY IF EXISTS "Allow anon strategy creation" ON public.strategies;
CREATE POLICY "Allow anon strategy creation" ON public.strategies
  FOR INSERT WITH CHECK (
    created_by IS NULL OR created_by = '00000000-0000-0000-0000-000000000000'::uuid
  );

DROP POLICY IF EXISTS "Allow anon strategy read" ON public.strategies;
CREATE POLICY "Allow anon strategy read" ON public.strategies
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anon strategy update" ON public.strategies;
CREATE POLICY "Allow anon strategy update" ON public.strategies
  FOR UPDATE USING (
    created_by IS NULL OR created_by = '00000000-0000-0000-0000-000000000000'::uuid
  );

-- 3. Allow anonymous users to create and view generated content
DROP POLICY IF EXISTS "Allow anon content creation" ON public.generated_content;
CREATE POLICY "Allow anon content creation" ON public.generated_content
  FOR INSERT WITH CHECK (
    created_by IS NULL OR created_by = '00000000-0000-0000-0000-000000000000'::uuid
  );

DROP POLICY IF EXISTS "Allow anon content read" ON public.generated_content;
CREATE POLICY "Allow anon content read" ON public.generated_content
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anon content update" ON public.generated_content;
CREATE POLICY "Allow anon content update" ON public.generated_content
  FOR UPDATE USING (
    created_by IS NULL OR created_by = '00000000-0000-0000-0000-000000000000'::uuid
  );

-- ============================================
-- VERIFICATION
-- ============================================
-- Run this to verify the policies are active:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename IN ('brands', 'strategies', 'generated_content')
-- ORDER BY tablename, policyname;
