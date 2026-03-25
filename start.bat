@echo off
echo ========================================
echo     TraceAI - Missing Person Finder
echo ========================================
echo.

:: Backend start — .venv is in root traceai folder
echo Starting Backend...
start "TraceAI Backend" cmd /k "cd /d C:\Users\Jai\OneDrive\Desktop\traceai && .venv\Scripts\activate && cd backend && uvicorn main:app --reload --port 8000"

timeout /t 4 /nobreak > nul

:: Frontend start
echo Starting Frontend...
start "TraceAI Frontend" cmd /k "cd /d C:\Users\Jai\OneDrive\Desktop\traceai\frontend && npm run dev"

timeout /t 5 /nobreak > nul
start http://localhost:3000

echo.
echo TraceAI Started!
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000