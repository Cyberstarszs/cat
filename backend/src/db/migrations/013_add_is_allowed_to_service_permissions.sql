-- Migration: 013_add_is_allowed_to_service_permissions.sql
-- Menambahkan kolom is_allowed untuk kontrol granular izin laboratorium (SPSS & NVivo)
-- Default true untuk mahasiswa, dan terkontrol persetujuan admin untuk peserta umum

ALTER TABLE service_access_permissions 
ADD COLUMN IF NOT EXISTS is_allowed BOOLEAN NOT NULL DEFAULT true;
