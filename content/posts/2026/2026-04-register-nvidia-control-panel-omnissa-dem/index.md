---
title: "Register the NVIDIA Control Panel using Omnissa Dynamic Environment Manager (DEM)"
date: 2026-04-20
url: /2026/04/register-nvidia-control-panel-omnissa-dem.html
tags:
  - NVIDIA
  - vGPU
  - Omnissa
  - DEM
  - Dynamic Environment Manager
  - Horizon
  - EUC
  - VDI
---

The NVIDIA Control Panel is installed in the golden image, but users cannot open it on their virtual desktop. NVIDIA still lists the missing Control Panel as an open issue in the vGPU 20.0 documentation, for example for instant clones and roaming profiles. This post shows how to register the Control Panel at logon using Omnissa DEM, and how to do the same with a GPO.

![NVIDIA Control Panel entry in the Windows Start menu](nvidia-control-panel-start-menu.png)

**Agenda:**

1. Symptoms
2. Root Cause
3. Check the golden image
4. Register the Control Panel using DEM
5. Run once or at every logon
6. Limit the task with conditions
7. Alternative: GPO logon script
8. Check the result

## Symptoms

After upgrading Horizon setups from vGPU 16.x to 19 or 20, the NVIDIA Control Panel would not open within the Windows desktop. 

## Root Cause

Modern UI apps need to be registered for each user. The solution is to register the Modern UI component of the Control Panel again at logon.

## Check the golden image

Run the following command as administrator on the golden image:

```powershell
Get-AppxPackage -AllUsers -Name NVIDIACorp.NVIDIAControlPanel | Select-Object Version, InstallLocation
```

- **The app is listed:** Note the InstallLocation, as it is needed for the logon task
- **The app is not listed:** Registering will not work, because the files are missing. Install the Control Panel first, for example with the standalone installer from the NVIDIA Licensing Portal. How to deploy the appx package with DEM is described in my post about [optimizing NVIDIA vGPU on Omnissa Horizon](/2025/03/optimizing-nvidia-vgpu-on-omnissa.html)

## Register the Control Panel using DEM

Open the DEM Management Console and create a new Logon Task in the User Environment tab:

![DEM Logon Task which registers the NVIDIA Control Panel at every logon](dem-logon-task-every-logon.png)

Configure the following command:

```powershell
powershell.exe -Command "Add-AppxPackage -DisableDevelopmentMode -Register 'C:\Program Files\WindowsApps\NVIDIACorp.NVIDIAControlPanel_8.1.964.0_x64__56jybvy8sckqj\AppXManifest.xml'"
```

The path contains the version of the Control Panel, in this example 8.1.964.0. Replace the folder with the InstallLocation of your golden image and **check it after each NVIDIA driver update**. Otherwise the task points to a folder which does not exist anymore.

| Setting            | Value                        | Reason                                       |
| ------------------ | ---------------------------- | -------------------------------------------- |
| Elevated task      | Off                          | The app is registered for the logged on user |
| Run task           | After profile archive import | Required for Run asynchronously              |
| Run asynchronously | On                           | The logon does not wait for the command      |

## Run once or at every logon

![DEM Logon Task with Run once enabled](dem-logon-task-run-once.png)

| Use case                                                                | Run once |
| ----------------------------------------------------------------------- | -------- |
| Fix after a vGPU upgrade, the Control Panel needs to be fixed only once | On       |
| Users switch between pools with different vGPU versions (Test, Prod)    | Off      |
| Registration is lost after logoff, e.g. on floating instant clones      | Off      |

DEM creates a flag file in the profile archive folder of the user when a Run once task has been executed. If this file exists, the task is skipped. So if the Control Panel works at the first logon but not at the next one, disable Run once.

## Limit the task with conditions

The task should only run on desktops with the matching vGPU version. Use the Conditions tab → Horizon Client Property → Pool name to achieve this:

![DEM condition for the Horizon pool name](dem-condition-pool-name.png)

If the same version is used everywhere, a condition which checks for the NVIDIA driver folder is sufficient:

```text
C:\Windows\System32\drivers\NVIDIA Corporation
```

##

## Check the result

Log on with a user who was affected and open the NVIDIA Control Panel. It should show the driver version and the vGPU profile, here 538.15 and an A16-4Q on a German desktop:

![NVIDIA Control Panel with driver version 538.15 and vGPU profile A16-4Q](nvidia-control-panel-open.png)

If it does not open, run this command in the user session without admin rights:

```powershell
Get-AppxPackage -Name NVIDIACorp.NVIDIAControlPanel
```

No output means that the app is not registered for this user. In this case run the Add-AppxPackage command manually in the same session. Logon tasks run invisibly, so an error message is only shown this way.

## Links

**NVIDIA vGPU 20.0: NVIDIA Control Panel is not available in multiuser environments**\
<https://docs.nvidia.com/vgpu/20.0/known-issues/bug-3999308-nvidia-control-panel-not-available-in-multiuser-environments.html>\
**Omnissa DEM: Configure Logon and Logoff Tasks**\
<https://docs.omnissa.com/DEMAdminGuide-V2603/ConfigureLogonandLogoffTasks>\
