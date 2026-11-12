@echo off
title LOGIC: Leadership, Governance Innovation, & Connectifity - Bersihkan Data
color 0C
cls
echo ======================================================================
echo     PERINGATAN: PEMBERSIHAN DATA BASIS DATA (DATABASE RESET)
echo ======================================================================
echo.
echo Tindakan ini akan MENGHAPUS SEMUA:
echo  - Seluruh Sesi Ujian
echo  - Seluruh Bank Soal & Versi
echo  - Seluruh Data Peserta / Mahasiswa
echo  - Seluruh Hasil Ujian & Riwayat Jawaban
echo.
echo Hanya akun Administrator yang akan dipertahankan.
echo.
set /p confirm="Apakah Anda yakin ingin mengosongkan seluruh database? (Y/T): "
if /i not "%confirm%"=="Y" (
    echo.
    echo [BATAL] Pembersihan database dibatalkan.
    pause
    exit /b
)

echo.
echo [PROSES] Sedang mengosongkan database dan mereset akun admin...
cd /d "%~dp0"
npm run db:clean

echo.
echo ======================================================================
echo [SELESAI] Database telah bersih 100%% dan siap digunakan dari awal!
echo ======================================================================
pause
