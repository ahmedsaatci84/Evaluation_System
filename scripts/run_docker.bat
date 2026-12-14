@echo off
chcp 65001 >nul
title Evaluation System - Docker

:: Run from the repository root no matter where the script is started from.
cd /d "%~dp0.."

echo ========================================
echo   Evaluation System - Docker Launcher
echo ========================================
echo.

:: -- Check Docker is installed and running -----------------------------------
docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Docker is not running or not installed.
    echo         Please start Docker Desktop and try again.
    echo.
    pause
    exit /b 1
)

:: -- Create .env.docker from the template if it does not exist ---------------
if not exist ".env.docker" (
    if exist ".env.docker.example" (
        echo [SETUP] .env.docker not found. Creating it from .env.docker.example ...
        copy ".env.docker.example" ".env.docker" >nul
        echo.
        echo  *** IMPORTANT: set the passwords and JWT secrets in .env.docker before continuing! ***
        echo.
        notepad .env.docker
        echo.
        pause
    ) else (
        echo [ERROR] Neither .env.docker nor .env.docker.example found.
        pause
        exit /b 1
    )
)

:: -- Menu ---------------------------------------------------------------------
echo Select an action:
echo.
echo   [1] Start   (build if needed, then run all containers)
echo   [2] Stop    (stop all containers, data is kept)
echo   [3] Restart (stop then start)
echo   [4] Rebuild (force full image rebuild and start)
echo   [5] Logs    (tail backend logs)
echo   [6] Status  (show running containers)
echo   [7] Start with AI assistant and pull the Ollama model
echo   [8] Exit
echo.
set /p CHOICE="Enter choice [1-8]: "

if "%CHOICE%"=="1" goto START
if "%CHOICE%"=="2" goto STOP
if "%CHOICE%"=="3" goto RESTART
if "%CHOICE%"=="4" goto REBUILD
if "%CHOICE%"=="5" goto LOGS
if "%CHOICE%"=="6" goto STATUS
if "%CHOICE%"=="7" goto AI
if "%CHOICE%"=="8" goto END

echo [ERROR] Invalid choice. Please run the script again.
pause
goto END

:: -- Actions ------------------------------------------------------------------

:START
echo.
echo [START] Starting all containers ...
docker compose up -d
goto RUNNING

:STOP
echo.
echo [STOP] Stopping all containers ...
docker compose down
goto END

:RESTART
echo.
echo [RESTART] Stopping containers ...
docker compose down
echo [RESTART] Starting containers ...
docker compose up -d
goto RUNNING

:REBUILD
echo.
echo [REBUILD] Rebuilding images and restarting ...
docker compose down
docker compose up -d --build
goto RUNNING

:LOGS
echo.
echo [LOGS] Tailing backend logs (Ctrl+C to stop) ...
docker compose logs -f backend
goto END

:STATUS
echo.
docker compose ps
goto END

:AI
echo.
set /p MODEL="Enter Ollama model name to pull [default: llama3.2]: "
if "%MODEL%"=="" set MODEL=llama3.2
echo [AI] Starting containers with the AI assistant ...
docker compose --profile ai up -d
echo [AI] Pulling model: %MODEL% (this may take several minutes) ...
docker compose exec ollama ollama pull %MODEL%
goto RUNNING

:RUNNING
echo.
if "%APP_HOST_PORT%"=="" (set PORT=8080) else (set PORT=%APP_HOST_PORT%)
echo App is running at: http://localhost:%PORT%
echo                 or: http://EvaluationNode:%PORT%   (after scripts\add_dns_entry.bat)
goto END

:END
echo.
pause
