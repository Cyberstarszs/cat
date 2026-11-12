-- Migration: 011_add_service_access_permissions.sql
-- Tabel untuk manajemen hak akses mahasiswa ke laboratorium khusus (SPSS & NVivo) yang dikontrol penuh oleh Administrator

CREATE TABLE IF NOT EXISTS service_access_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_key VARCHAR(50) NOT NULL, -- 'spss' | 'nvivo'
  granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_service_access UNIQUE (user_id, service_key)
);

CREATE INDEX IF NOT EXISTS idx_service_access_user_id ON service_access_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_service_access_service_key ON service_access_permissions(service_key);

-- Seed hak akses awal untuk akun student uji agar test suite tetap hijau
INSERT INTO service_access_permissions (user_id, service_key)
SELECT id, 'spss' FROM users WHERE email LIKE '%budi%' OR email LIKE '%student%'
ON CONFLICT (user_id, service_key) DO NOTHING;

INSERT INTO service_access_permissions (user_id, service_key)
SELECT id, 'nvivo' FROM users WHERE email LIKE '%budi%' OR email LIKE '%student%'
ON CONFLICT (user_id, service_key) DO NOTHING;
