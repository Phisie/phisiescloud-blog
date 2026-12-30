---
title: "Unified Access Gateway (UAG) 2606: Updates in Security and operability"
date: 2026-08-27
url: /2026/08/unified-access-gateway-2606-whats-new.html
tags:
  - Unified Access Gateway
  - Omnissa
  - Horizon
  - EUC
  - VDI
  - certificate
  - vSphere
  - ESX
---

Omnissa has released Unified Access Gateway (UAG) 2606. My highlight is the replacement of the TLS certificate without disconnecting all existing user on a UAG. This post covers what's new, what to check before the upgrade and the deployment on vSphere 9.x.

**Agenda:**

1. What's new in UAG 2606

2. Deployment on vSphere 9.x

## What's new in UAG 2606

**TLS certificate replacement without restart**

The SSL server certificate and key can now be replaced during operation. Existing sessions stay connected and new sessions use the new certificate.

This becomes more important, as the maximum lifetime of public TLS certificates is getting shorter: 200 days since March 2026, 100 days from March 2027 and 47 days from March 2029.

Please note that the automatic reconnect can fail if a session is interrupted after the certificate was replaced. In this case the user has to select the desktop or app in the Horizon Client again. So I would still do the replacement outside of the main working hours.

**ECC certificates**

ECC certificates and ECDSA cipher suites are supported in addition to RSA. This is quite important, because ECDSA is much more complicated and therefore currently unbreakable.

**SAML improvements**

- A dedicated SAML signing certificate can be configured for external Identity Providers. If it is not set, the TLS certificate is used as before
- If the metadata of the Identity Provider contains multiple signing certificates, all of them are considered for the SAML login to the Admin UI. This helps during a certificate rollover

**Platform**

- The appliance OS has been upgraded from AlmaLinux 9.2 to 9.6
- Logs are rotated earlier based on the disk usage, so the disk does not fill up
- Native QCOW2 image for KVM based hypervisors. Nutanix AHV deployments use this image starting with 2606
- The Blast Secure Gateway uses OpenSSL 3.5

**Monitoring**

With Horizon 8 2606 the health and utilization of the UAGs is visible in the Horizon Console on pod level, including the expiration status of the certificates.

## Side notes

- **Automatic OS updates:** The settings are still visible in the Admin UI, but they do not have any effect since 2412. Security updates are only delivered with a new UAG version, so plan regular upgrades
- **INI file:** A deployment with an exported INI file may fail if values like `securityHeaders` contain `;` or `#` and have been exported with additional quotation marks or escape characters (UAG-14474, [KB 6001890](https://kb.omnissa.com/s/article/6001890))
- **Tunnel service:** Syslog over TCP does not work if it is sent directly by the Tunnel service (PPAT-21429). The workaround is described in the release notes

## Deployment on vSphere 9.x

Horizon 8 2606 is supported on ESX 9.0 and ESX 9.1. For vSphere the UAG is still delivered as an OVA, which can be deployed with the vSphere Client or PowerShell.

Requirements:

- OVF Tool 4.4.3 or later
- UAG OVA and the PowerShell scripts for 2606 from Omnissa Customer Connect
- A vCenter as target. The deployment directly to a standalone ESX host is not supported

This is an extract of the INI file with the vSphere related settings:

```ini
[General]
name=UAG01
source=C:\UAG\<UAG 2606 OVA file>.ova
target=vi://administrator@vsphere.local@vcenter.example.com/DC1/host/Cluster01
folder=UAG
ds=vsanDatastore
netInternet=DMZ-Internet
netManagementNetwork=DMZ-Management
netBackendNetwork=DMZ-Backend
```

Start the deployment:

```powershell
.\uagdeploy.ps1 .\uag01.ini
```

**If a VM with the same name already exists, the script deletes it.** Use a new name if you want to keep the old appliance as a fallback.

Recommended steps for the upgrade:

1. Export the settings of the existing UAG as a backup
2. Remove the first UAG from the load balancer and wait until the sessions are finished
3. Shut down the old appliance and deploy UAG 2606 with the same IP addresses
4. Check the health status in the Admin UI (port 9443) and test an external login
5. Add the UAG to the load balancer again and continue with the next one

If your Horizon desktops are also running on ESX 9.1, check out my post about [VM hardware best practices for VDI](/2026/06/esx-91-vm-hardware-best-practices-vdi.html).

## Links

**Unified Access Gateway 2606 Release Notes**\
<https://docs.omnissa.com/UnifiedAccessGatewayReleaseNotes-V2606/unified-access-gateway-release-notes/>\
