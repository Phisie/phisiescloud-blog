---
title: "SAP HANA on VCF 9.1: Best practices for CPU, NUMA and vSAN ESA"
date: 2026-11-29
url: /2026/11/sap-on-vcf-91-best-practices.html
tags:
  - VMware
  - Broadcom
  - VCF
  - vSphere
  - vSAN
  - SAP
---

SAP HANA is one of the most demanding workloads you can run on VCF. With VCF 9.1 two things come together: Intel Granite Rapids CPUs with up to 86 cores per socket and vSAN ESA with SAP support for compression and encryption. This post covers the best practices for CPU, NUMA, memory and storage, the current benchmarks and an example layout for hosts and HANA VMs.

**Agenda:**

1. Cluster design for SAP HANA and NetWeaver
2. CPU best practices
3. NUMA and memory best practices
4. Example: maximum configuration per host
5. vSAN ESA 9.1 for SAP HANA
6. Benchmarks
7. Data layout of a HANA VM
8. Steps after the migration
9. Verify before Go-Live

## Cluster design for SAP HANA and NetWeaver

SAP HANA and SAP NetWeaver have different requirements, so I recommend separating them into two clusters:

| Cluster       | CPU        | Reason                                                                    |
| ------------- | ---------- | ------------------------------------------------------------------------- |
| SAP HANA      | Intel Xeon | Only validated CPU types are supported, see SAP note 3663150              |
| SAP NetWeaver | AMD EPYC   | More freedom, all CPU platforms supported by SAP can be used on vSphere 9 |

