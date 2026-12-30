---
title: "VCF 9.1.2 upgrade sequence including Avi and VCF Protection and Recovery"
date: 2026-12-28
url: /2026/12/vcf-912-upgrade-sequence.html
tags:
  - VMware
  - Broadcom
  - VCF
  - NSX
  - vCenter
  - AVI
---

VCF 9.1.2 has been released on Nov. 24. 2026. The upgrade order is mostly implemented into the VCF Lifecycle management when alreay on VCF 9.1.x
But some components are easily forgotten because they have their own lifecycle: Avi Load Balancer, VCF Protection and Recovery, formerly known as VMware Live Site Recovery (SRM) and vSphere Replication and if present the external hosted Orchestrator. The first two need to be upgraded before NSX and vCenter. This post covers the sequence for upgrades from VCF 5.2.x and 9.0.x and for patching from 9.1.x.

**Agenda:**

1. Path to VCF 9.1.2
2. Prerequisites
3. Upgrade sequence from VCF 5.2.x / 9.0.x
4. VCF Protection and Recovery
5. Avi Load Balancer
6. Patch sequence from VCF 9.1.0.x / 9.1.1.x
7. Verify the upgrade

## Choose your path to VCF 9.1.2

| Source version | Path | Start with |
| --- | --- | --- |
| VCF 5.2.x | Direct upgrade to 9.1.2 | VCF Operations |
| VCF 9.0.x | Direct upgrade to 9.1.2 | VCF Operations |
| VCF 9.1.0.x | Patch, additional dependencies | Fleet lifecycle |
| VCF 9.1.1.x | Patch | Fleet lifecycle |

If you are on a version older than 5.2, upgrade the management domain and all workload domains to 5.2.x.

