---
title: "Enhance vSAN Performance by enabling RDMA"
date: 2024-10-14T13:30:00+02:00
lastmod: 2024-10-14T13:30:00+02:00
url: /2024/10/enhance-vsan-performance-by-enabling.html
tags:
  - RDMA
  - VMware
  - Omnissa
  - Horizon
  - vSAN
  - Broadcom
params:
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-3257120391482917227"
---

Remote Direct Memory Access (RDMA) can significantly boost VMware vSAN's performance by enabling low-latency, high-throughput data transfers directly between the memory of different hosts. This reduces CPU overhead and enhances overall efficiency. By leveraging specifically, RoCE v2 (RDMA over Converged Ethernet), VMware vSAN can achieve improved IOPS and reduced latency, making it ideal for demanding workloads.

For VDI workloads, such as those managed by Omnissa/VMware Horizon, RDMA can significantly improve the user experience. By reducing the latency and increasing the throughput of data transfers, RDMA ensures that virtual desktops respond more quickly and smoothly, even under heavy load. This is particularly beneficial for environments with many users, as it helps maintain consistent performance and responsiveness.

However, not all hardware constellations support RDMA out of the box without performing specific configuration. The purpose of this article is to describe different configurations depending on the NIC hardware you are using.

## To check and enable RDMA these prerequisites are recommended

1. **Check NIC RDMA / RoCE HW compatibility.**
2. **Check if your Layer2 switches can process RDMA packets**
3. **Check BIOS if RDMA is enabled**
4. **Configure the NIC driver in ESXi to enable RoCE**

## Check NIC RDMA / RoCE HW compatibility.

Go to the VMware compatibility Guide <https://www.vmware.com/resources/compatibility> and check if your NIC is supported. RDMA should be listed in the Additional Features section

[Example Intel E810](https://www.vmware.com/resources/compatibility/detail.php?deviceCategory=rdmanic&productid=50084&vcl=true&ved=2ahUKEwjixrW0x42JAxWX2AIHHd2dIhwQFnoECBcQAQ&usg=AOvVaw30qbo7XSQonIODxMn9KsPo)

## Check if your Layer2 switches can process RDMA packets

Most enterprise grade switches can handle RDMA traffic. It can be required to enable RDMA/RoCEv2 in the switch config. Here is an config example of Dell S5212 switches running OS10:

```text
priority-flow-control on
priority-flow-control priority 3 no-drop
```

## Check BIOS if RDMA is enabled

Most NICs have their own section in the servers BIOS. Check if RDMA is enabled there. Here is an example of an Dell PowerEdge R640:

![Figure 1: Enhance vSAN Performance by enabling RDMA](enhance-vsan-performance-by-enabli-01.png)

![Figure 2: Enhance vSAN Performance by enabling RDMA](enhance-vsan-performance-by-enabli-02.png)

![Figure 3: Enhance vSAN Performance by enabling RDMA](enhance-vsan-performance-by-enabli-03.png)

## Configure the NIC driver in ESXi to enable RoCE

It might be required to configure the NIC driver of each NIC to enable RoCE v2 and the Data Center Bridging Mode. All steps will be performed in the ESXi console via SSH:

To view the parameters use the following command:

```shell
esxcli system module parameters list -m NICdrivername
```

Broadcom NICs:

```shell
esxcli system module parameters list -m bnxtnet
```

To set the parameters all NICs utilize individual commands. Based on the NIC the parameters can vary slightly. But this list should guide you through a broad part of the NIC HW-landscape.

### Broadcom

```shell
esxcli system module parameters set -m bnxtnet -p "disable_roce=0 disable_dcb=0"
```

### Intel

```shell
esxcli system module parameters set -m icen -p "RDMA=1,1"
esxcli system module parameters set -m irdman -p "ROCE=1,1"
```

### Marvell QLOGIC

```shell
esxcli system module parameters set -m qedentv “enable_roce=1”
```

### NVIDIA / Mellanox

```shell
esxcli system module parameters set -m nmlx5_core -p dcbx=3
```

## Enable vSAN RDMA

Finally, when all requirements are met, you can enable RDMA vSAN in the cluster level configuration in the vCenter console.

![Figure 4: Enhance vSAN Performance by enabling RDMA](enhance-vsan-performance-by-enabli-04.png)
