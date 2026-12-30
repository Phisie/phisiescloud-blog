---
title: "ESX 9.1 Virtual Machine Hardware Best Practices for VDI (Omnissa Horizon)"
date: 2026-06-08
url: /2026/06/esx-91-vm-hardware-best-practices-vdi.html
tags:
  - VMware
  - Broadcom
  - VCF
  - vSphere
  - ESX
  - Omnissa
  - Horizon
  - VDI
  - EUC
  - vGPU
  - NVIDIA
---

The golden image defines the virtual hardware of every desktop in an Omnissa Horizon pool. A wrong setting there gets multiplied by hundreds or thousands of clones. With ESX 9.1 it is a good time to review these settings, as many golden images still run on an old VM hardware version. This post covers VM hardware version 22, NUMA, storage and network adapters, vGPU and useful advanced settings for VDI.

**Agenda:**

1. Overview: Recommended settings
2. VM hardware version 22
3. CPU: AVX-512 and EVC
4. Auto NUMA in ESX 9.1
5. NVMe controller or PVSCSI
6. VMXNET3 network adapter
7. vGPU stun time improvements
8. Memory, vTPM and VBS
9. Advanced settings
10. Upgrade the golden image
11. Verify the settings

## Overview: Recommended settings

| Setting             | Recommendation for VDI                                                       |
| ------------------- | ---------------------------------------------------------------------------- |
| VM hardware version | 22, if all hosts of the cluster run on ESX 9.0 or later                      |
| vCPU                | Based on App requirements. Start with 4 vCPUs for Windows 11 Office Use Case |
| CPU topology        | Assigned at power on                                                         |
| CPU and RAM Hot Add | Disabled                                                                     |
| Memory reservation  | 100% for vGPU desktops, optional for all others                              |
| Disk controller     | NVMe                                                                         |
| Network adapter     | VMXNET3                                                                      |
| vTPM                | Not in the golden image, Horizon adds it to each clone                       |
| Unused devices      | Remove CD/DVD drive, USB controller and SATA controller                      |

## VM hardware version 22

Hardware version 22 was introduced with ESX 9.0 and is also the current version in ESX 9.1. These are the differences which are relevant for VDI:

| Feature                  | HW version 19 | HW version 20 | HW version 21 | HW version 22 |
| ------------------------ | ------------- | ------------- | ------------- | ------------- |
| Minimum ESX version      | 7.0 U2        | 8.0           | 8.0 U2        | 9.0           |
| VMXNET3 version          | 7             | 8             | 8             | 9             |
| Virtual NVMe version     | 1.3c          | 1.3c          | 1.3c          | 1.4           |
| Automatic vNUMA topology | No            | Yes           | Yes           | Yes           |
| Max. NVMe disks per VM   | 60            | 60            | 256           | 256           |
| Max. vGPUs per VM        | 4             | 8             | 16            | 16            |

**NVMe 1.3c:** Version 19 and 20 already support NVMe 1.3c, but Windows VMs still use NVMe 1.0e by default. Starting with version 21, Windows 11 and Windows Server 2022 get NVMe 1.3c by default. Version 22 adds support for NVMe 1.4.

**VMXNET3v8:** Version 8 of the adapter is available since hardware version 20. Version 22 raises it to version 9. The guest driver needs to support the new version too, so keep VMware Tools up to date.

If you come from hardware version 19 or older, you get all of these improvements in one step.

**Before you upgrade**

- All hosts in the cluster need to run on ESX 9.0 or later. A VM with version 22 cannot be started on or moved to an ESX 8 host
- The hardware version cannot be downgraded. Create a snapshot or a clone of the golden image before
- Check the Omnissa interoperability matrix for your Horizon version and ESX 9.1

In mixed clusters use the version of the oldest host until the upgrade is finished.

## CPU: AVX-512 and EVC

AVX-512 can speed up apps like CAD, rendering, video encoding or local AI inference. It is not an exclusive feature of hardware version 22. Three things decide if the desktop can use it:

1. **Physical CPU:** Intel Xeon Scalable or AMD EPYC starting with Zen 4 (Genoa)
2. **EVC mode:** The EVC baseline needs to be high enough. A baseline of an older CPU generation hides AVX-512 from the VM
3. **VM hardware version:** Newer instructions require a newer version. Intel AMX for instance requires version 20 or later

