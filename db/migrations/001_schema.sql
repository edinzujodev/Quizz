-- QuizzCo — schema, roles and row level security.
-- Safe to re-run: policies are dropped and recreated.

-- ── Core tables ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sets (
  id         serial PRIMARY KEY,
  name       varchar(100) NOT NULL,
  status     text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'approved', 'rejected')),
  created_by uuid REFERENCES auth.users,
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
  created_by uuid REFERENCES auth.users
);

-- quiz links to sets (not individual questions)
CREATE TABLE IF NOT EXISTS quiz_sets (
  id      serial PRIMARY KEY,
  quiz_id int NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  set_id  int NOT NULL REFERENCES sets(id)    ON DELETE CASCADE,
  UNIQUE (quiz_id, set_id)
);

-- ── Profiles & roles ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  role         text NOT NULL DEFAULT 'editor'
                 CHECK (role IN ('super_admin', 'editor')),
  display_name text
);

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

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
$$;

CREATE OR REPLACE FUNCTION my_role()
RETURNS text LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$;

-- Editors may change a set (and its questions) only while it is pending or rejected.
CREATE OR REPLACE FUNCTION can_edit_set(sid int)
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT is_super_admin() OR EXISTS (
    SELECT 1 FROM sets
    WHERE id = sid AND created_by = auth.uid() AND status IN ('pending', 'rejected')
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
  auth.uid() = id OR is_super_admin()
);
-- users may edit their own profile but never change their role
CREATE POLICY "profiles_self_update" ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = my_role());

-- sets: approved ones are public; creator and super_admin see all their own
CREATE POLICY "sets_select" ON sets FOR SELECT USING (
  status = 'approved' OR auth.uid() = created_by OR is_super_admin()
);
-- editors can only create pending sets
CREATE POLICY "sets_insert" ON sets FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL AND created_by = auth.uid()
  AND (status = 'pending' OR is_super_admin())
);
-- editors can edit pending/rejected sets, and can only resubmit them as pending
CREATE POLICY "sets_update" ON sets FOR UPDATE
  USING  (is_super_admin() OR (auth.uid() = created_by AND status IN ('pending', 'rejected')))
  WITH CHECK (is_super_admin() OR (auth.uid() = created_by AND status = 'pending'));
CREATE POLICY "sets_delete" ON sets FOR DELETE USING (
  is_super_admin() OR auth.uid() = created_by
);

-- questions follow their set's access rules
CREATE POLICY "questions_select" ON questions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM sets
    WHERE id = set_id
      AND (status = 'approved' OR created_by = auth.uid() OR is_super_admin())
  )
);
CREATE POLICY "questions_insert" ON questions FOR INSERT WITH CHECK (can_edit_set(set_id));
CREATE POLICY "questions_update" ON questions FOR UPDATE
  USING (can_edit_set(set_id)) WITH CHECK (can_edit_set(set_id));
CREATE POLICY "questions_delete" ON questions FOR DELETE USING (can_edit_set(set_id));

-- quizzes: public read, owners and super_admin can write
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

-- quiz_sets: public read; only the quiz owner or super_admin can add APPROVED sets
CREATE POLICY "quiz_sets_select" ON quiz_sets FOR SELECT USING (true);
CREATE POLICY "quiz_sets_insert" ON quiz_sets FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = auth.uid() OR is_super_admin()))
  AND EXISTS (SELECT 1 FROM sets WHERE id = set_id AND status = 'approved')
);
CREATE POLICY "quiz_sets_delete" ON quiz_sets FOR DELETE USING (
  EXISTS (SELECT 1 FROM quizzes WHERE id = quiz_id AND (created_by = auth.uid() OR is_super_admin()))
);

-- To make yourself super admin, run once after signing up:
-- UPDATE profiles SET role = 'super_admin'
--   WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
