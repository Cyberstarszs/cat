@echo off
title LOGIC: Leadership, Governance Innovation, & Connectifity - Server Penguji
color 0B
cls
echo ======================================================================
echo           LOGIC: Leadership, Governance Innovation, & Connectifity - SISTEM UJI KOMPETENSI FIA UNIRA
echo ======================================================================
echo.
echo [INFO] Menjalankan server Backend (Port 3000) dan Frontend (Port 5173)...
echo.
echo  * Akses Komputer Ini (Host):    http://localhost:5173/
echo  * Akses Laptop Lain di Jaringan: http://192.168.0.131:5173/
echo.
echo  * Akun Admin:                   admin@ac.id  /  admin@fia.kampus.ac.id
echo  * Kata Sandi Admin:             AdminPassword123!
echo.
echo ======================================================================
echo.

cd /d "%~dp0"

:: Buka browser secara otomatis setelah jeda 3 detik
start "" /b cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:5173/"

:: Jalankan lingkungan pengembangan (Backend + Frontend)
npm run dev

pause
