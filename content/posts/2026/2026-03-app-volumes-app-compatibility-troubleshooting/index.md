---
title: "App Volumes: Troubleshooting App Compatibility Issues"
date: 2026-03-14
url: /2026/03/app-volumes-app-compatibility-troubleshooting.html
tags:
  - AppVolumes
  - Omnissa
  - Horizon
  - EUC
  - VDI
  - Windows
---

Most applications work fine in an App Volumes package. But some stubborn apps like browsers crash, do not open at all or lose their printer as soon as they are delivered as a package. This post covers the most common scenarios, the reason behind them and how to fix them.

**Agenda:**

1. Before you start
2. Scenario 1: File path virtualization issues
3. Scenario 2: Capture specific drivers
4. Scenario 3: Electron apps do not start on Windows 11 24H2
5. Scenario 4: An app in the golden image breaks when a package is attached
6. Best Practices

## Before you start

Narrow down the issue first:

- **Test without App Volumes:** Install the app locally on a clone of the golden image. If it fails there as well, it is not an App Volumes issue
- **Test with one package only:** Attach the packages one by one. The package which causes the issue is not always the one with the broken app
- **Check the agent version:** Some issues are already fixed in a newer release, see scenario 3

All changes below are made on the golden image. Use a test pool before you roll them out to production.

## Scenario 1: File path virtualization issues

**Symptom:** The app crashes while using it or does not open at all. Firefox is the best known example.

**Root Cause**

During the capture the app is installed in the usual folder:

```text
C:\Program Files
```

When the package is attached to a desktop, the files are located on a mounted volume:

```text
C:\SnapVolumesTemp\MountPoints\{GUID}\SVROOT\Program Files
```

The App Volumes driver (svdriver) redirects each file access to this location. Most apps do not notice it. But a few apps perform an integrity check: they open a file, ask Windows for the real path of it and compare both paths. With App Volumes the paths are different, so the check fails.

To solve this, App Volumes can inject a small dll (svhook) into a process, which returns the expected path. This is not done for every process, only for those which are listed in the registry value **HookInjectionWhitelist**.

**Resolution**

1. Open Regedit on the golden image and browse to:

   ```text
   HKLM\SYSTEM\CurrentControlSet\Services\svdriver\Parameters
   ```

2. Edit the Multi-String value **HookInjectionWhitelist**

3. Add a new line for the process of your app. Do not remove the existing entries:

   ```text
   *\checkpoint.exe||*
   ```

4. If Regedit shows a warning about empty strings, just accept it

5. Reboot, as the change is only active after a restart

6. Run your usual cleanup process, shut down, take a snapshot and test

The same can be done with PowerShell as administrator:

```powershell
$key   = 'HKLM:\SYSTEM\CurrentControlSet\Services\svdriver\Parameters'
$entry = '*\checkpoint.exe||*'

# Keep the existing entries and add the new one only once
$list = @((Get-ItemProperty -Path $key).HookInjectionWhitelist | Where-Object { $_ })
if ($list -notcontains $entry) {
    Set-ItemProperty -Path $key -Name HookInjectionWhitelist -Type MultiString -Value ([string[]]($list + $entry))
}
```

**Syntax of an entry**

An entry has three fields: process path, dll path and command-line arguments. Wildcards are supported in all of them.

| Entry                        | Hook is injected                                 |
| ---------------------------- | ------------------------------------------------ |
| `*\app.exe\|\|*`             | Always, with any argument                        |
| `*\app.exe\|\|`              | Only if the process is started without arguments |
| `*\app.exe\|*\user32.dll\|*` | Only if the process loads user32.dll             |



## Scenario 2: Capture specific drivers

Typically I don't recommend capturing drivers into App Volumes packages. Install them in the golden image instead. Drivers are loaded early and depend on the Windows driver store, while packages are attached later.

If it is required anyway and the driver does not work out of the box, the following options can help with printer drivers.

**Option 1: Print spooler**

**Symptom:** Print jobs to virtual printers like Snagit or RightFax fail or get stuck in the queue as soon as a package is attached.

The Windows print spooler checks file names as well, so it is the same root cause as in scenario 1. Omnissa describes the fix in KB 81246. Add the spooler to the HookInjectionWhitelist and reboot:

```text
*\spoolsv.exe||*
```

**Option 2: Copy driver files to the system volume**

**Symptom:** A printer driver does not work when a package is attached. In the Omnissa Community this was reported for Xerox v4 drivers and solved with the help of the support.

