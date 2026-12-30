---
title: "Omnissa Horizon 8 and Horizon Client: What's new in 2603, 2606 and 2609"
date: 2026-12-29
url: /2026/12/horizon-8-and-client-whats-new-2026.html
tags:
  - Horizon
  - Omnissa
  - EUC
  - VDI
---

Omnissa has released three Horizon 8 versions in 2026: 2603, 2606 and 2609. As there is a lot of new stuff, this post covers my highlights for the Horizon 8 and the Horizon Client. This includes the removal of PCoIP in the client, the new Horizon Client Next and the beta of the redesigned Horizon Client for Android from November.

**Agenda:**

1. Releases in 2026
2. What's new in Horizon 8 2603
3. What's new in Horizon 8 2606
4. What's new in Horizon 8 2609
5. What's new in Horizon Client
6. Horizon Client Next
7. Horizon Client for Android and the new beta
8. Which version to choose

## Releases in 2026

| Version | Release date | Comment                       |
| ------- | ------------ | ----------------------------- |
| 2603    | April 14     | Extended Service Branch (ESB) |
| 2606    | August 24    |                               |
| 2609    | October 22   |                               |
| 2606.1  | November 26  | OpenJDK security update       |
| 2609.1  | November 26  | OpenJDK security update       |
| 2603.1  | December 3   | OpenJDK security update       |

The .1 releases do not contain any major bug fixes, but they should be installed because of the OpenJDK security updates.

## What's new in Horizon 8 2603

**Blast improvements**

- New Visually Lossless (vGPU) and Forced Lossless modes for CAD or medical imaging workloads
- New system tray icon in the desktop which shows the connection quality and session info. It can be disabled via policy
- Better IP selection for Blast. NICs which are not routable, like internal Hyper-V NICs, are avoided

**Security**

- Only the entitled user who launched the desktop can log in to the session, even if SSO fails. This is configured with the GPO "Restrict Logon To Entitled Horizon Users Only"
- Windows authentication for the Event Database on MS SQL, so no DB credentials need to be stored

**Cloud Pod Architecture**

The order of the next preferred sites can be defined. Before, a random site was used when the preferred site was full.

**Management**

- Workspace ONE UEM management can be enabled for non-persistent desktop pools
- UAG health status and certificate info are visible in the Horizon Console
- SCCM plugin for the Windows OS Optimization Tool

**NVIDIA vGPU**

vGPU versions 16.13, 18.6, 19.4 and 20.0 are supported.

## What's new in Horizon 8 2606

**Security**

- OpenSSL has been upgraded to 3.5, including the Blast Secure Gateway
- Active Directory Web Services (ADWS) is disabled by default on the Connection Server. Check this if you have scripts which rely on it
- True SSO works with any SAML Identity Provider which supports SP-initiated SSO via HTTP POST

**PCoIP is optional**

The PCoIP Secure Gateway is now an optional component of the Connection Server. The Horizon Agent still supports PCoIP for zero clients, but it is not installed by default.

**RDSH and App Volumes**

- The new Isolated App Launch setting starts each published app in its own RDSH session
- App Volumes published apps on demand can be used with manual RDSH farms

If you are using App Volumes published apps on demand, upgrade App Volumes to 2603.2 or later first. With 2603.1 and earlier these apps fail to launch on Horizon 2606 (AVA-28403). More details about the App Volumes releases especially for physical endpoints can be found in my [App Volumes blog post](/2026/10/app-volumes-physical-endpoints-2026.html).

**Nutanix AHV**

- Agent Auto-Upgrade is supported
- The agent in the golden image can be upgraded without changing the hostname

**Horizon Agent for macOS (Limited Availability)**

Physical Macs can be used as remote desktops and can be managed by Workspace ONE UEM.

**Removed features**

Storage Drive Redirection has been removed. Use Client Drive Redirection instead.

## What's new in Horizon 8 2609

**Blast automatic MTU detection**

Blast now detects the maximum packet size between client and agent instead of using a fixed value of 1200 bytes. Up to 1500 bytes are possible. This reduces the overhead and prevents reconnect loops in networks with a smaller MTU. It is enabled by default.

**SAML 2.0 for the Horizon Console**

Admins can log in with an Identity Provider like Entra ID, Okta or PingFederate. A break-glass access is required. From my point of view this is a long awaited feature, as MFA for admin access is a must have.

**Clipboard policy on the client**

Clipboard restrictions can be enforced on the client in addition to the agent. This is turned off by default and gets enabled by a registry setting on the client.

**Horizon Console**

- Column filters replace the Advanced Filter
- Security advisory notifications for Connection Server, UAG and Horizon Agent
- SAML certificates can be monitored and rotated

**Horizon Delegate (Limited Availability)**

An AI agent which performs tasks inside of the Windows desktop of the user. It is used via a chat panel in the Horizon Web Client and enabled per desktop pool. Please note that your own GitHub Copilot Enterprise licenses are required.

**Red Hat OpenShift (Limited Availability)**

Horizon 8 can be deployed on OpenShift including Connection Server, UAG and desktop pools.

## What's new in Horizon Client

**Overview for Windows**

