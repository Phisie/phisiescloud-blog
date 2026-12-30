---
title: "Updates in Memory Tiering in VCF 9.1 vSphere 9.1"
date: 2026-05-20
url: /2026/05/updates-in-memory-tiering-in-vcf91.html
tags: ["VCF", "vSphere", "Memory Tiering", "NVMe", "Omnissa Horizon"]
---

Memory Tiering has been around the corner for a while now in VCF 9.0. The demand for DRAM is still high. Memory Tiering helps to reduce the DRAM demand by storing cold memory pages on NVME based SSDs to extent ESXi-hosts DRAM. This post covers the configuration of this feature in 9.1 including advanced parameters and guidance for usage in Omnissa Horizon VDI environments.

If you are on VCF 9.0 you can check out my previous blog post:

[All about Memory Tiering configuration in VCF 9 / vSphere 9 – Phisies Cloud Virtualization Blog](https://phisiescloud.com/2025/11/all-about-memory-tiering-configuration.html)



<!-- TODO: Link zum 9.0-Beitrag einfügen -->

**Agenda:**

1. VCF 9.1 Memory Tiering Improvements
2. Enable Memory Tiering NVME SSD Device
3. Size Memory Tiering parameters
4. Configure Memory Tiering parameters
5. Advanced Memory Tiering parameters
6. Verify Memory Tiering
7. Memory Tiering for VDI (Omnissa Horizon)

## VCF 9.1 Memory Tiering Improvements

**Performance Improvements**

VMware reports up to a [16% performance improvement](https://blogs.vmware.com/cloud-foundation/2026/05/07/advanced-memory-tiering-enhancements-in-vmware-cloud-foundation-9-1/) while also reducing the CPU overhead of Memory Tiering.

**NVMe Software RAID**

Possibility to configure NVME SSDs for RAID1 mirroring

**Configuration Improvements**

Easier configuration by using vSphere configuration profiles and rebootless configuration.

**Monitoring Improvements**

Improved views in vCenter and VCF Operations

## Enable Memory Tiering NVME SSD Device

Use an SSD which typically is represented as Mixed Used to allow up to 3 Drive writes per Day. Random I/O performance is crucial. So use SSDs with modern SSD controllers of the PCI-E Gen4 or 5 generation.

For homelab builds use a TLC based SSD with an integrated DRAM cache. Modern PCI-E Gen5 SSDs like SanDisk WD SN8100 or Samsung 9100 pro will result in the best performance.

**CLI**

In VCF 9.1 / vSphere 9.1 all commands use the **esxcli memtier** command:

At first put the host in maintenande Mode and connect via SSH or ESH shell.

```bash
esxcli system maintenanceMode set -e true
```

**List NVME Devices**

```bash
esxcli memtier device list
```

This will select all NVME SSDs without any partitions. This will also include vSAN capable devices.

**Select Device which should be used:**

```bash
esxcli memtier enable -d <Device eui. Number from step above>
```

You can also add a second NVME SSD by separating the second device using a comma seperation

```bash
esxcli memtier enable -d <device_1,device_2>
```

A secondary device can be added later.

## Size Memory Tiering parameters

The following configurations are host specific. They can also be configured at scale using vSphere Configuration profiles.

Configure the percentage of Tiered Memory on the SSD device. You can use the following examples as reference. The default value from VMware is 100% which doubles the memory. You can also use values like 50% in case you run RAM intensive workloads like SQL servers.

| NVME SSD Disk Size | DRAM-Size | NVMe Tier RAM Size | Tier_Size_Pct (%) |
| ------------------ | --------- | ------------------ | ----------------- |
| 512 GB             | 256 GB    | 256 GB             | 100               |
| 128 GB             | 256 GB    | 128 GB             | 50                |
| 512 GB             | 256 GB    | 512 GB             | 200               |
| 1,46TiB = 1,6TB    | 3 TB      | 0,75 TB            | 25                |
| 1,46TiB = 1,6TB    | 2,25 TB   | 0,5625 TB          | 25                |
| 1,46TiB = 1,6TB    | 1,5 TB    | 0,375 TB           | 25                |
| 1,46TiB = 1,6TB    | 3 TB      | 1,46 TB            | 50                |
| 1,46TiB = 1,6TB    | 2,25 TB   | 1,125 TB           | 50                |
| 1,46TiB = 1,6TB    | 1,5 TB    | 0,75 TB            | 50                |

Based on Broadcom techdocs there is a sizing guideline for Memory Tiering based on VMs active DRAM memory. Active Memory can be displayed as column in vCenter or is included in a RVTools export. VMs below 50% Memory Tiering are perfect candidates for the default configuration of 100% Memory Tiering percentage where half of it’s memory is in DRAM and the other half can be stored on the SSD. VMs with active memory above 50% like in memory databases require a lower percentage or maybe even candidates to be excluded from Memory Tiering. The following image from Broadcom illustrates the situation:

![Memory Tiering active memory range](active-memory-range.png)

*Source: techdocs.broadcom.com*

## Configure Memory Tiering parameters

Configure the desired percentage on the host:

```bash
esxcli memtier config set --tier-size-pct 50
```

Optionally configure encryption of the NVME Tier, which slightly decreases performance:

```bash
esxcli memtier config set --encryption true
```

**Cluster Wide vSphere Configuration Profiles (Desired State)**

vCenter GUI Cluster Configure Desired State Configuration Settings Draft

**esx – memtier - nvme**

![vSphere Configuration Profile: nvme settings](config-profile-nvme.png)

**Select the NVME device for each ESXi host:**

![Select the NVMe device per ESXi host](config-profile-device.png)

## Advanced Memory Tiering parameters

You can configure Memory Tiering overrides per VM to allow Memory being used or not used for specific VMs:

**Disable Memory Tiering:**

Advanced Attribute `sched.mem.enableTiering: FALSE`

**Encrypt Memory Tiering for specific VM**

```ini
sched.mem.EncryptTierNVMe: TRUE
```

**Enable Memory Tiering for Nested Virtualization or Windows Virtualization based Security VMs**

```ini
sched.mem.enableNestedTiering: TRUE
```

Memory Tiering is disabled by default when using Large Pages >2=MB.

Enable Memory Tiering for VMs with large pages by setting the following VMX parameter:

```ini
monitor_control.disable_mmu_largepages = FALSE
```

Or disallow the guest to use Large Pages, so it needs to use small pages. Then Memory Tiering is enabled automatically

```ini
Mem.AllocGuestLargePage set to 0
```

## Verify Memory Tiering

Configuration Verification can be either performed in the UI or via CLI

**UI**

vCenter -> ESXi Host

![Memory card of an ESXi host in vCenter](verify-vcenter-memory.png)

**CLI**

```bash
esxcli hardware memory get
vsish -e get /memory/tiers/0/info
vsish -e get /memory/tiers/1/info
```

Memory Tiering Usage of each VMs can be checked with the memstats command via ESX CLI:

```bash
memstats -r hw-stats
Memstats -r vmtier-stats
```

Typically Memory Tiering gets used at 60-70% host DRAM Tier0 usage. On lower levels of usage all VM memory will be stored in Tier0 to optimize for best performance and reduce SSD wear level.

## Memory Tiering for VDI (Omnissa Horizon)

VDI is an ideal UseCase for Memory Tiering. There is often a low percentage of really active memory as Windows, Linux and the apps consume a certain amount of RAM but often do not use it all the time.

**A Tier_Size_Pct (%)** of 100% is BestPractice as its double the memory. For low performance VDI 200% could also be an option.

Please note that Memory Tiering cannot be used with physical GPU activated VMs like NVIDIA vGPU.
