---
title: "Omnissa Dynamic Environment Manager (DEM): What's new in 2603, 2606 and 2609"
date: 2026-11-14
url: /2026/11/dem-whats-new-2026.html
tags:
  - DEM
  - Dynamic Environment Manager
  - Omnissa
  - Horizon
  - EUC
  - VDI
---

Omnissa has released three Dynamic Environment Manager (DEM) versions in 2026: 2603, 2606 and 2609. Most of the new features help admins in the daily work with the DEM Management Console. This post covers what's new in each release, the known issue with the new Microsoft Teams and which version to choose.

**Agenda:**

1. Releases in 2026
2. What's new in DEM 2603
3. What's new in DEM 2606
4. What's new in DEM 2609
5. Known issues
6. Which version to choose
7. Upgrade order

## Releases in 2026

| Version | Release date | Build        | Comment                       |
| ------- | ------------ | ------------ | ----------------------------- |
| 2603    | April 14     | 10.19.0.2389 | Extended Service Branch (ESB) |
| 2606    | July 30      | 10.20.0.2448 |                               |
| 2609    | October 22   | 10.21.0.2550 | All components updated        |

In 2603 and 2606 only the main components have been updated. Application Profiler, Helpdesk Support Tool and SyncTool got their update with 2609.

## What's new in DEM 2603

**Next available drive letter**

If the drive letter of a drive mapping is already in use, DEM can now take the next free one. The setting "If drive letter is in use" has three options:

| Option                     | Result                                     |
| -------------------------- | ------------------------------------------ |
| Override existing mapping  | Existing mapping is replaced (default)     |
| Skip mapping               | Drive is not mapped                        |
| Use next available letter  | Drive is mapped to the next free letter    |

Please note that "Use next available letter" disables Run once and enables Undo at logoff. It cannot be used with Z:, as there is no letter left after it.

**Search in the version history**

Configuration changes can now be searched in one central place. The Search dialog has a new Version History tab, where the results can be filtered by user and date range. A double-click on the result compares the versions. This is helpful if something stopped working and you want to know who changed what.

The tab is only visible if Version History is activated in the Configure dialog.

**Multi-select delete**

Multiple configuration items can be deleted at once. In 2603 this works on all tabs except Personalization.

**Environment variable for the log file**

The new variable contains the full path of the FlexEngine log file, so it can be used in scripts and logon tasks:

```text
%UEMLogFile%
```

## What's new in DEM 2606

**User Name condition**

Settings can be assigned to a specific Active Directory user. The user is checked by SAM Account Name or User Principal Name. This is useful for testing a new setting with a single user, without creating an AD group first.

**Self-Support Tool only shows matching shortcuts**

By default users see all auto-start shortcuts in the Self-Support Tool, even if the conditions are not met. This can now be limited with the GPO "Allow managing auto-start shortcuts" and the checkbox "Limit to matching shortcuts".

**Multi-select delete for Personalization**

Multi-select delete now also works for personalization configuration files. To prevent accidents there is a new Delete Limit, which defines how many files can be deleted in one operation:

| Delete Limit | Value |
| ------------ | ----- |
| Default      | 50    |
| Minimum      | 2     |
| Maximum      | 1000  |

Both settings can be found in the Configure dialog under Additional Features.

**Important fixes**

- Run once did not work for user environment settings in silo-based non-DirectFlex config files, so the setting was applied every time (DEM-902)
- The same issue occurred with non-DirectFlex config files when SyncTool was used (DEM-1175)

## What's new in DEM 2609

**Validate Built-in Settings**

DEM scans all personalization configuration files and lists the ones which use outdated Windows Common Settings or Application Templates. This is especially useful for environments which have been upgraded over many years.

1. Open the Personalization tab in the DEM Management Console
2. Click Validate Built-in Settings in the ribbon
3. Review the list of outdated files
4. Click Upgrade all and confirm with Yes

All listed files are upgraded in one step. The documentation does not mention an automatic backup, so create a copy of the configuration share before. Afterwards compare the old and new version of a file using the version history.

**Read-only access to the Management Console**

The GPO "Lock down access to Omnissa DEM Management Console" now supports read-only access. So the helpdesk can check the configuration without being able to change it. Each area can be set to one of these levels:

