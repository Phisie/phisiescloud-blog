---
title: "VMware Zero Touch Provisioning in VCF 9.1: Configuration, limitations and VDI"
date: 2026-09-17
url: /2026/09/vmware-zero-touch-provisioning-vcf-91.html
tags:
  - VMware
  - Broadcom
  - VCF
  - ESX
  - vCenter
  - Horizon
  - VDI
---

Installing ESX on a new host is still manual work in many environments: mount the ISO, click through the installer, configure the network and add the host to vCenter. Auto Deploy could automate this, but it requires PXE and TFTP. With VCF 9.1 Zero Touch Provisioning (ZTP) is the replacement. This post covers how to configure it, the limitations in VCF 9.1 and if there are any benefits for VDI workloads.

**Agenda:**

1. How Zero Touch Provisioning works
2. Requirements
3. Prepare the cluster in vCenter
4. Enable Zero Touch Provisioning
5. Create the deploy rule
6. Import the vCenter certificate
7. Configure the boot URL on the server
8. Verify the installation
9. Limitations with VCF 9.1
10. Benefits for VDI (Omnissa Horizon)

## How Zero Touch Provisioning works

1. The server boots via UEFI HTTPS boot using one URL, which is the same for all hosts of a vCenter
2. The new bootloader vSphere Boot Manager (vBM) sends UUID, MAC address and SMBIOS data to the Boot Routing Service (BRS) in vCenter
3. BRS uses the Auto Deploy rules to find the target cluster
4. The Network Boot Service (NBS) provides the ESX image of this cluster via HTTPS
5. ESX is installed on the boot device and the host reboots
6. The configuration of the cluster is applied and the host is added to vCenter

So ZTP does not replace Auto Deploy completely. The rule engine is still in use, but PXE, TFTP and iPXE are gone.

**Comparison of the provisioning methods**

|                                 | Auto Deploy - stateless    | Auto Deploy - stateful    | Zero Touch Provisioning   |
| ------------------------------- | -------------------------- | ------------------------- | ------------------------- |
| Boot                            | iPXE, UEFI HTTPS since 9.1 | iPXE                      | UEFI HTTPS                |
| TFTP server                     | Required for iPXE          | Required                  | Not required              |
| ESX installed on disk           | No                         | Yes                       | Yes                       |
| Image                           | Auto Deploy                | vSphere Lifecycle Manager | vSphere Lifecycle Manager |
| vSphere Configuration Profiles  | No                         | Yes                       | Yes                       |
| Different images in one cluster | Yes                        | No                        | Yes                       |

## Requirements

- vCenter 9.1. I recommend 9.1.2, see limitations
- ESXi 8.0 U3 or later as target version
- UEFI firmware with HTTPS boot support. Legacy BIOS is not supported
- A boot device in each host, for example a mirrored M.2 device
- A cluster managed with a vSphere Lifecycle Manager image. Clusters with baselines cannot be used
- Port 443 from the management network of the hosts to vCenter
- DNS entries for vCenter and all new hosts
- DHCP is optional. It is only required if the firmware does not support a static IP configuration for HTTPS boot

Secure Boot and TPM are supported.

## Prepare the cluster in vCenter

**Create the cluster**

Create a new cluster in the vSphere Client and select the following options:

| Setting                                 | Value                        |
| --------------------------------------- | ---------------------------- |
| Image                                   | Create a new image           |
| Manage configuration at a cluster level | Enabled                      |
| ESX version                             | Your target version          |
| Vendor add-on                           | Add-on of your server vendor |

Add all required drivers to the image now, for example the NVIDIA vGPU host driver. Every host will be installed with exactly this image.

**Create the vSphere Configuration Profile**

ZTP also works without a configuration profile. In this case the host joins the cluster with a default configuration and you need to do the rest manually. So the profile is what makes it really zero touch.

1. Install and configure one host manually as a reference host, including VMkernel adapters, virtual switches and firewall
2. Import the configuration of the reference host in Cluster → Configure → Desired State → Configuration → Draft
3. Adjust the draft, run the precheck and apply it

The profile must contain the network configuration. Otherwise the hosts cannot come online after the installation.

**Check the installation disk**

This is the most important setting. By default ESX gets installed on the first disk in the order local, remote, USB. Check the following values in **esx – system – installer**:

| Property       | Default          | Comment                                            |
| -------------- | ---------------- | -------------------------------------------------- |
| first_disk     | local 			| Make sure that only your boot device matches       |
| overwrite_vmfs | false            | Not reliable before vCenter 9.1.2, see limitations |

For vSAN hosts with a lot of local NVMe SSDs it is recommended to specifiy the device like DELLBOSS.

