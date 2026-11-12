-- Migration 016: Convert year columns in questions, exams, and exam_sessions to VARCHAR(50)
-- to allow year batches/variants like '2026 A', '2026 B', etc.

ALTER TABLE questions ALTER COLUMN year DROP DEFAULT;
ALTER TABLE questions ALTER COLUMN year TYPE VARCHAR(50) USING year::text;
ALTER TABLE questions ALTER COLUMN year SET DEFAULT TO_CHAR(CURRENT_DATE, 'YYYY');

ALTER TABLE exams ALTER COLUMN year DROP DEFAULT;
ALTER TABLE exams ALTER COLUMN year TYPE VARCHAR(50) USING year::text;
ALTER TABLE exams ALTER COLUMN year SET DEFAULT TO_CHAR(CURRENT_DATE, 'YYYY');

ALTER TABLE exam_sessions ALTER COLUMN question_year TYPE VARCHAR(50) USING question_year::text;
