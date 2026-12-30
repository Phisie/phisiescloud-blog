---
title: "App Volumes for Physical EndPoints: What's new in 2603, 2606 and 2609"
date: 2026-10-29
url: /2026/10/app-volumes-physical-endpoints-2026.html
tags:
  - AppVolumes
  - Omnissa
  - EUC
  - VDI
  - Windows
---

App Volumes for Physical EndPoints completes the App Management vision, as App Volumes can be used company wide for all Windows devices. Since my [first blog post](/2025/09/omnissa-app-volumes-for-physical.html) in September 2025 a lot has happened: App Volumes Manager support for physical endpoints is generally available since 2512 and three more releases followed in 2026. This post covers the basics, the updates in 2603, 2606 and 2609 and which version to choose.

**Agenda:**

1. App Volumes for Physical EndPoints basics
2. One package for VDI and physical endpoints
3. Requirements for App Volumes Manager
4. Releases in 2026
5. What's new in 2603
6. What's new in 2606
7. What's new in 2609
8. Which version to choose

## App Volumes for Physical EndPoints basics

- Packages can be converted from vmdk or vhd to a msi file
  - Silent install parameters supported
- Works with and without App Volumes Manager
- Packages are identified as locally installed apps
- Installed container files are present in the local filesystem
  - vhd format in ProgramData

![App Volumes containers on a physical Windows endpoint](app-volumes-physical-container-stack.png)

The App Volumes Agent and its driver are installed on top of Windows. Each app stays in its own container, while classic msi installations can still be used next to it.

## One package for VDI and physical endpoints

App Volumes can be used for VDI and physical endpoints by using the same packages. So an app needs to be captured only once.

![App Volumes, Workspace ONE UEM and DEM for physical endpoints and VDI](app-volumes-physical-and-vdi.png)

|                          | Notebooks / Desktop PCs   | VDI         |
| ------------------------ | ------------------------- | ----------- |
| Apps                     | App Volumes               | App Volumes |
| Policies and environment | Workspace ONE UEM and DEM | DEM         |

## Requirements for App Volumes Manager

Without App Volumes Manager the msi packages can be rolled out standalone. If you want to use markers, rollback and version control for physical endpoints as well, check the following points first. They are listed in the 2512 release notes:

- **License:** Omnissa Apps Essentials is required for the advanced lifecycle features on physical endpoints
- **Machine Manager:** VHD In-Guest is required for VHD + MSI packages and Local Copy mode
- **Existing vCenter based instances** cannot be changed to VHD In-Guest. A new App Volumes Manager instance is required

The last point is important for existing Horizon environments on vSphere, so plan the second instance in your design.

In **Local Copy mode** the agent stores the package on the device instead of attaching it from a file share.

## Releases in 2026

| Version | Release date | Build      |
| ------- | ------------ | ---------- |
| 2603    | April 14     | 4.21.0.139 |
| 2603.1  | May 25       | 4.21.1.140 |
| 2603.2  | June 15      | 4.21.2.158 |
| 2606    | July 30      | 4.22.0.161 |
| 2606.1  | October 22   | 4.22.1.169 |
| 2609    | October 22   | 4.23.0.171 |
| 2609.2  | December 4   | 4.23.2.175 |
| 2603.5  | December 10  | 4.21.5.178 |

The following sections only cover the changes which are relevant for App Volumes for Physical endpoints.

## What's new in 2603

**VMDK to VHD conversion**

Packages can be converted automatically from vmdk to vhd. VHD is now the preferred format, vmdk is still supported. This helps to bring existing VDI packages to physical endpoints.

**Application Relationships**

Dependencies, conflicts and the precedence between apps can be defined.

**In-session updates**

Apps can be updated without logoff or restart, on virtual and physical Windows devices.

**On Demand as default**

New packages use On Demand delivery instead of Classic. Check this setting if your processes rely on Classic.

**Important fixes**

- 2603.2: Capturing in msi format did not create a msi file (AVA-28262)
- 2603.2: Computer based assignments were not attached if the access mode of the agent was not detected (AVM-46677)

## What's new in 2606

**Download progress for Local Copy**

Users see a Windows dialog with the download progress and can pause, resume or cancel it.

**User feedback for Local Copy**

Users can rate an app with thumbs up or down and add a comment. This is useful for pilot groups before a package is rolled out to everyone.

**Custom lifecycle stages**

Own stages can be added, for example an approval between testing and publishing.

**CVE Reporting (Technical Preview)**

Packages are mapped to known vulnerabilities including their severity.

**Important fixes**

- 2606: Apps were only downloaded after a reboot when an endpoint synchronized for the first time (AVA-28172)
- 2606.1: Desktop shortcuts of Classic apps were missing until a manual refresh (AVA-29398)

## What's new in 2609

**Pre-Delivery Validation**

From my point of view this is the most important update for physical endpoints. Disk space, bandwidth and network reliability are checked before a package is delivered. Admins define thresholds which can block the delivery and users get a hint how to solve the problem. This is not a big topic in a datacenter, but it is for notebooks in a home office.

**App status via command line**

A new agent command shows the state of each app like Entitled, In Progress, Attached or Failed. The output is available as text or JSON, so it can be used in scripts.

**Multiple Markers**

Own markers can be used in addition to CURRENT, including a priority.

**Package Report Editor**

Files, folders and registry entries of a captured package can be edited before the deployment.

**Important fixes**

- 2609: Local Copy failed with SSL validation and the default certificate (AVM-46816)
- 2609: EnforceSSLCertificate was bypassed after the first failed attempt (AVA-29431)

## Which version to choose

| Use case                           | Version |
| ---------------------------------- | ------- |
| Long Term support                  | 2603.5  |
| Physical endpoints with Local Copy | 2609.2  |

General support for 2603 ends in April 2029, for 2606 in July 2028 and for 2609 in October 2028.

**Windows 11 25H2:** With KB5132061 installed, the agent cannot reach App Volumes Manager because of NTLM signing (AVA-29837). This is fixed in 2603.5 and 2609.2. The fix is not listed in the release notes of 2606.1, so I recommend skipping 2606 for these devices.

2603.5 and 2609.2 also fix hanging logoffs caused by the Print Spooler or the Start menu (AVA-29768).



**Update 14.12.2026**

Added Horizon Releases from November and December 2026

## Links

**App Volumes 2603.x Release Notes**\
<https://docs.omnissa.com/AppVolumesReleaseNotes-V2603.x/AppVolumes-ReleaseNotes>\
**App Volumes 2606 Release Notes**\
<https://docs.omnissa.com/AppVolumesReleaseNotes-V2606/AppVolumes-ReleaseNotes>\
**App Volumes 2609.x Release Notes**\
<https://docs.omnissa.com/AppVolumesReleaseNotes-V2609.x/AppVolumes-ReleaseNotes/>\
**App Volumes 2512 Release Notes**\
<https://docs.omnissa.com/AppVolumesReleaseNotes-V2512/AppVolumes-ReleaseNotes>\
**Omnissa Product Lifecycle Matrix**\
<https://docs.omnissa.com/Product-Lifecycle-Matrix/lifecyclematrix>