## Enable Zero Touch Provisioning

1. Open Auto Deploy in the vSphere Client and enable the Auto Deploy and the vSphere Image Builder service
2. Go to the Clusters tab. New clusters are always set to Auto Deploy - stateful
3. Select the cluster and click **Enable Zero Touch Provisioning**
4. Wait until the tasks **Enable network boot** and **Create network bootbank** are finished


![Enable-ZTP.png](Enable-ZTP.png)


Now copy the boot URL from Auto Deploy → Configure → Zero Touch Provisioning. It looks like this:

```text
https://<vcenter-fqdn>/vmw/brs/vbmx64.efi
```



![Zero Touch Provisioning boot URL in vCenter](ztp-boot-url.png)


## Create the deploy rule

Go to Auto Deploy → Deploy Rules → New Deploy Rule:

| Step           | Value                                                              |
| -------------- | ------------------------------------------------------------------ |
| Name and hosts | Pattern for your hosts, for example vendor, model or serial number |
| Configuration  | **Host location** only                                             |
| Host location  | Your target cluster                                                |

The image and the configuration are taken from the cluster, so they do not need to be selected here.

New rules are inactive. Activate the rule and check the order, as the first matching rule wins. Specific rules need to be placed above general ones.

I recommend not using "All hosts" in production. The boot URL is the same for the whole vCenter, so every server which boots from it would be installed. Hosts without a matching rule are listed in the Discovered Hosts tab, from where you can check their attributes.

## Import the vCenter certificate

The server needs to trust the certificate of vCenter, because vCenter only provides HTTPS. With the default VMCA certificate the root CA needs to be imported into the UEFI firmware of each server.

1. Download the certificates from `https://<vcenter-fqdn>/certs/download.zip`
2. Open the win folder and take the file ending with .0.crt
3. Convert it to the DER format:

```shell
openssl x509 -outform der -in <certificate>.0.crt -out vcenter-root.der
```

Only use the CA certificate and not the machine certificate of vCenter.

If your vCenter uses a certificate of a CA which is already trusted by the firmware, this step can be skipped.

## Configure the boot URL on the server

**Option 1: Static configuration (Dell iDRAC, HP iLO,  ... )**

This option is recommended but requires an individual configuration of each server.
Dell OpenManage Enterprise and other Server Management tools offer profile options with invididual settings to automate this process.

Go to Configuration → BIOS Settings → Network Settings, disable all PXE devices and enable an HTTP device:

| Setting                        | Value                                       |
| ------------------------------ | ------------------------------------------- |
| DHCP                           | Disabled                                    |
| IP, subnet mask, gateway, DNS  | Management network of the host              |
| VLAN                           | Only if the port is tagged, see limitations |
| URI                            | Boot URL from vCenter                       |
| TLS Authentication Mode        | One Way                                     |
| Root Certificate Configuration | Upload of vcenter-root.der                  |

For a larger number of servers use OpenManage Enterprise, RACADM or Redfish instead of the UI. Otherwise you just moved the manual work from the ESX installer to the BIOS.

**Option 2: DHCP**

The DHCP server provides the boot URL. Only send it to UEFI HTTP clients, so that other devices in the same network are not affected. Example for dnsmasq:

```ini
# UEFI HTTP boot clients (x64)
dhcp-vendorclass=set:httpboot,HTTPClient:Arch:00016
dhcp-option-force=tag:httpboot,60,HTTPClient
dhcp-boot=tag:httpboot,https://vcenter.example.com/vmw/brs/vbmx64.efi
```

The certificate still needs to be imported on each server.

**Start the installation**

Use HTTP boot as a **one-time boot** and keep the local boot device as first entry in the boot order. This prevents a production host from being reinstalled by accident after a reboot.

## Verify the installation

The progress is visible in the remote console of the server and in the Recent Tasks panel as Host Network Boot Progress. When the host is part of the cluster, check the following points:

- Cluster → Updates → Image → Check Compliance
- Cluster → Configure → Desired State → Configuration → Check Compliance
- FQDN, IP address, NTP and DNS of the host
- Datastores and port groups

**CLI**

```shell
esxcli system version get
esxcli system boot device get
esxcli system settings encryption get
```

The last command shows if the TPM is used and if Secure Boot is enforced.

**Troubleshooting**

| Symptom                                       | Check                                                    |
| --------------------------------------------- | -------------------------------------------------------- |
| Server does not load the boot URL             | Root CA imported in DER format? TLS mode set to One Way? |
|                                               | Is the TLS version of vCenter supported by the firmware? |
|                                               | Name resolution and port 443 to vCenter                  |
| Host is listed in Discovered Hosts            | No active rule matches the host                          |
| Installation starts again and again           | CPU not supported, see limitations                       |
| Host is installed but not part of the cluster | Network configuration in the configuration profile       |
|                                               | VMCA used as subordinate CA? Fixed in vCenter 9.1.2      |

