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

:: Deteksi Google Chrome (prioritaskan Chrome, jangan buka Microsoft Edge)
set "CHROME_EXE="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

:: Buka Google Chrome secara otomatis setelah jeda 3 detik
start "" /b powershell -WindowStyle Hidden -NoProfile -Command "Start-Sleep -Seconds 3; if (Test-Path '%CHROME_EXE%') { Start-Process -FilePath '%CHROME_EXE%' -ArgumentList 'http://localhost:5173/' } else { try { Start-Process 'chrome.exe' 'http://localhost:5173/' } catch { Start-Process 'http://localhost:5173/' } }"

:: Jalankan lingkungan pengembangan (Backend + Frontend)
npm run dev

pause
