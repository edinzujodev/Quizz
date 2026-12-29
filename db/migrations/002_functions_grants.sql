-- QuizzCo — atomic save functions, quiz summary view and image storage.
-- Run after 001_schema.sql. Safe to re-run.

-- Create or update a set together with its five questions in one transaction.
-- Runs with the caller's rights, so row level security still applies.
CREATE OR REPLACE FUNCTION save_set(p_set_id int, p_name text, p_questions jsonb)
RETURNS int LANGUAGE plpgsql AS $$
DECLARE
  sid int := p_set_id;
BEGIN
  IF jsonb_array_length(p_questions) <> 5 THEN
    RAISE EXCEPTION 'A set needs exactly 5 questions';
  END IF;

  IF sid IS NULL THEN
    INSERT INTO sets (name, created_by, status)
    VALUES (trim(p_name), auth.uid(), CASE WHEN is_super_admin() THEN 'approved' ELSE 'pending' END)
    RETURNING id INTO sid;
  ELSE
    -- editors resubmit rejected sets as pending; super admins keep the current status
    UPDATE sets SET
      name = trim(p_name),
      status = CASE WHEN is_super_admin() THEN status ELSE 'pending' END,
      rejection_reason = CASE WHEN is_super_admin() THEN rejection_reason ELSE NULL END
    WHERE id = sid;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'You cannot edit this set';
    END IF;
  END IF;

  INSERT INTO questions (set_id, position, question, image, answer)
  SELECT sid, (q.ord)::int, nullif(trim(q.v->>'question'), ''), nullif(trim(q.v->>'image'), ''),
         trim(q.v->>'answer')
  FROM jsonb_array_elements(p_questions) WITH ORDINALITY AS q(v, ord)
  ON CONFLICT (set_id, position) DO UPDATE
    SET question = EXCLUDED.question, image = EXCLUDED.image, answer = EXCLUDED.answer;

  RETURN sid;
END;
$$;

-- Create or update a quiz and its set list in one transaction.
-- Sets that are no longer approved are dropped from the quiz when it is saved.
CREATE OR REPLACE FUNCTION save_quiz(p_quiz_id int, p_name text, p_set_ids int[])
RETURNS int LANGUAGE plpgsql AS $$
DECLARE
  qid int := p_quiz_id;
BEGIN
  IF qid IS NULL THEN
    INSERT INTO quizzes (name, created_by) VALUES (trim(p_name), auth.uid()) RETURNING id INTO qid;
  ELSE
    UPDATE quizzes SET name = trim(p_name) WHERE id = qid;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'You cannot edit this quiz';
    END IF;
    DELETE FROM quiz_sets WHERE quiz_id = qid AND set_id <> ALL (p_set_ids);
  END IF;

  INSERT INTO quiz_sets (quiz_id, set_id)
  SELECT qid, unnest(p_set_ids)
  ON CONFLICT (quiz_id, set_id) DO NOTHING;

  RETURN qid;
END;
$$;

-- Quiz list with set counts, so clients do not download every quiz_sets row.
CREATE OR REPLACE VIEW quiz_summaries WITH (security_invoker = true) AS
SELECT q.id, q.name, q.date, q.created_by,
       (SELECT count(*) FROM quiz_sets qs WHERE qs.quiz_id = q.id)::int AS set_count
FROM quizzes q;

-- ── Image uploads ─────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('question-images', 'question-images', true, 5242880,
        ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "question_images_insert" ON storage.objects;
DROP POLICY IF EXISTS "question_images_delete" ON storage.objects;

-- anyone can read (public bucket); signed-in users write only into their own folder
CREATE POLICY "question_images_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'question-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "question_images_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'question-images' AND (storage.foldername(name))[1] = auth.uid()::text);
