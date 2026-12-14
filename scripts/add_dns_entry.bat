@echo off
:: Maps the hostname "EvaluationNode" to this machine in the Windows hosts file,
:: so the app opens at http://EvaluationNode:8080 (Docker) or :4200 (dev).
:: Needs administrator rights; re-launches itself elevated if needed.

set "HOSTNAME=EvaluationNode"
set "IP=127.0.0.1"
set "HOSTS=%SystemRoot%\System32\drivers\etc\hosts"

net session >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Requesting administrator rights ...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

findstr /R /I /C:"[ 	]%HOSTNAME%$" /C:"[ 	]%HOSTNAME%[ 	]" "%HOSTS%" >nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] %HOSTNAME% is already in the hosts file.
) else (
    >>"%HOSTS%" echo.
    >>"%HOSTS%" echo %IP%	%HOSTNAME%
    echo [OK] Added: %IP%  %HOSTNAME%
)

ipconfig /flushdns >nul
echo [OK] DNS cache flushed. Open http://%HOSTNAME%:8080
echo.
pause
