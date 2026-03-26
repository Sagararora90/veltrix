@echo off
title Veltrix | Stop All Processes
echo 🛑 STOPPING VELTRIX ENGINE...
taskkill /f /im node.exe
taskkill /f /im Veltrix.exe
echo ✅ All processes stopped.
pause
