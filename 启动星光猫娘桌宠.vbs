Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
BaseDir = FSO.GetParentFolderName(WScript.ScriptFullName)

' Try local venv first, then system pythonw on PATH
PythonW = BaseDir & "\.venv\Scripts\pythonw.exe"
If Not FSO.FileExists(PythonW) Then
  PythonW = "pythonw.exe"
End If

On Error Resume Next
WshShell.Run """" & PythonW & """ """ & BaseDir & "\desktop_pet.py""", 0, False
If Err.Number <> 0 Then
  MsgBox "Failed to launch desktop_pet.py. Please ensure Python 3.10+ and PySide6 are installed (pip install -r requirements.txt).", 16, "Starlight Catgirl Live2D"
End If
