---
title: "Configure Workspace ONE UEM Integration with Omnissa Horizon 8"
date: 2026-12-29
url: /2026/12/workspace-one-uem-integration-horizon-8.html
tags:
  - Workspace ONE
  - Horizon
  - Omnissa
  - EUC
  - VDI
  - Windows
---

Physical Windows devices are managed by Workspace ONE UEM, but the virtual desktops next to them often still depend on GPOs and manual work in the golden image. Since Horizon 8 2512 virtual desktops can be enrolled into Workspace ONE UEM directly from the Horizon Console, and since 2603 this also works for non-persistent desktops. This post shows how to configure the integration using Workspace ONE UEM SaaS and an on-premises Horizon 8 environment.

**Agenda:**

1. How the integration works
2. Requirements
3. Prepare Workspace ONE UEM
4. Install Intelligent Hub in the golden image
5. Add the Workspace ONE UEM server in Horizon
6. Enable UEM for the desktop pool
7. Check the result
8. Day 2 operations
9. Troubleshooting

## How the integration works

1. Intelligent Hub is installed in the golden image, but it is not enrolled
2. The desktop pool contains the enrollment settings: server URL, organization group and a staging account
3. New virtual desktops get these settings from Horizon and wait for the first logon
4. When a user logs on, the enrollment is completed and Intelligent Hub assigns the device from the staging account to this user

So neither the user nor the admin needs to enroll a desktop manually.

## Requirements

**Horizon 8 version**

| Horizon 8 version | Persistent desktops | Non-persistent desktops |
| ----------------- | ------------------- | ----------------------- |
| 2506 and earlier  | Scheduled task only | Scheduled task only     |
| 2512              | Yes                 | No                      |
| 2603 and later    | Yes                 | Yes                     |

The scheduled task for older versions contains the password of the staging account in plain text. So upgrade Horizon first if possible. If not, the command can be found in the Tech Zone guide linked below.

**Further requirements**

- Horizon Agent 2512 or later
- Intelligent Hub 25.06.1 or later
- Single-session desktop pool with instant clones or full clones. Manual pools are supported as well
- Horizon 8 and Workspace ONE UEM use the same Active Directory domain. For UEM SaaS the AirWatch Cloud Connector is required to connect the on-premises domain

Please note that only newly created VMs are enrolled. Existing VMs need to be enrolled in another way, for example via command line.

**Network**

The virtual desktops connect to UEM SaaS themselves, so check the firewall and proxy rules of your VDI networks:

| Destination              | Port   | Purpose                                      |
| ------------------------ | ------ | -------------------------------------------- |
| `ds<number>.awmdm.com`   | 443    | Device services, enrollment                  |
| `awcm<number>.awmdm.com` | 443    | AirWatch Cloud Messaging, real-time commands |
| `cdn<number>.awmdm.com`  | 443    | Download of apps                             |
| `*.wns.windows.com`      | 80/443 | Windows push notifications                   |

## Prepare Workspace ONE UEM

**Create an organization group**

Create a separate organization group (OG) for the virtual desktops, so that settings for VDI do not affect physical devices. Go to Groups & Settings → Groups → OG Details → Add Child Organization Group:

| Setting  | Value       | Comment                       |
| -------- | ----------- | ----------------------------- |
| Name     | Horizon-VDI | Display name in the console   |
| Group ID | HorizonVDI  | **Required later in Horizon** |
| Type     | Container   |                               |

![Workspace ONE UEM organization group for Horizon virtual desktops](uem-organization-group.png)


If you are using persistent and non-persistent desktops, create one OG for each. This makes the cleanup of old device records easier, see Day 2 operations.

Check the selected OG in the top left corner before you continue. All following settings need to be configured in the new OG.

**Create a tag and a smart group**

1. Create a tag like Horizon-VDI in Groups & Settings → All Settings → Devices & Users → Advanced → Tags. It is used for filters and reports
2. Create a smart group in Groups & Settings → Groups → Assignment Groups → Add Smart Group. Use the Windows version and the model type Windows - Desktop as criteria

