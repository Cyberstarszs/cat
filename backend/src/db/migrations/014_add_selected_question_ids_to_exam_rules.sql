-- Migration 014: Add selected_question_ids to exam_question_rules
-- Memungkinkan admin memilih butir soal spesifik secara manual (opsional), dengan fallback otomatis oleh sistem jika kosong/null.

ALTER TABLE exam_question_rules
ADD COLUMN IF NOT EXISTS selected_question_ids UUID[] DEFAULT NULL;
