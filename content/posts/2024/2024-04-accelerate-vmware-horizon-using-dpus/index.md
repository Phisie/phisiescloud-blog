---
title: "Accelerate VMware Horizon using DPUs and vSphere Distributed Services Engine"
date: 2024-04-08T18:13:00+02:00
lastmod: 2024-04-12T18:20:34+02:00
url: /2024/04/accelerate-vmware-horizon-using-dpus.html
tags:
  - VMware
  - NSX
  - DPU
  - AMD
  - Atos
  - Horizon
params:
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-8492885911862952367"
---

DPUs (Data Procesing units), formerly known as SmartNICs, have been on the horizon since 2022. But after the completion of Project Monterey, DPUs are being productized as the vSphere Distributed Services Engine in vSphere 8 and NSX 4.

Today, as DPUs offload more and more networking functions, it was conceivable that DPUs could also offload network intensive workloads in the EUC space, especially VDI and its application workloads.

I was part of the research team that looked at VDI workloads in conjunction with DPUs. We presented our findings at [VMware Explore 2023 Barcelona](https://event.vmware.com/flow/vmware/explore2023bcn/content/page/catalog?search=1770). The full video is available in the [VMware Explorevideo library](https://www.vmware.com/explore/video-library/video-landing.html?sessionid=1687278397880001kJqo&videoId=6340722324112).

## New Whitepaper published

Summarizing, the performance tests show an impressive result in accelerating networking performance while freeing up CPU resources on the physical ESXi servers. With the capabilities offered by the vSphere Distributed Services Engine and the AMD Pensando DPU, it was possible to validate increased performance for VDI environments moving forward.

In addition, simply adding the DPU into their compute nodes reduced certain attack vectors. In addition, given some of the density measurements observed, it will be possible to offer more vDesktops per physical node, which over time will allow to build infrastructure to provide the same level of scale but with a reduced footprint, which can result in benefits including less power consumption, less rack space, fewer physical servers, fewer switch ports, and lower licensing costs.

These results are detailed in a [white paper](https://www.amd.com/content/dam/amd/en/documents/pensando-business-docs/solution-brief/atos-networking-security-performance-with-vsphere-and-pensando.pdf) co-authored with AMD.

[Dowload the white paper as PDF here](https://www.amd.com/content/dam/amd/en/documents/pensando-business-docs/solution-brief/atos-networking-security-performance-with-vsphere-and-pensando.pdf)
