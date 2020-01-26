-- QuizzCo — Roles & approval system
-- Run this in Supabase SQL Editor AFTER supabase-setup.sql

-- ── Profiles table ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  role         text NOT NULL DEFAULT 'editor' CHECK (role IN ('super_admin', 'editor')),
  display_name text
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_self_update" ON profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role = 'editor');

-- Auto-create profile row on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id) VALUES (new.id) ON CONFLICT DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ── Helper function ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
$$;

-- ── Add columns to questions ──────────────────────────────────
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS status     text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users;

-- ── Drop old blanket RLS on questions, replace with granular ─
DROP POLICY IF EXISTS "public_read" ON questions;
DROP POLICY IF EXISTS "auth_write"  ON questions;

CREATE POLICY "questions_select" ON questions FOR SELECT USING (
  status = 'approved' OR auth.uid() = created_by OR is_super_admin()
);
CREATE POLICY "questions_insert" ON questions FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND created_by = auth.uid()
);
CREATE POLICY "questions_update" ON questions FOR UPDATE
  USING  (is_super_admin() OR (auth.uid() = created_by AND status = 'pending'))
  WITH CHECK (is_super_admin() OR (auth.uid() = created_by AND status = 'pending'));
CREATE POLICY "questions_delete" ON questions FOR DELETE USING (
  is_super_admin() OR auth.uid() = created_by
);

-- ── Add created_by to quizzes ─────────────────────────────────
ALTER TABLE quizzes
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users;

-- ── Quiz RLS: users can only delete/rename their own quizzes ──
DROP POLICY IF EXISTS "public_read" ON quizzes;
DROP POLICY IF EXISTS "auth_write"  ON quizzes;

CREATE POLICY "quizzes_select" ON quizzes FOR SELECT USING (true);
CREATE POLICY "quizzes_insert" ON quizzes FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND created_by = auth.uid()
);
CREATE POLICY "quizzes_update" ON quizzes FOR UPDATE
  USING  (is_super_admin() OR auth.uid() = created_by)
  WITH CHECK (is_super_admin() OR auth.uid() = created_by);
CREATE POLICY "quizzes_delete" ON quizzes FOR DELETE USING (
  is_super_admin() OR auth.uid() = created_by
);

-- quiz_questions: owner of quiz or super_admin can manage
DROP POLICY IF EXISTS "public_read" ON quiz_questions;
DROP POLICY IF EXISTS "auth_write"  ON quiz_questions;

CREATE POLICY "qq_select" ON quiz_questions FOR SELECT USING (true);
CREATE POLICY "qq_insert" ON quiz_questions FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = auth.uid() OR is_super_admin())
  )
);
CREATE POLICY "qq_delete" ON quiz_questions FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = auth.uid() OR is_super_admin())
  )
);

-- ── Set your account as super admin ───────────────────────────
-- Replace the email below and run this line once after signing up:
-- UPDATE profiles SET role = 'super_admin'
--   WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
