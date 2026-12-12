Unicode True
!include "MUI2.nsh"
!include "LogicLib.nsh"

Name "流痕"
OutFile "/home/hatch/workspace/your_files/liuhen/Liuhen-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Liuhen"
InstallDirRegKey HKCU "Software\Liuhen" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "流痕 1.0.0"
ShowInstDetails show
ShowUninstDetails show

VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Liuhen"
VIAddVersionKey "FileDescription" "Liuhen Setup"
VIAddVersionKey "FileVersion" "1.0.0.0"
VIAddVersionKey "ProductVersion" "1.0.0.0"
VIAddVersionKey "CompanyName" "jma65151-sketch"

!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Liuhen.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动流痕"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Function .onInit
  SetShellVarContext current
FunctionEnd

Section "Install" SecMain
  SetShellVarContext current
  ; Close a running instance so files can be overwritten on reinstall/upgrade.
  nsExec::ExecToLog 'taskkill /IM Liuhen.exe /F'
  Sleep 500

  SetOutPath "$INSTDIR"
  File /r "/home/hatch/workspace/win-build-liuhen/out/Liuhen-win32-x64\*"

  WriteRegStr HKCU "Software\Liuhen" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateDirectory "$SMPROGRAMS\Liuhen"
  CreateShortcut "$SMPROGRAMS\Liuhen\流痕.lnk" "$INSTDIR\Liuhen.exe" "" "$INSTDIR\Liuhen.exe" 0
  CreateShortcut "$SMPROGRAMS\Liuhen\Uninstall Liuhen.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\流痕.lnk" "$INSTDIR\Liuhen.exe" "" "$INSTDIR\Liuhen.exe" 0

  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "DisplayName" "流痕"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "DisplayVersion" "1.0.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "Publisher" "jma65151-sketch"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "DisplayIcon" "$INSTDIR\Liuhen.exe"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "NoRepair" 1
  ; Approx installed size in KB (Electron payload ~358 MB).
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen" "EstimatedSize" 366304
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  nsExec::ExecToLog 'taskkill /IM Liuhen.exe /F'
  Sleep 500
  Delete "$SMPROGRAMS\Liuhen\流痕.lnk"
  Delete "$SMPROGRAMS\Liuhen\Uninstall Liuhen.lnk"
  RMDir "$SMPROGRAMS\Liuhen"
  Delete "$DESKTOP\流痕.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Liuhen"
  DeleteRegKey HKCU "Software\Liuhen"
SectionEnd
