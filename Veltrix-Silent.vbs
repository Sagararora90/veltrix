' Veltrix Robust Silent Launcher
' This script calculates the absolute path to Veltrix.exe to ensure it starts regardless of the launch folder.

Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
exePath = fso.BuildPath(currentDir, "Veltrix.exe")

If fso.FileExists(exePath) Then
    Set WshShell = CreateObject("WScript.Shell")
    ' Run with 0 window style (Hidden)
    WshShell.Run """" & exePath & """", 0, False
    Set WshShell = Nothing
Else
    MsgBox "Error: Veltrix.exe not found in " & currentDir, 16, "Veltrix Boot Error"
End If
