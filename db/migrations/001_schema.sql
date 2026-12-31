-- QuizzCo — schema, roles and row level security.
-- Needs Neon Auth and the Data API enabled first (see README).
-- Safe to re-run: policies are dropped and recreated.

-- ── Core tables ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sets (
  id         serial PRIMARY KEY,
  name       varchar(100) NOT NULL,
  status     text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'approved', 'rejected')),
  created_by uuid REFERENCES neon_auth."user",
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE sets ADD COLUMN IF NOT EXISTS rejection_reason text;

-- 5 questions per set, position 1-5, points = position * 100
CREATE TABLE IF NOT EXISTS questions (
  id       serial PRIMARY KEY,
  set_id   int NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
  position int NOT NULL CHECK (position BETWEEN 1 AND 5),
  question varchar(500),
  image    varchar(500),
  answer   varchar(500) NOT NULL DEFAULT '',
  UNIQUE (set_id, position)
);

CREATE TABLE IF NOT EXISTS quizzes (
  id         serial PRIMARY KEY,
  name       varchar(100) NOT NULL,
  date       timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES neon_auth."user"
);
-- shown on the quiz list; icon is a name from src/lib/quizTheme.js
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS theme varchar(200);
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS icon varchar(40);

-- quiz links to sets (not individual questions)
CREATE TABLE IF NOT EXISTS quiz_sets (
  id      serial PRIMARY KEY,
  quiz_id int NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  set_id  int NOT NULL REFERENCES sets(id)    ON DELETE CASCADE,
  UNIQUE (quiz_id, set_id)
);

-- ── Profiles & roles ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  id           uuid PRIMARY KEY REFERENCES neon_auth."user" ON DELETE CASCADE,
  role         text NOT NULL DEFAULT 'editor'
                 CHECK (role IN ('super_admin', 'editor')),
  display_name text
);

-- Everyone is an editor by default; only super admins need a row in profiles.

-- The signed-in user's id, or NULL for anonymous visitors.
-- RETURN (not a quoted body) resolves auth.user_id() now, as the owner: API roles
-- may run that function but have no access to the auth schema to look it up.
CREATE OR REPLACE FUNCTION current_user_id()
RETURNS uuid LANGUAGE sql STABLE
RETURN CASE WHEN auth.user_id() ~ '^[0-9a-fA-F-]{36}$' THEN auth.user_id()::uuid END;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = current_user_id() AND role = 'super_admin')
$$;

-- Editors may change a set (and its questions) only while it is pending or rejected.
CREATE OR REPLACE FUNCTION can_edit_set(sid int)
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp AS $$
  SELECT is_super_admin() OR EXISTS (
    SELECT 1 FROM sets
    WHERE id = sid AND created_by = current_user_id() AND status IN ('pending', 'rejected')
  )
$$;

-- ── Row Level Security ────────────────────────────────────────

ALTER TABLE sets           ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_sets      ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles       ENABLE ROW LEVEL SECURITY;

-- drop old policies so this file can be re-run on an existing project
DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname, tablename FROM pg_policies
           WHERE schemaname = 'public'
             AND tablename IN ('sets', 'questions', 'quizzes', 'quiz_sets', 'profiles')
  LOOP
    EXECUTE format('DROP POLICY %I ON %I', p.policyname, p.tablename);
  END LOOP;
END $$;

-- profiles: you see your own row; super admins see everyone
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (
  current_user_id() = id OR is_super_admin()
);
-- no write policies: roles are only changed from the SQL editor

-- sets: approved ones are public; creator and super_admin see all their own
CREATE POLICY "sets_select" ON sets FOR SELECT USING (
  status = 'approved' OR current_user_id() = created_by OR is_super_admin()
);
-- editors can only create pending sets
CREATE POLICY "sets_insert" ON sets FOR INSERT WITH CHECK (
  current_user_id() IS NOT NULL AND created_by = current_user_id()
  AND (status = 'pending' OR is_super_admin())
);
-- editors can edit pending/rejected sets, and can only resubmit them as pending
CREATE POLICY "sets_update" ON sets FOR UPDATE
  USING  (is_super_admin() OR (current_user_id() = created_by AND status IN ('pending', 'rejected')))
  WITH CHECK (is_super_admin() OR (current_user_id() = created_by AND status = 'pending'));
CREATE POLICY "sets_delete" ON sets FOR DELETE USING (
  is_super_admin() OR current_user_id() = created_by
);

-- questions follow their set's access rules
CREATE POLICY "questions_select" ON questions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM sets
    WHERE id = set_id
      AND (status = 'approved' OR created_by = current_user_id() OR is_super_admin())
  )
);
CREATE POLICY "questions_insert" ON questions FOR INSERT WITH CHECK (can_edit_set(set_id));
CREATE POLICY "questions_update" ON questions FOR UPDATE
  USING (can_edit_set(set_id)) WITH CHECK (can_edit_set(set_id));
CREATE POLICY "questions_delete" ON questions FOR DELETE USING (can_edit_set(set_id));

-- quizzes: public read, owners and super_admin can write
CREATE POLICY "quizzes_select" ON quizzes FOR SELECT USING (true);
CREATE POLICY "quizzes_insert" ON quizzes FOR INSERT WITH CHECK (
  current_user_id() IS NOT NULL AND created_by = current_user_id()
);
CREATE POLICY "quizzes_update" ON quizzes FOR UPDATE
  USING  (is_super_admin() OR current_user_id() = created_by)
  WITH CHECK (is_super_admin() OR current_user_id() = created_by);
CREATE POLICY "quizzes_delete" ON quizzes FOR DELETE USING (
  is_super_admin() OR current_user_id() = created_by
);

-- quiz_sets: public read; only the quiz owner or super_admin can add APPROVED sets
CREATE POLICY "quiz_sets_select" ON quiz_sets FOR SELECT USING (true);
CREATE POLICY "quiz_sets_insert" ON quiz_sets FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = current_user_id() OR is_super_admin()))
  AND EXISTS (SELECT 1 FROM sets WHERE id = set_id AND status = 'approved')
);
CREATE POLICY "quiz_sets_delete" ON quiz_sets FOR DELETE USING (
  EXISTS (SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = current_user_id() OR is_super_admin()))
);

-- To make yourself super admin, run once after signing up:
-- INSERT INTO profiles (id, role)
--   SELECT id, 'super_admin' FROM neon_auth."user" WHERE email = 'you@example.com'
--   ON CONFLICT (id) DO UPDATE SET role = 'super_admin';