| Access level           | Result                                                                   |
| ---------------------- | ------------------------------------------------------------------------ |
| Hide access            | Area is not visible (default if the policy is enabled)                   |
| Allow read-only access | Area is visible, changes cannot be saved                                 |
| Allow full access      | Area can be edited                                                       |

Read-only is not available for Import and Manage Templates. The policy only covers the console, so the share and NTFS permissions of the configuration share still need to be configured separately.

**SyncTool on Windows Server**

The DEM SyncTool can be installed on a Server OS. The installer still blocks it by default, so the following parameter is required:

```powershell
msiexec.exe /i "Omnissa DEM SyncTool 2609 10.21 x64.msi" ALLOW_SERVER_INSTALL=1
```

DEM needs to be installed on the same machine and SyncTool has to use the same folder as FlexEngine.

**32-bit installer will be removed**

Omnissa has announced that the 32-bit installer will be removed from the download in an upcoming release. After that it is only available via Omnissa Support.

## Known issues

**New Microsoft Teams does not trigger DirectFlex**

This affects all three versions. The new Teams is started by the AppInfo service, which does not trigger DirectFlex by default (DEM-188). The same applies to COM objects which are hosted by a DirectFlex enabled executable (DEM-724). As a workaround set the REG_DWORD `DirectFlex`:

| Value | Enables DirectFlex for         |
| ----- | ------------------------------ |
| 1     | COM objects (DEM-724)          |
| 2     | New Microsoft Teams (DEM-188)  |
| 3     | Both                           |

The registry key depends on how DEM is configured:

```text
Group Policy: HKLM\SOFTWARE\Immidio\Flex Profiles
NoAD:         HKLM\SOFTWARE\Omnissa\DEM\Agent\Configuration
```

**Run once in 2603**

DEM-902 is listed as a known issue in 2603 without a workaround. It is fixed in 2606. So check this if you use the ESB with silo-based config files.

## Which version to choose

| Use case                                                | Version    | General support ends |
| ------------------------------------------------------- | ---------- | -------------------- |
| Long Term support                                       | 2603 (ESB) | April 2029           |
| Read-only console access, validation of config files    | 2609       | October 2028         |

General support for 2606 ends in July 2028. As 2609 is newer and supported longer, there is no real reason to go for 2606 anymore.

If your Horizon environment is on the 2603 ESB, I would also stay on DEM 2603, as long as you are not affected by DEM-902. More details about the Horizon releases can be found in my [Horizon 8 blog post](/2026/12/horizon-8-and-client-whats-new-2026.html).

## Upgrade order

Upgrade the components in this order:

1. FlexEngine in the golden images and on all other devices
2. DEM Management Console
3. ADMX templates in the Central Store

The order is important, as a newer console can create settings which an older FlexEngine does not know yet. Do not forget the ADMX templates, as new policy options like the read-only access are part of them.

## Links

**DEM 2603 Release Notes**\
<https://docs.omnissa.com/DEMReleaseNotes-V2603/dynamic-environment-manager-release-notes/>\
**DEM 2606 Release Notes**\
<https://docs.omnissa.com/DEMReleaseNotes-V2606/dynamic-environment-manager-release-notes/>\
**DEM 2609 Release Notes**\
<https://docs.omnissa.com/DEMReleaseNotes-V2609/dynamic-environment-manager-release-notes/>\
**DEM 2609: Validate Built-in Settings**\
<https://docs.omnissa.com/DEMAdminGuide-V2609/UpgradeAllPersonalizationSettings/>\
**DEM 2609: Lock Down Access to the Management Console**\
<https://docs.omnissa.com/DEMAdminGuide-V2609/LockDownAccesstotheManagementConsole/>\
**DEM 2609: Install SyncTool**\
<https://docs.omnissa.com/DEMSyncToolAdmin-V2609/InstallSyncToolManually/>\
**Upgrade Dynamic Environment Manager**\
<https://docs.omnissa.com/DEMInstallConfigGuide-V2503/UpgradeDynamicEnvironmentManager>\
**Omnissa Product Lifecycle Matrix**\
<https://docs.omnissa.com/Product-Lifecycle-Matrix/lifecyclematrix>