Create one smart group for each Windows version instead of one for all virtual desktops, because the templates for baselines depend on the Windows version.

![Smart group for Windows 11 virtual desktops](uem-smart-group.png)


**Create the staging account**

The staging account enrolls the virtual desktops before a user is known. A new child OG does not contain one, so it needs to be created in Accounts → Users → Add → Add User. A basic user is sufficient. If you prefer a directory user, use a service account.

Configure the following settings in the Advanced tab → Staging:

| Setting               | Value             |
| --------------------- | ----------------- |
| Enable Device Staging | Enabled           |
| Single User Devices   | Enabled, Standard |
| Multi User Devices    | Disabled          |

Device staging is disabled by default. If you forget it, the enrollment will fail later.


![Staging settings of the Workspace ONE UEM staging account]
(uem-staging-account.png)

**Disable the enrollment prompts**

Without these changes users of non-persistent desktops see the same prompts at every logon. Both settings are located in Groups & Settings → All Settings → Devices & Users. Set them to Override first:

| Path                                                     | Setting                                      | Value    |
| -------------------------------------------------------- | -------------------------------------------- | -------- |
| General → Enrollment → Optional Prompt → Windows         | Enable Post-Enrollment Onboarding Experience | Disabled |
| Microsoft → Windows → Intelligent Hub Settings → Privacy | Collect Analytics                            | Disabled |



**Keep Managed Resources**

If a golden image is managed by UEM, it needs to be unenrolled before it is published. By default this can also remove apps and policies. Create a profile in Resources → Profiles & Baselines → Profiles → Add → Windows → Desktop → Device Profile → Managed Resources and keep all four resources: Applications, Profiles, Baselines and Intelligent Hub.

This profile is only necessary if you deploy apps to the golden image using UEM. Windows Server (for RDSH Desktops / Apps) has its own profile with different defaults.

## Install Intelligent Hub in the golden image