## Limitations with VCF 9.1

**No integration into the SDDC Manager workflow**

ZTP adds the host directly to a cluster in vCenter. VCF expects that a host is commissioned first and then assigned to a cluster by SDDC Manager. I did not find any documentation from Broadcom which combines both. This results in the following options:

| Environment                          | Usage of ZTP                                                                           |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| VVF or vCenter without SDDC Manager  | Directly into the target cluster                                                       |
| VCF, imported cluster                | Directly into the target cluster. Synchronize the inventory of SDDC Manager afterwards |
| VCF, cluster created by SDDC Manager | Only for the installation of ESX. Commission the host afterwards                       |
| First management domain              | Not possible without an existing vCenter 9.1. Use ISO or your own kickstart            |

For clusters created by SDDC Manager you can use a separate staging cluster **without** a configuration profile:

1. Install the host with ZTP into the staging cluster
2. Remove the host from the staging cluster
3. Check the requirements for commissioning: FQDN as host name, static IP, root password, certificate which matches the FQDN, only one NIC on the standard switch and no partitions on the data disks
4. Commission the host and add it to the target cluster as usual

This is not an officially documented workflow, so test it in your lab first. In this case ZTP only replaces the ISO installation.

**Configuration profiles in VCF clusters**

There are two known issues when hosts are added to VCF clusters with configuration profiles:

- Adding the host fails at "Remediate added host using VCP desired cluster configuration" ([KB 460989](https://knowledge.broadcom.com/external/article/460989))
- The service account of SDDC Manager is deleted on the host when the profile is applied, and the account is shown as disconnected ([KB 446151](https://knowledge.broadcom.com/external/article/446151))

**Older CPUs**

ZTP fails on CPUs which require an override during the installation, for example Broadwell and Skylake-SP like the Xeon Gold 6140. The parameter `--forceunsupportedinstall` is missing in the generated kickstart file, so the host ends in an installation loop. A fix is planned for a future release. Until then use the ISO or your own kickstart ([KB 461369](https://knowledge.broadcom.com/external/article/461369)).

**Further limitations**

- Rules can only target a cluster and not a folder
- Clusters with stateless hosts cannot be switched to ZTP. Move the hosts to a new cluster instead
- Switching back from ZTP deletes the network bootbank. For clusters with different images the rules are deactivated as well
- ZTP depends on vCenter. If vCenter is down, no host can be installed

## Benefits for VDI (Omnissa Horizon)

ZTP does not deploy virtual desktops and it does not make them faster. Instant clones and App Volumes are still responsible for this part. The benefits are on the host level:

**Scale out**

VDI clusters often consist of many identical hosts. This is the perfect scenario for one image and one configuration profile. As a desktop pool is assigned to a cluster, a new host can be used as soon as it has access to the same datastores and port groups.

**NVIDIA vGPU**

If the vGPU host driver is part of the cluster image, each new host starts with the correct driver version. This is important because the host driver and the driver in the golden image need to be compatible. Verify the driver with `nvidia-smi` and check that the graphics type is set to Shared Direct before you add the host to production. Use separate clusters for hosts with and without GPUs.

**Memory Tiering**

In 9.1 Memory Tiering can be configured with vSphere Configuration Profiles. So a new host can get its NVMe tier together with the rest of the configuration. More details can be found in my [Memory Tiering blog post](/2026/05/updates-in-memory-tiering-in-vcf91.html). Please note that Memory Tiering cannot be used with vGPU VMs.



**Best Practices**

| Environment                                    | Recommendation                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| Few hosts, rarely expanded                     | No, the preparation takes longer than the ISO installation         |
| Large VDI clusters on VVF or imported into VCF | Yes, best use case for ZTP and configuration profiles              |
| VDI clusters created by SDDC Manager           | Only for the ESX installation, the commissioning is still required |
| Branch offices with local VDI hosts            | Yes, if the servers are prepared with certificate and boot URL     |
| Replacement for Auto Deploy                    | Yes, plan the migration now                                        |

From my point of view ZTP is a big step forward compared to Auto Deploy, But the missing integration into SDDC Manager show that it is still the first version.

## Links

**Broadcom TechDocs: Using Zero Touch Provisioning**\
<https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/9-1/esx-installation-and-setup/installing-esxi/installing-esxi-using-vsphere-auto-deploy/using-zero-touch-provisioning.html>\