| Version | Release date | Highlights                                                                         |
| ------- | ------------ | ---------------------------------------------------------------------------------- |
| 2603    | April 14     | Shortcut to disconnect a session                                                   |
| 2606    | August 24    | PCoIP removed, Microsoft Teams VDI 2.0, True SSO with 3rd party Identity Providers |
| 2609    | October 22   | Process Manager, selection of Classic or Next, .NET 10                             |
| 2609.1  | November 18  | .NET runtime update                                                                |

**2603: Disconnect shortcut**

Ctrl+Alt+F12 disconnects a session immediately. It is disabled by default and can be enabled with the following setting:

```ini
viewClient.enableSessionDisconnectHotKey
```

**2606: PCoIP has been removed**

Blast is the only protocol in the desktop and mobile clients. Saved PCoIP settings, GPOs and scripts fall back to Blast. But desktop pools which only allow PCoIP are not available anymore for these clients. So check the protocol settings of your pools before you roll out the new client.

**2606: Shorter support for clients**

| Client                             | Up to 2603 | 2606 and later |
| ---------------------------------- | ---------- | -------------- |
| Windows, Mac, iOS, Android, Chrome | 36 months  | 18 months      |
| Linux, Web Client                  | 36 months  | 36 months      |

This means clients need to be updated more often, which is important for the planning of thin clients and managed notebooks.

**2606: Microsoft Teams VDI 2.0**

The new Teams optimization, also known as SlimCore, is generally available with the Windows client.

**2609: Process Manager**

Users can see all active sessions in one place including the health status. They can disconnect or log off a single session and copy the session ID for the helpdesk. It can be found in the More Actions menu or in the system tray and is controlled via GPO.

**2609: More improvements**

- WebRTC m150 for the Microsoft Teams optimization
- Zoom VDI plugin management is integrated into the client
- Multiple smart card certificates on one YubiKey are supported on Windows, Mac and Linux
- Apps can be excluded from screen capture blocking via GPO on Windows and Mac

## Horizon Client Next

Horizon Client Next is the new client for Windows, Mac and Linux with a modern and unified user interface. The features have been extended with every release:

- **2603:** Improved stability and performance, can be selected in the installer
- **2606:** ARM64 support for Windows and Linux, Teams screen sharing and HTML5 Multimedia Redirection
- **2609:** Improved desktop toolbar, more GPO and command line options

Since 2609 the installer offers the choice between Horizon Client Classic and Horizon Client Next. Upgrades keep the type which is already installed.

Please note that Horizon Client Next is still a Tech Preview and not intended for production. Jump lists, URIs and shortcuts may not work. As a workaround `horizon-client-next` can be renamed to `horizon-client`.

The redesigned Horizon Web Client is already generally available with 2609.

## Horizon Client for Android and the new beta

**Beta of the new Horizon Client for Android**

On November 17 Omnissa has published the beta of the redesigned Horizon Client for Android and iOS. So the mobile clients also get the modern design:

- Refreshed branding and new icons
- Cleaner and more modern user interface
- The functionality is the same as before

How to get the beta:

1. **Android:** Log in to the beta portal [beta.omnissa.com](https://beta.omnissa.com) and download the beta from the Horizon Client project
2. **iOS:** Join the beta via Apple TestFlight

As the functionality stays the same, the beta is a good way to prepare user documentation and to give feedback to Omnissa. Do not use it for production.

## Which Horizon 8 version to choose

| Use case                                       | Version      |
| ---------------------------------------------- | ------------ |
| Long Term support                              | 2603.1 (ESB) |
| New features like SAML login and MTU detection | 2609.1       |
| Android                                        | 2609, beta   |

The agents of 2606 and 2609 are also supported with the 2603 ESB Connection Server. So you can keep the Connection Servers on the ESB and only upgrade the agents.

**Check before the upgrade:**

- After upgrading the Connection Server to 2603 or later some users may get "Incorrect username or password" when they log in to the desktop. As a workaround enter the username as DOMAIN\account (HZN-11875)
- Nutanix automated pools or farms on 2512 require that Connection Servers and Agents are both updated to 2603 or later ([KB 6001315](https://kb.omnissa.com/s/article/6001315)). This does not apply to 2512.1
- Do not disable TLS 1.2 if the Event Database is hosted on SQL Server



Personal recommendation would to go for ESB releases, as due to current AI based threat detection rate, patches will be required more often than in the past.



## Links

**Horizon 8 2603 Release Notes**\
<https://docs.omnissa.com/horizon8-rn-V2603/Horizon8-ReleaseNotes>\
**Horizon 8 2606 Release Notes**\
<https://docs.omnissa.com/horizon8-rn-V2606/Horizon8-ReleaseNotes>\
**Horizon 8 2609 Release Notes**\
<https://docs.omnissa.com/horizon8-rn-V2609/Horizon8-ReleaseNotes/>\
**Horizon Client for Windows 2609 Release Notes**\
<https://docs.omnissa.com/horizon-client-windows-RN-V2609/HorizonClientWindows-ReleaseNotes/>\
**Horizon Client for Android 2609 Release Notes**\
<https://docs.omnissa.com/horizon-client-android-rn-V2609/HorizonClientAndroid-ReleaseNotes>\
**Horizon Client Next Release Notes**\
<https://docs.omnissa.com/horizon-client-tech-preview-rn/HorizonClientTechPreview-ReleaseNotes/>\
**Omnissa Beta Portal**\
<https://beta.omnissa.com>