Download AirwatchAgent.msi from [getwsone.com](https://getwsone.com).  Run the following special command in a cmd /Terminal as a administrator on the golden image instead:

```shell
msiexec.exe /i "C:\Temp\AirwatchAgent.msi" /qn DEFERENROLLMENT=Y PROVISIONHUB=Y
```

| Parameter         | Reason                                                   |
| ----------------- | -------------------------------------------------------- |
| DEFERENROLLMENT=Y | The enrollment waits until a user logs on                |
| PROVISIONHUB=Y    | Intelligent Hub survives the customization of the clones |



The Intelligent Hub icon is now displayed in the system tray. Do not enroll the golden image here. Shut down the VM and create a snapshot.

## Add the Workspace ONE UEM server in Horizon

Open the Horizon Console and go to Settings → Servers → Workspace ONE UEM → Add:

| Setting                 | Value                      | Comment                                     |
| ----------------------- | -------------------------- | ------------------------------------------- |
| Name                    | UEM-VDI                    | Display name in Horizon                     |
| UEM Device Services URL | `https://ds1234.awmdm.com` | **Not** the URL of the UEM console (cn1234) |
| Organization Group      | HorizonVDI                 | Group ID, **not** the name of the OG        |
| Staging Username        | -				           | Staging account from UEM                    |
| Password                |                            | Password of the staging account             |

For UEM SaaS take the URL of your UEM console and replace cn with ds. The number stays the same.


## Enable UEM for the desktop pool

**New desktop pool**

1. Go to Inventory → Desktops → Add and configure the pool as usual
2. Select the snapshot of the golden image which contains Intelligent Hub
3. Enable **Manage with UEM** in the UEM Enrollment section
4. Choose Select Existing and select the UEM server from the previous step
5. Finish the wizard and entitle a test user

With Add New a UEM server can also be created directly in the wizard. It is then saved in Settings → Servers as well.

![Manage with UEM in the Horizon desktop pool settings](horizon-pool-uem-enrollment.png)


**Existing desktop pool**

Edit the pool and open the UEM Enrollment tab. The setting only applies to newly created VMs. For instant clones I recommend changing the setting first and then pushing the new golden image, so that all desktops are recreated with Intelligent Hub and the enrollment settings.

## Check the result

**Before the first logon**

The summary of the desktop pool shows UEM Managed: Yes. The machines of the pool show NotStarted or Cached. This is expected, as the enrollment is waiting for a user.

**After the first logon**

1. Log on to the desktop with a test user using Horizon Client
2. Open Intelligent Hub in the system tray. After a few minutes the device should be shown as enrolled
3. Open Devices in the UEM console. The User column needs to show the test user and not the staging account
4. Open the device details and check the organization group and the smart group

## Day 2 operations

**Clean up old device records**

Floating instant clones are deleted at logoff, but their device records stay in UEM. Omnissa Intelligence can clean them up with a Freestyle workflow. Tech Zone shows an example which runs once a week and deletes all devices in the OG for floating desktops which have been inactive for seven days. That is why a separate OG for non-persistent desktops is useful.

**UEM or GPO**

Never configure the same setting in UEM and in a GPO, for example the restart behavior of Windows Update. This leads to unpredictable results.

For non-persistent desktops some computer settings still need to be configured via GPO, for example the DEM configuration share. UEM profiles are applied too late for them.

**Baselines**

Test baselines with a pilot group first. Settings like the screen lock timeout can conflict with the session settings of Horizon.

**Apps**

From my point of view apps for non-persistent desktops should be part of the golden image or delivered with App Volumes. Otherwise they need to be installed again after each logon. For persistent desktops UEM can be used in the same way as for physical devices. More details about using one package for both can be found in my [App Volumes blog post](/2026/10/app-volumes-physical-endpoints-2026.html).

**Golden image updates**

The automated update of golden images using UEM will be available for Horizon Cloud first, Horizon 8 will follow later. Until then use the push image function in the Horizon Console as usual.

## Troubleshooting

| Symptom                                             | Check                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Enrollment does not start or fails without an error | Device services URL (ds) used instead of the console URL (cn)?                             |
|                                                     | Group ID used instead of the name of the OG?                                               |
|                                                     | Device staging enabled for the staging account?                                            |
|                                                     | Is the ds URL reachable from the virtual desktop?                                          |
| Machines stay on NotStarted or Cached               | Has a user already logged on?                                                              |
| Device is still assigned to the staging account     | Wait a few minutes and refresh the UEM console. Then check if the user is available in UEM |
| Existing desktops are not enrolled                  | Only new VMs are enrolled, recreate the desktops                                           |
| UEM cannot be enabled for a floating pool           | Horizon 8 2603 or later is required                                                        |

The connection to UEM can be tested on the virtual desktop with the following command:

```powershell
Test-NetConnection ds1234.awmdm.com -Port 443
```

If a proxy is used, this command can fail although the enrollment works. In this case open the URL in a browser.

## Links

**Omnissa Tech Zone: Workspace ONE UEM Integration with Horizon**\
<https://techzone.omnissa.com/resource/omnissa-workspace-one-unified-endpoint-management-integration-horizon>\
**Horizon 8: Add a Workspace ONE UEM Server**\
<https://docs.omnissa.com/Horizon8InstallUpgrade/AddaWorkspaceONEUEMServer>\
**Horizon 8: Worksheet for Creating an Instant-Clone Desktop Pool**\
<https://docs.omnissa.com/Desktops-and-Applications-in-Horizon-V2606/WorksheetforCreatingInstantCloneDesktopPool/>\
**Omnissa Lab: Horizon and Workspace ONE UEM**\
<https://euc.screenstepslive.com/m/139113>\
**Omnissa Tech Zone: Troubleshooting Workspace ONE Windows Devices**\
<https://techzone.omnissa.com/resource/troubleshooting-windows-devices-workspace-one>
