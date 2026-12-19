-- Migration 017: Prevent duplicate exam_question_rules when difficulty IS NULL
-- PostgreSQL treats NULL as distinct in UNIQUE (exam_id, category_id, difficulty),
-- which allowed duplicate rules for the same category when difficulty is NULL.

DELETE FROM exam_question_rules a
USING exam_question_rules b
WHERE a.id > b.id
  AND a.exam_id = b.exam_id
  AND a.category_id = b.category_id
  AND a.difficulty IS NULL
  AND b.difficulty IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_rules_null_diff
  ON exam_question_rules (exam_id, category_id)
  WHERE difficulty IS NULL;

UPDATE exams e
SET question_count = GREATEST(1, (
  SELECT COALESCE(SUM(r.question_count), 0)
  FROM exam_question_rules r
  WHERE r.exam_id = e.id
))
WHERE EXISTS (SELECT 1 FROM exam_question_rules r WHERE r.exam_id = e.id);
