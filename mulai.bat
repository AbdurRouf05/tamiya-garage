@echo off
rem Garasi Mini 4WD: jalankan server lokal lalu buka browser (modul ES tidak bisa dibuka lewat file://)
cd /d "%~dp0"
where python >nul 2>nul || (echo Python 3 belum terpasang atau tidak ada di PATH. Pasang dari https://www.python.org lalu coba lagi. & pause & exit /b 1)
start "" /min cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:8765/"
echo Server jalan di http://localhost:8765/  (tutup jendela ini untuk berhenti)
python tools\integrate\dev_server.py 8765
