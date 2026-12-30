---
title: "App Volumes: Filter Driver Conflicts with FSLogix and Anti Malware"
date: 2026-02-07
url: /2026/02/app-volumes-filter-driver-altitude.html
tags:
  - AppVolumes
  - Omnissa
  - FSLogix
  - Horizon
  - EUC
  - VDI
  - Windows
---

App Volumes, FSLogix and Anti Malware solutions have one thing in common: all of them use file system filter drivers in Windows. If these drivers are loaded in the wrong order, applications delivered by App Volumes can stop working. The order is defined by the so-called altitude. This post shows how to check the altitude and how to change it for App Volumes.

**Agenda:**

1. Symptoms
2. Root Cause
3. Verify the current altitude
4. Resolution
5. Anti Malware filterdriver considerations
6. Best Practises

## Symptoms

- Applications delivered by App Volumes do not start. Google Chrome and Adobe Creative Cloud are the best known examples
- Capturing an application on the packaging machine fails or the package is incomplete, e.g. the start menu icon is missing
- The issue starts after an update of another agent in the golden image. The App Volumes agent itself was not changed

The issue has been initially reported with FSLogix 2210 hotfix 1 (2.9.8440.42104) and also with 2.9.8884.27471 and is fixed in current releases. But this post should made aware of this general filterdiver behaviour.

## Root Cause

Each minifilter driver has an altitude, which defines its position in the I/O stack. A driver with a higher altitude sees an I/O request first, a driver with a lower altitude sees it later. On the way back the order is reversed.

These are the relevant drivers and the altitudes registered at Microsoft:

| Driver   | Product                      | Altitude |
| -------- | ---------------------------- | -------- |
| WdFilter | Microsoft Defender Antivirus | 328010   |
| frxccd   | FSLogix                      | 306000   |
| frxdrv   | FSLogix                      | 265700   |
| svdriver | App Volumes                  | 136700   |
| frxdrvvt | FSLogix                      | 132700   |

App Volumes (svdriver) and FSLogix (frxdrvvt) are both located in the same group, FSFilter Virtualization (130000 - 139999). Both of them redirect file access. With an altitude of 136700, svdriver is above frxdrvvt and this order causes the conflict.

## Verify the current altitude

The loaded filter drivers can be listed in an elevated command prompt:

```text
fltmc
```

## Resolution

The altitude of svdriver has to be lower than the altitude of frxdrvvt (132700). A value of 132000 works. It can be changed with the following command:

```text
reg add "HKLM\SYSTEM\CurrentControlSet\services\svdriver\Instances\App Volumes Instance" /v Altitude /d "132000" /f
```

1. Create a snapshot of the golden image as a fallback and note the current altitude of svdriver
2. Run the command in an elevated command prompt on the golden image and reboot
3. Verify the new altitude using **fltmc**
4. Create a new snapshot and publish it to a test pool first
5. Apply the same setting to the App Volumes packaging machine

After the reboot, svdriver is listed at 132000 and is now below frxdrvvt at 132700. The screenshot is from a German Windows, "Höhe" is the altitude:

![fltmc output with svdriver at altitude 132000 below frxdrvvt at 132700](fltmc-svdriver-altitude.png)

## What about Anti Malware?

Most Anti Malware drivers are located in the group FSFilter Anti-Virus (320000 - 329998). Microsoft Defender (WdFilter) uses 328010, so it is always above App Volumes, before and after the change.

There are two things to check:

- **Additional drivers:** Some vendors install more than one filter driver, e.g. for sandboxing, and these can be located in the same range as App Volumes. If **fltmc** shows such a driver close to svdriver, the order can be an issue here too. The altitude of svdriver has to be selected based on this output
- **Exclusions:** If the order is fine but logon or application start is slow, check the Anti Malware exclusions for App Volumes. Omnissa has a list in the Tech Zone, see the links below

Do not change the altitude of the Anti Malware driver itself. This can affect the protection of the system.

## **Best Practices**

- An altitude must be unique. If another driver already uses 132000 on your system, select a different free value below 132700
- Check the altitude again after each update of the App Volumes agent, FSLogix or the Anti Malware agent
- It should be noted that this is a workaround. I recommend contacting the Omnissa support before using it in production

To revert the change, set the altitude back to the value before (136700 is the registered value) and reboot.

## Links

**Microsoft: Allocated filter altitudes**\
<https://learn.microsoft.com/en-us/windows-hardware/drivers/ifs/allocated-altitudes>\
**Microsoft Tech Community: FSLogix 2210 hotfix 1 and App Volumes**\
<https://techcommunity.microsoft.com/t5/fslogix/fslogix-2210-hotfix-1-2-9-8440-42104-unable-to-launch-google/m-p/3766872>\
**Omnissa Community: Chrome breaks after an upgrade of FSLogix**\
<https://community.omnissa.com/forums/topic/68421-chrome-deployed-with-appvol-breaks-after-an-upgrade-of-fslogix-in-master-image>\
