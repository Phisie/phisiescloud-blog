---
title: "VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up"
date: 2024-07-07T19:27:00+02:00
lastmod: 2024-07-07T19:27:48+02:00
url: /2024/07/vcf-52-vsphere-80-u3-vsan-80-u3-nsx-42.html
tags:
  - VMware
  - NSX
  - VCF
  - Broadcom
  - vSAN
  - vSphere
params:
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-7049972408251440125"
---

VMware by Broadcom has announced the release of various versions of its VCF range. As there is a lot of new stuff, I thought I would give you a quick overview of my release highlights.

## VCF 5.2

VCF 5.2 introduces the ability to import existing brownfield vSphere and vSAN environments to benefit from the centralised lifecycle management of VCF. NSX-enabled environments cannot yet be imported, but this is expected in a future release.

![Figure 1: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-01.png)

## vSphere 8.0 U3

First great to mention feature is the “Partial Maintenance Mode” to introduce live patching, without host evacuation. This applies likely for Security patches, while Major releases still require the traditional maintenance mode.

![Figure 2: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-02.png)

Secondly vCLS runs more efficient than before as it needs 2 instead of 3 VMs and it doesn’t require a datastore to run.

![Figure 3: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-03.png)

At third managing ciphers on ESXI hosts is simplified.

![Figure 4: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-04.png)

## NSX 4.2

NSX 4.2 improves its Enhanced Datapath mode significantly vs. Standard Datapath.

![Figure 5: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-05.png)

Simultaneous connection for Tunnel endpoints between ESXi Hosts and Edges increases the performance significantly.

![Figure 6: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-06.png)

## vSAN 8.0 U3

vSAN 8.0 U3 introduces advanced Data Protection mechanics to meet protection requirements. vSAN Data Protection uses snapshots and is ideal for simple local recovery scenarios and data manipulation activities. It uses vSAN ESA’s snapshot engine to create point-in-time with retention lock mechanics. It is limited to a local vSAN datastore.

![Figure 7: VCF 5.2, vSphere 8.0 U3, vSAN 8.0 U3, NSX 4.2 Release Round Up](vcf-52-vsphere-80-u3-vsan-80-u3-ns-07.png)
