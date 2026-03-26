3' Veltrix Silent Launcher
' This script runs Veltrix.exe in a completely hidden background process.

Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "Veltrix.exe", 0, False
Set WshShell = Nothing
