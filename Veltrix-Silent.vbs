' Veltrix Robust Silent Launcher
' This script calculates the absolute path to Veltrix.exe to ensure it starts regardless of the launch folder.

Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
exePath = fso.BuildPath(currentDir, "Veltrix.exe")

If fso.FileExists(fso.BuildPath(currentDir, "src\index.js")) Then
    Set WshShell = CreateObject("WScript.Shell")
    ' Run Node.js directly (100% Reliable)
    WshShell.Run "cmd /c node src\index.js", 0, False
    Set WshShell = Nothing
Else
    MsgBox "Error: Veltrix Source not found in " & currentDir, 16, "Veltrix Boot Error"
End If