Broadcom/VMware also provides the [VCF Upgrade Planner](https://vmware.github.io/vcf-upgrade-planner/), which generates a checklist for your source version and your optional components.

## Prerequisites

1. **Check the Interoperability Matrix.** This includes Avi, Protection and Recovery, HCX and your backup solution.
2. **Check for back-in-time restrictions.** If your vCenter, ESX or NSX patch is newer than the target build, the upgrade is blocked. See [KB 450972](https://knowledge.broadcom.com/external/article/450972).
3. **Create backups** of VCF Operations, SDDC Manager, NSX, vCenter and the Avi Controller. Use SFTP file backups and image based backups

List of appliances in VCF 9.1 and its backup methods:
| Component | Backup method | Backup target |
| --- | --- | --- |
| SDDC Manager | Image & File | SFTP server |
| VCF Management Services | File | SFTP server |
| VCF Operations | Image | |
| VCF Operations Cloud Proxy | Image | |
| VCF Operations Networks | Image | |
| VCF Operations Networks Collector | Image | |
| VCF License Server | Image or no backup | |
| VCF Automation | File | SFTP server |
| vCenter | Image & File | SFTP server |
| NSX Manager | File | SFTP server |
| vSAN Protection & Recovery | Image | |
| Dell OpenManage Enterprise | Image & File | |

4. **Check passwords and certificates.** An expired root password on the Protection and Recovery appliance blocks its upgrade.
5. **Download the binaries** upfront.

## Upgrade sequence from VCF 5.2.x / 9.0.x

| # | Component | Comment |
| --- | --- | --- |
| 1 | VCF Operations and cloud proxy | Aria Operations in VCF 5.2 |
| 2 | **VCF Protection and Recovery** | Replaces Live Site Recovery, vSphere Replication and vSAN Data Protection |
| 3 | **Avi Load Balancer** | 32.1.5 recommended for VCF 9.1.2 |
| 4 | SDDC Manager | |
| 5 | VCF management services and license server | New components in 9.1, transfer the licenses afterwards |
| 6 | VCF Identity Broker, VCF Automation, Orchestrator, Operations for networks, Log management | Only if deployed |
| 7 | HCX, Data Services Manager | Only if deployed |
| 8 | NSX Global Manager, then NSX Manager | Global Manager only with NSX Federation |
| 9 | vCenter | |
| 10 | vSphere Kubernetes Service, then Supervisor | Can require multiple steps together with vCenter |
| 11 | vSAN witness host, then ESX hosts | |
| 12 | NSX Edge cluster and NSX finalize | |
| 13 | vSphere Distributed Switch, VMware Tools, VM hardware, vSAN on-disk format, vSAN File Service | |

The management domain comes first. Workload domains are not mandatory and can follow later as a Day-N task. Steps 8 to 13, except the Global Manager, are repeated for each workload domain.

**Notes for VCF 9.0.x**

If a VCF Identity Broker 9.0.x appliance is placed on an NSX overlay segment outside of the management network, redeploy it to a supported network before you start.

**Notes for VCF 5.2.x**

- Aria Suite Lifecycle has no 9.1 version. Keep it as long as VMware Identity Manager is in use.
- Aria Operations for Logs has no upgrade path. Deploy the new log management afterwards.

## VCF Protection and Recovery

Protection and Recovery combines the former SRM, vSphere Replication and vSAN Data Protection in one appliance. It supports vSphere 8.0 U3 and later. That is why it can and should be upgraded before vCenter, so your workloads stay protected during the whole upgrade.

**Upgrade or converge?**

| Current state | Path |
| --- | --- |
| Separate appliances (SRM, vSphere Replication, vSAN Data Protection) | Deploy the new 9.1.2 appliance on both sites and converge |
| Combined Live Recovery appliance 9.0.4 / 9.0.5 or Protection and Recovery 9.1.x | In-place upgrade |

Confirm your exact version in the Interoperability Matrix.

**Requirements for the convergence**

- Live Site Recovery and vSphere Replication 9.0.2.2 or later. vSphere Replication 8.7.x needs to be upgraded to 8.8.x first.
- ESX 8.0 U3b or later. vSAN replication between sites requires ESX 9.0 on both sites.
- SSH enabled on all old appliances and reachable from the new appliance
- All replications reconfigured to **enhanced replication**

Plan enough time for the last point, as this can be the biggest task in large environments.

After the convergence the old appliances are powered off and their IPs and FQDNs are no longer used. So update your DNS records, firewall rules and monitoring.

**Sequence for two sites**

1. Protection and Recovery on the protected site
2. Storage Replication Adapters (SRA) on the protected site, if array-based replication is used
3. vCenter and ESX on the protected site, as part of the VCF sequence above
4. Protection and Recovery and SRAs on the recovery site
5. vCenter and ESX on the recovery site
6. Verify site pairing, protection groups and recovery plans

By starting with the protected site you can still fail over to the recovery site if something goes wrong. Alternatively, upgrade Protection and Recovery on both sites first and continue with both vCenters afterwards.

With **Enhanced Linked Mode**, never upgrade Protection and Recovery on more than one vCenter at the same time.

Please note that 9.1.x is the last release which supports multiple point in time recovery (MPIT) for vSphere Replication.

## Avi Load Balancer

Avi needs to be on 32.1.x before NSX Manager and vCenter are upgraded to 9.1. If vCenter is upgraded first, the vCenter cloud in Avi goes down with the error "Version 9.1.0.0 not supported" ([KB 447900](https://knowledge.broadcom.com/external/article/447900)). An incompatible Avi version can also block the upgrade plan in SDDC Manager.

**Upgrade path to 32.1.5**

| Current Avi version | Path |
| --- | --- |
| 32.1.1 - 32.1.4 | Direct |
| 30.2.1 and later | Direct, check the checklist for your exact version |
| 22.1.x | Multi-stage upgrade required |

Details can be found in the [Checklist for Upgrade to 32.1.x](https://techdocs.broadcom.com/us/en/vmware-security-load-balancing/avi-load-balancer/avi-load-balancer/32-1/vmware-avi-load-balancer-release-notes/checklist-for-upgrade-to-32-1-x.html).

**Do not use the UI on 32.1.1 to 32.1.3**

If a Controller was upgraded to 32.1.1, 32.1.2 or 32.1.3 from an older version, the next upgrade or patch via UI may roll it back to the previous version. This results in configuration loss and traffic disruption. Use the CLI or API instead, see [KB 456265](https://knowledge.broadcom.com/external/article/456265).

This is also important for 22.1.x environments: an intermediate step on 32.1.1 to 32.1.3 brings you exactly into this situation.

**Upgrade steps**

1. Create a configuration backup and store it outside of the Controller
2. Check that only one cloud is VPC enabled. This is the maximum since 31.2.1
3. Check the current Controller size (min 6 vCPUs, 32GB RAM)
4. Run the prechecks
5. Upgrade the Controller cluster
6. Upgrade the Service Engine groups, either together with the Controller or one by one

The prechecks do not start the upgrade, so you can run them outside of the maintenance window:

```text
upgrade controller image_ref <image-name> prechecks_only
```

Verify the result afterwards:

```text
show upgrade status
show version controller
show version serviceengine
```

If you are using VCF Automation, Avi is discovered only after all workload domains have been upgraded to 9.1. So don't worry if it is missing in between.

## Patch sequence from VCF 9.1.0.x / 9.1.1.x

The patch path looks different, as the management services already exist. Do not use the **Upgrade All** button until the following dependencies are met:

- **Fleet lifecycle** is always the first component.
- **VCF Operations** is patched alone. No other lifecycle task is allowed to run in parallel.
- **Software depot** blocks all other patches until it is finished.

Additional dependencies for 9.1.0.x:

- VCF services runtime before Identity Broker and Salt RaaS
- VCF Automation before the migration service engine

The release notes do not define a position for Avi and Protection and Recovery in the patch path. I recommend keeping the same logic as for the upgrade and finishing both before NSX and vCenter:

1. Fleet lifecycle
2. Software depot
3. Remaining management services, runtime first
4. VCF Operations
5. **VCF Protection and Recovery**
6. **Avi Load Balancer**
7. SDDC Manager
8. Log management, Operations for networks, external Orchestrator, VCF Automation
9. NSX Manager
10. vCenter
11. Supervisor
12. ESX hosts
13. NSX Edge cluster and NSX finalize

Patch the management components one by one. Overlapping tasks can leave finished components stuck in the upgrade plan ([KB 453246](https://knowledge.broadcom.com/external/article/453246)).

Plan your maintenance window accordingly. In the [nested lab of Cosmin](https://cosmin.us/upgrading-vcf-9-1-1-to-vcf-9-1-2-step-by-step/) the VCF services runtime and VCF Automation took around 5 hours each.

## Verify the upgrade

- VCF Operations shows all components on their target version and no open tasks
- **Protection and Recovery:** sites are connected, replications are in sync and a test recovery is successful
- **Avi:** all three Controller nodes are active, the cloud status is Placement Ready and the virtual services are up
- NSX finalize is completed
- New backups have been created for all components

## Links

**VCF 9.1.2 Release Notes**\
<https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/release-notes/vmware-cloud-foundation-9-1-2-0-release-notes.html>\
**Upgrading to VCF 9.1.x**\
<https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/deployment/upgrading-cloud-foundation.html>\
**Protection and Recovery 9.1.2 Release Notes**\
<https://techdocs.broadcom.com/us/en/vmware-cis/vcf/protection-and-recovery/9-1/release-notes/protection-and-recovery-9120-release-notes.html>\
**Avi Load Balancer for VCF 9.1.2 Release Notes**\
<https://techdocs.broadcom.com/us/en/vmware-security-load-balancing/avi-load-balancer/avi-load-balancer/32-1/vmware-avi-load-balancer-for-vcf-912-release-notes.html>