**Check the certification of your hardware first.** SAP HANA on vSAN requires a certified HCI system. A vSAN Ready Node alone is not enough. For Granite Rapids for instance the Lenovo ThinkAgile VX650 V4 and Dell PowerEdge R770 are certified. The current state can be found in the [SAP Certified Hardware Directory](https://www.sap.com/dmc/exp/2014-09-02-hana-hardware/).

## CPU best practices

- Keep Hyperthreading enabled and set `numa.vcpu.preferHT = "TRUE"` per HANA VM. Exception: VMs which use all sockets of the host
- Size vCPUs based on SAPS and include around 10% virtualization overhead (SAP note 2779240)
- Use VM hardware version 22 on ESX 9.x
- Adjust the BIOS profile. The Xeon 6787P runs between 2.0 and 3.2 GHz, so optimize it for performance to get in the direction of 3 GHz and above

**Supported VM sizes on Granite Rapids (Xeon 6787P, 2 sockets)**

| VM size                      | Max vCPUs | Max RAM | VMs per host | vSAPS per VM |
| ---------------------------- | --------- | ------- | ------------ | ------------ |
| Half socket (requires SNC-2) | 86        | 1 TiB   | 4            | 160,000      |
| 1 socket                     | 172       | 2 TiB   | 2            | 320,000      |
| 2 sockets                    | 344       | 4 TiB   | 1            | 640,000      |

The estimated vSAPS already include the 10% virtualization overhead.

## NUMA and memory best practices

The Xeon 6787P is not one big monolithic chip. It uses the XCC package with two compute tiles:

![Intel Xeon 6 die packages, Xeon 6787P with dual compute tile](intel-xeon-6-die-packages.png)

*Source: Intel Granite Rapids Architecture*

With **Sub-NUMA Clustering (SNC-2)** each compute tile is presented as its own NUMA node. A host with two sockets has four NUMA nodes in this case. This is important for the VM design:

- Cut VM sizes along the NUMA boundaries: 0.5, 1 or 2 sockets
- Two HANA VMs per socket are only supported with SNC-2 and `sched.nodeX.affinity`. More than two VMs per socket are not supported yet
- Reserve the full memory of each HANA VM
- Plan a memory reserve for ESX. For hosts with 2 sockets this is between 64 and 256 GB
- Do not use Memory Tiering for HANA, as it is certified and likey not performant enough for this workload

Example for a half socket VM, which is placed on the third NUMA node of the host:

```ini
numa.vcpu.preferHT = "TRUE"
sched.node0.affinity = "2"
```

If you use Memory Tiering on other clusters, check out my [blog post about Memory Tiering](/2025/11/all-about-memory-tiering-configuration.html). If Memory Tiering is enabled for other VMs in the cluster or as an additional protection it can be disabled per VM with `sched.mem.enableTiering = "FALSE"`.

## Example: maximum configuration per host

The following example shows a host with two Xeon 6787P, 4 TB RAM and SNC-2 enabled. It runs four HANA VMs, one per compute tile:

![ESX host with four SAP HANA VMs, one per SNC-2 NUMA node](esx-host-sap-hana-snc2.png)

86 vCPUs and 1 TB RAM per VM are the maximum, but there is nothing left for ESX and vSAN in this case. So plan a reserve of 4 cores per CPU and at least 64 GB RAM per host:

| Resource per NUMA node | Maximum | Reserve    | Recommended HANA VM |
| ---------------------- | ------- | ---------- | ------------------- |
| Cores                  | 43      | 2          | 40                  |
| vCPUs (with HT)        | 86      | 4          | 80                  |
| RAM                    | 1 TB    | min. 16 GB | below 1 TB          |

82 vCPUs would be possible, 80 is an easier number to work with. Please also keep the failover capacity (N+1) of the cluster in mind.

## vSAN ESA 9.1 for SAP HANA

| Feature                 | SAP HANA support       |
| ----------------------- | ---------------------- |
| Compression             | Yes, with vSAN ESA 9.1 |
| Data-at-Rest Encryption | Yes, with vSAN ESA 9.1 |
| RAID-5 (FTT=1)          | Yes, recommended       |
| Deduplication           | Not released yet       |

Compression and encryption are not supported for HANA on vSAN 9.0 or OSA. This makes 9.1 with ESA the version to choose.

**RAID-5 or RAID-1?**

For OSA the answer was RAID-1. With ESA the VMware tests show the same log latency and runtime for both, while RAID-5 used 18.8% less capacity. So use RAID-5 for production as well.

**Double encryption**

vSAN encryption can be combined with the native encryption of SAP HANA. In the VMware tests the average CPU usage per host only increased from 54.3% to 55.1% and the log latency stayed almost the same.

**Compression**

Do not expect too much for the HANA volumes, as the savings are only around 3-5%. OS and other volumes benefit more.

## Benchmarks

**Granite Rapids**

![vSAPS per CPU socket for each Intel Xeon generation](vsaps-per-socket-granite-rapids.png)

Compared to Emerald Rapids, Granite Rapids delivers 34% more vSAPS per socket. For customers coming from Ice Lake it is even more than 2.6 times.

**vSAN ESA vs. OSA**

![Write throughput of vSAN OSA and vSAN ESA with SAP HANA](vsan-esa-vs-osa-write-throughput.png)

Both tests ran on Ice Lake hosts with RAID-1. The write throughput for data volumes doubled with ESA. From my point of view the log latency is the more important value, as HANA has to wait for the log write with each commit. It was reduced from 0.86 to 0.58 ms.

*Source: VMware Cloud Foundation Blog, see links below*

## Data layout of a HANA VM

Use NVMe controllers instead of PVSCSI for the HANA volumes and separate OS, data and log on three controllers. This example uses a vSAN stretched cluster:

| Volume       | Size                                           | Controller / mount point      | vSAN storage policy                 | File system |
| ------------ | ---------------------------------------------- | ----------------------------- | ----------------------------------- | ----------- |
| OS           | 100-150 GB                                     | PVSCSI 0 or NVMe 0            | Stretched, RAID-5                   | XFS         |
| /hana/data   | min. 1.5x RAM                                  | NVMe 0                        | Stretched, RAID-5                   | XFS         |
| /hana/log    | min. 512 GB, 0.5x RAM for VMs up to 512 GB RAM | NVMe 1                        | Stretched, RAID-5 (optional RAID-1) | XFS         |
| /hana/shared | min. 1x RAM, max. 1 TB                         | NFS share, vSAN File Services | Stretched, RAID-5                   | vSAN FS     |
| SAP binaries | Depends on the environment                     | NFS share, vSAN File Services | Stretched, RAID-5                   | vSAN FS     |

For non-production systems a site local policy is often sufficient and saves half of the capacity.

**Notes for vSAN File Services**

According to the HCI best practices guide, the File Service VM needs a dedicated CPU socket and cannot be placed together with a HANA VM. This does not fit to a host with four HANA VMs as shown above. So plan the File Services on another cluster, for example the NetWeaver cluster. For scale-up systems `/hana/shared` can also be a local VMDK on the first controller.

**Notes for stretched clusters**

The log write latency needs to stay below 1 ms, including the way to the second site. The standard support covers a distance of up to 5 km between both sites.

Please note that the HCI guide was written for vSAN 8. Confirm both points for 9.1 in SAP note 3703816.

## Steps after the migration

A HANA VM from an older platform will run after the migration, but it still has the NUMA topology of the old host. Plan a downtime for the following steps:

1. Shut down the VM
2. Upgrade the VM hardware to version 22
3. Adjust cores per socket and RAM to the new host topology
4. Set `numa.vcpu.preferHT` and `sched.nodeX.affinity`
5. Move data and log volumes to NVMe controllers. Check the NVMe driver in the initramfs and the entries in `/etc/fstab` before
6. Set the full memory reservation
7. Apply the vSAN storage policies

## Verify before Go-Live

- **SAP HCMT:** Run the SAP HANA Hardware and Cloud Measurement Tools inside the VM and compare the storage KPIs with the SAP requirements (SAP note 2493172)
- **NUMA:** Check the topology in the guest with `numactl --hardware` and `lscpu`
- **vSAN:** vSAN health checks are green and all objects are compliant with their storage policy
- **HA:** Test the failover of a HANA VM to the spare host



## Links

**SAP HANA on VCF 9.1: vSAN ESA, double encryption and compression**\
<https://blogs.vmware.com/cloud-foundation/2026/11/30/sap-hana-on-vcf-9-1-upgrading-to-vsan-esa-and-the-impact-of-double-encryption-and-compression/>\
**SAP HANA and NetWeaver support for VCF 9 on Intel Xeon 6**\
<https://blogs.vmware.com/cloud-foundation/2026/01/19/sap-hana-and-sap-netweaver-support-for-vsphere-in-vmware-cloud-foundation-9-0-on-intel-xeon-6-cpus-with-p-core-systems/>\
**vSAN for SAP on VCF 9.1**\
<https://blogs.vmware.com/cloud-foundation/2026/05/12/vsan-for-sap-on-vcf-9-1/>\
**SAP HANA on VMware vSphere Best Practices**\
<https://www.vmware.com/docs/vmw-sap-hana-vmware-vsphere-best-practices>\
**SAP HANA HCI on vSphere and vSAN**\
<https://www.vmware.com/docs/vmw-sap-hana-hci-vmware-vsphere-vsan>\
**SAP notes (S-User required)**\
3663150, 3703816, 2779240, 2493172
