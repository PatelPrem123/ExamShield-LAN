@echo off
title ExamShield LAN - Dev Test Runner
cd /d "%~dp0teacher-server-app"
echo Running all ExamShield LAN test suites...
call npm run test:all
echo.
pause
