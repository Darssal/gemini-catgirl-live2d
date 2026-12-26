import os
import subprocess
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VBS_PATH = os.path.join(BASE_DIR, "启动Gemini猫娘桌宠.vbs")
ICON_PATH = os.path.join(BASE_DIR, "assets", "pet_icon.ico")


def main():
    desktop = os.path.join(os.path.expanduser("~"), "Desktop")
    lnk_path = os.path.join(desktop, "Gemini猫娘桌宠.lnk")
    ps_script = f"""
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut({lnk_path!r})
$sc.TargetPath = 'wscript.exe'
$sc.Arguments = '"{VBS_PATH}"'
$sc.WorkingDirectory = {BASE_DIR!r}
$sc.IconLocation = '{ICON_PATH},0'
$sc.Description = 'Gemini Catgirl Live2D Desktop Pet'
$sc.Save()
"""
    res = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_script],
        capture_output=True,
        text=True,
    )
    if res.returncode == 0:
        print(f"OK! Desktop shortcut created: {lnk_path}")
    else:
        print("Error creating shortcut:", res.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
