-- Migration 009: Add session credentials email support to email_outbox
ALTER TABLE email_outbox ADD COLUMN IF NOT EXISTS email_type VARCHAR(50) DEFAULT 'certificate';
ALTER TABLE email_outbox ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES exam_sessions(id) ON DELETE CASCADE;
ALTER TABLE email_outbox ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES users(id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_email_outbox_session_student 
  ON email_outbox (session_id, student_id) 
  WHERE email_type = 'session_credentials';
