' Rehmat Law Associates — Silent Background Court Sync Launcher
' Starts scripts\court-sync-worker.mjs invisibly (no CMD window) on Windows login.
Option Explicit

Dim shell, fso, scriptDir, rootDir, nodeCmd
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
rootDir = fso.GetParentFolderName(scriptDir)
shell.CurrentDirectory = rootDir

nodeCmd = "node.exe """ & rootDir & "\scripts\court-sync-worker.mjs"""
' 0 = hidden window, False = do not wait
shell.Run nodeCmd, 0, False