The EVC mode is the most common reason why AVX-512 is missing. In many VDI clusters it was set years ago for a hardware refresh and never raised again. So check it after the old hosts have been removed. The desktops need a full power cycle to see the new CPU features, a reboot is not enough.

Check it inside the VM with [Coreinfo](https://learn.microsoft.com/en-us/sysinternals/downloads/coreinfo) from Sysinternals. A star means that the feature is available:

```powershell
.\Coreinfo64.exe -f | findstr AVX
```

## Auto NUMA in ESX 9.1

There are two parts which work together: the virtual topology of the VM and the scheduler of the ESX host.

**Virtual topology**

Since hardware version 20 ESX selects the cores per socket and the vNUMA topology automatically. In the vSphere Client this is shown as **Assigned at power on** in VM Options → CPU Topology. This is the best choice for VDI:

- Leave the CPU topology on Assigned at power on. Old images often have a manual cores per socket value
- Remove old parameters like `numa.vcpu.followcorespersocket` or `numa.autosize` from the golden image
- Size desktops to fit into a single NUMA node. With 4 to 8 vCPUs this is normally the case
- vNUMA is only exposed to VMs with more than 8 vCPUs. This is mostly interesting for large RDSH hosts and CAD desktops

GO-EUC tested single, multi and automatic vNUMA configurations with VDI workloads. The performance was equivalent under normal conditions, so there is no reason for manual tuning.

**Topology Aware Scheduler**

This is the new part in ESX 9.1. The previous scheduler mainly looked at the CPU ready time to place a VM on a NUMA node. The new one also includes:

- Cache and memory bandwidth contention
- The cost of moving memory pages to another NUMA node
- The distance between NUMA nodes on asymmetric platforms

VMware reports up to 44% more performance on systems with 2 sockets and up to 68% with 4 sockets. Please note that these are maximum values for specific workloads and not for VDI.

From my point of view VDI hosts are a good match for this change. They run a lot of small VMs with high overcommitment on CPUs with many cores. AMD EPYC and Intel systems with Sub-NUMA Clustering are the platforms where the old scheduler had more difficulties.

There is nothing to enable. If you have set NUMA related advanced settings on your hosts in the past, compare them with the defaults and remove them.

## NVMe controller or PVSCSI

| Criteria         | NVMe                                                                                             | PVSCSI                                        |
| ---------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| CPU cost per I/O | Lower on fast flash storage                                                                      | Low but uses SCSI commands                    |
| Best for         | vSAN ESA, NVMe based arrays                                                                      | All storage types                             |
| Windows driver   | Included in Windows / Linux                                                                      | Included since Windows 11 22H2                |
| Horizon guidance | Not the default in the Omnissa guide but fully supported and the fastest options in all Guest OS | Recommended in the Omnissa golden image guide |

NVMe has the shorter I/O path, which makes sense on hosts with vSAN ESA. For a single office desktop you will not notice a big difference. The benefit is the lower CPU usage across all desktops of a host, for example during a boot or logon storm.

My recommendation:

- **New golden image on vSAN ESA or NVMe storage:** Use the NVMe controller and test it in a pilot pool
- **Existing golden image:** PVSCSI is still a good choice. Switch with the next rebuild of the image
- **Persistent disks for dedicated instant clones:** Stay on SCSI. Omnissa requires a SCSI controller with a disk attached to it in the golden image
- **App Volumes:** Test the attach of packages and writable volumes before you go into production

**Do not just switch the controller of the boot disk.** Windows will stop with the error INACCESSIBLE_BOOT_DEVICE if the NVMe driver is not loaded at boot. Use these steps:

1. Shut down the VM and create a clone as a backup. The VM itself should not have any snapshots, as they block changes to the disk
2. Add an NVMe controller with a small temporary disk
3. Start Windows and check the NVMe controller in the Device Manager
4. Shut down the VM
5. Move the boot disk to the NVMe controller and remove the temporary disk
6. Check the boot order in the EFI settings and start the VM

If Windows still does not boot, start it once in safe mode to activate the driver.

## VMXNET3 network adapter

Always use VMXNET3 for virtual desktops. E1000e emulates a physical NIC and needs more CPU. You should only find it in old images.

By default VMXNET3 shows a link speed of 10 Gbit/s in Windows, no matter which physical NIC is used. With `ethernetX.linkspeed` this value can be changed between 10,000 and 65,000 Mbit/s:

```ini
ethernet0.linkspeed = "25000"
```

**This only changes the value which is shown to the guest.** It is not a bandwidth limit and it does not make the physical network faster. It is useful if an application or monitoring tool uses the reported link speed to make decisions. Do not set it higher than the physical uplink of the host. For a standard office desktop you can keep the default.

## vGPU stun time improvements

During a vMotion the VM is stunned for a short time to copy the last memory pages. For vGPU desktops the frame buffer of the GPU has to be copied too. In vSphere 8 this happened during the stun, so users noticed a frozen session.

ESX 9.x improves this with several changes. The base was introduced in ESX 9.0 and is also part of ESX 9.1:

- **Pre-copy of cold vGPU data:** Frame buffer pages which do not change are copied while the VM is still running. According to the release notes this reduces the data to be copied during the downtime by 65% to 80%
- **IOMMU dirty bit:** Modern Intel and AMD CPUs can track which pages have changed
- **Parallel data streams:** The vGPU data channel can use up to 30 instead of 10 Gbit/s

VMware expects these values for workloads with mostly static data:

| vGPU memory | Expected stun time |
| ----------- | ------------------ |
| 24 GB       | ~1 second          |
| 48 GB       | ~2 seconds         |
| 640 GB      | ~22 seconds        |

VDI profiles are much smaller, for example 2 to 8 GB per desktop. So a vMotion of vGPU desktops during working hours becomes realistic. This makes host maintenance easier, because you do not have to wait until all users have logged off. But test it with your own apps, as CAD applications change more GPU memory than an office desktop.

**Requirements and best practices**

- Same GPU model and compatible NVIDIA vGPU host drivers on both hosts
- Intel Sapphire Rapids, AMD Milan or later to use the IOMMU dirty bit
- vMotion network with at least 10 Gbit/s, 25 Gbit/s or more is recommended
- Check that `vgpu.hotmigrate.enabled` is set to `true` in the advanced settings of the vCenter
- Check the **vMotion Stun Time Limit** in the VM options. The default is 100 seconds, which is more than enough for VDI profiles

For the optimization of the guest OS, check out my post about [optimizing NVIDIA vGPU on Omnissa Horizon](/2025/03/optimizing-nvidia-vgpu-on-omnissa.html).

## Memory, vTPM and VBS

**Memory reservation**

vGPU desktops always need a full memory reservation. For all other desktops it depends on your design. Omnissa recommends the full reservation, because it avoids ballooning and swapping and there is no swap file for each clone. The disadvantage is a lower density. If you want to use Memory Tiering, do not reserve the full memory. More about this can be found in my post about [Memory Tiering in VCF 9.1](/2026/05/updates-in-memory-tiering-in-vcf91.html).

**vTPM**

Windows 11 requires a TPM, but it should not be part of the golden image. Remove it before you create the snapshot and enable the vTPM in the pool settings. Horizon will then add a new vTPM to each clone. Do not do this on VMs which already use the TPM for keys, for example BitLocker.

**Virtualization based Security**

VBS uses nested virtualization, which costs performance. Omnissa recommends enabling it only if it is required and not in combination with vGPU. The pros and cons are covered in my post about [VDI Security in Windows 11](/2025/08/vdi-security-in-windows-11.html).

## Advanced settings

These parameters can be configured in VM Options → Advanced → Configuration Parameters while the VM is powered off:

| Parameter                    | Value           | Use case                                                                    |
| ---------------------------- | --------------- | --------------------------------------------------------------------------- |
| `devices.hotplug`            | `FALSE`         | Users cannot eject the NIC or controller in Windows. Recommended by Omnissa |
| `ethernet0.linkspeed`        | `10000 - 65000` | Link speed shown in the guest                                               |
| `ethernet0.coalescingScheme` | `disabled`      | Lower network latency for more CPU usage. Only for special desktops         |
| `ethernet0.pNicFeatures`     | `4`             | Enables RSS on the physical NIC. For RDSH or file servers, not for desktops |
| `numa.vcpu.min`              | e.g. `6`        | Exposes vNUMA to VMs with 8 or less vCPUs. Normally not required            |
| `sched.mem.enableTiering`    | `FALSE`         | Excludes a VM from Memory Tiering. only required for vGPU enabled VMs       |

For most pools only `devices.hotplug` is required. Every additional parameter should have a reason and should be documented, as nobody will remember it after two years.

If you use App Volumes, test the attach of packages after setting `devices.hotplug`.

**Settings which are not recommended for VDI**

- **Latency Sensitivity High:** Requires full reservations and dedicates CPU cores to a VM. This does not fit to the overcommitment of VDI
- **CPU limits:** They result in CPU ready time, even if the host has free resources. Use shares instead
- **CPU affinity:** Restricts the scheduler, which has just been improved in 9.1

## Upgrade the golden image

1. Update VMware Tools first and reboot the VM. The drivers for the new virtual devices have to be installed before the hardware changes
2. Shut down the VM and create a clone as a backup
3. Upgrade the hardware version and set the advanced settings
4. Set the CPU topology to Assigned at power on and remove unused devices
5. Start the VM, wait until Windows has detected all devices and reboot it
6. Shut down the VM, create a new snapshot and publish it to a test pool
7. Publish it to the production pools after the test

Step 3 can be automated with PowerCLI:

```powershell
$vm = Get-VM -Name "W11-Golden-Image"

# Upgrade the VM hardware
Set-VM -VM $vm -HardwareVersion vmx-22 -Confirm:$false

# Advanced settings
New-AdvancedSetting -Entity $vm -Name "devices.hotplug" -Value "FALSE" -Force -Confirm:$false

# Optional: link speed shown in the guest
# New-AdvancedSetting -Entity $vm -Name "ethernet0.linkspeed" -Value "25000" -Force -Confirm:$false
```

## Verify the settings

List all desktops which still use an older hardware version:

```powershell
Get-VM | Where-Object { $_.HardwareVersion -ne "vmx-22" } | Select-Object Name, HardwareVersion
```

Check the link speed and the driver version inside a clone:

```powershell
Get-NetAdapter | Select-Object Name, InterfaceDescription, LinkSpeed, DriverVersion
```

Check the NUMA locality in esxtop. Press `m` for memory, then `f` and select the NUMA statistics. **N%L** shows the percentage of local memory and should be close to 100%.

Always check a clone and not only the golden image, as the clone is what your users are working with.

## Links

**Hardware features by VM hardware version**\
<https://techdocs.broadcom.com/us/en/vmware-cis/desktop-hypervisors/fusion-pro/13-0/hardware-features-available-with-virtual-machine-compatibility-levels.html>\
**What's new with vSphere in VCF 9.1**\
<https://blogs.vmware.com/cloud-foundation/2026/05/12/whats-new-with-vsphere-9-1/>\
**vSphere in VCF 9.1 FAQ**\
<https://www.vmware.com/docs/vsphere-9-1-faq>\
**What's new with vSphere in VCF 9.0 (vGPU vMotion)**\
<https://blogs.vmware.com/cloud-foundation/2025/06/23/vsphere-in-vcf-9-0-whats-new/>\
**Enhanced vMotion for vGPU VMs in VCF 9.0**\
<https://blogs.vmware.com/cloud-foundation/2025/06/19/enhanced-vmotion-for-vgpu-vms-in-vmware-cloud-foundation-9-0/>\
**GO-EUC: CPU topology effects on VDI performance**\
<https://www.go-euc.com/vmware-vsphere-cpu-topology-effects-on-vdi-performance-numa-vnuma-and-cpu-scheduling/>\
**Broadcom KB 368812: Change the VMXNET3 link speed**\
<https://knowledge.broadcom.com/external/article/368812/how-to-change-the-vmxnet3-link-speed-of.html>\
**Omnissa: Creating optimized Windows images for Horizon VMs**\
<https://techzone.omnissa.com/resource/manually-creating-optimized-windows-images-horizon-vms>\