Create the following file on the golden image, or add the lines if it already exists:

```text
%SVAgent%\Config\Custom\snapvol.cfg
```

%SVAgent% is the installation folder of the agent, usually C:\Program Files (x86)\CloudVolumes\Agent. The Custom folder may need to be created first.

```ini
reverse_replicate_file=*\Constraints.js

```

With this keyword the agent copies the file from the package to the system volume before it is accessed. So the driver finds a real file instead of a redirected one. The file names depend on the driver, so check which files your driver uses.

**Important:** Omnissa lists reverse_replicate_file as an internal rule and does not support changes to it. Open a support request before using it in production.

If neither option helps, check if the vendor offers a v3 or universal driver. This was the workaround of another user in the same thread.

## Scenario 3: Electron apps do not start on Windows 11 24H2

**Symptom:** After the upgrade to Windows 11 24H2 some packages do not start anymore, without any error message. The same package works on 23H2. Apps based on Electron and Python are affected.

**Root Cause**

Windows 11 24H2 contains a new API (GetFileInformationByName), which bypasses the file system filter of App Volumes. The app asks for a file in the package and gets "file not found" as a result.

**Resolution**

Update the App Volumes Agent to **2506 or later**. The issue is listed as resolved in the release notes (AVA-26299).

If an update is not possible yet, the support provided this workaround for the snapvol.cfg. It is required on both the packaging VM and the golden image, and the app needs to be captured again:

```ini
reverse_replicate_file=*\app.asar
```

It does not help for every app, as a user reported that Visual Studio Code still failed. So the agent update is the better way. Remove the line again after the update.

## Scenario 4: An app in the golden image breaks when a package is attached

**Symptom:** A locally installed app works, until any package is attached.

In this case the app does not need App Volumes at all, so it can be excluded in the custom snapvol.cfg:

```ini
exclude_path=\Program Files\MyApp
exclude_registry=\REGISTRY\MACHINE\SOFTWARE\MyApp
exclude_process_name=MyApp.exe
```

| Keyword              | Effect                                                                 |
| -------------------- | ---------------------------------------------------------------------- |
| exclude_path         | Files in this path are only read from and written to the base image    |
| exclude_registry     | Same for registry keys and values                                      |
| exclude_process_name | The process only sees the base image. Child processes are not included |

- The path is a prefix. \Program Files\MyApp also excludes \Program Files\MyApp2
- Custom rules are added to the default rules. Do not edit the file in Config\Default
- Never exclude the path of an app which is delivered as a package, otherwise it is not visible anymore

Unlike reverse_replicate_file, these keywords are documented for custom rules.

## **Best Practices**

| Symptom                                               | Fix                                       | Location    |
| ----------------------------------------------------- | ----------------------------------------- | ----------- |
| Packaged app crashes or does not open                 | HookInjectionWhitelist                    | Registry    |
| Print jobs to virtual printers get stuck              | HookInjectionWhitelist for spoolsv.exe    | Registry    |
| v4 printer driver does not work                       | Golden image, else reverse_replicate_file | snapvol.cfg |
| Electron or Python app does not start on 24H2         | Agent 2506 or later                       | Agent       |
| App in the golden image breaks with attached packages | exclude_path, exclude_process_name        | snapvol.cfg |

If nothing helps, the app may not be a good candidate for App Volumes and it makes more sense to install it into the Master / golden image.

## Links

**App Volumes 2512: Configuration of svdriver**\
<https://docs.omnissa.com/AppVolumesAdminGuide-V2512/Configurationofsvdriver>\
**App Volumes 2512: Policy Files (snapvol.cfg)**\
<https://docs.omnissa.com/AppVolumesAdminGuide-V2512/PolicyFilessnapvol.cfginAppVolumes>\
**App Volumes 2506 Release Notes**\
<https://docs.omnissa.com/AppVolumesReleaseNotes-V2506/AppVolumes-ReleaseNotes>\
**Omnissa KB 81246: Snagit and RightFax printers**\
<https://kb.omnissa.com/s/article/81246>\
**Omnissa Community: Xerox print driver not working when an app is attached**\
<https://community.omnissa.com/forums/topic/238-xerox-print-driver-not-working-when-an-app-is-attached/>\
**Omnissa Community: Packaging issue on Windows 11 24H2**\
<https://community.omnissa.com/forums/topic/70229-app-volumes-packaging-issue-post-upgrade/>\
