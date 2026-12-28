---
title: "Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes"
date: 2023-05-21T12:52:00+02:00
lastmod: 2023-05-21T12:52:00+02:00
url: /2023/05/configuring-nsx-advanced-loadbalancer.html
params:
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-7717099005553705614"
---

VMware generally recommends using load balancer for VMware Horizon components to increase availability and scalability (<https://kb.vmware.com/s/article/2146312>).

In this post a AppVolumes Server load balancer will be set up for users with NSX ALB Basic Edition license. If you already own an Enterprise license of NSX ALB you can optionally use Advanced Features. The setup for Enterprise Edition license holders is documented at the AVI documentation page here:

<https://avinetworks.com/docs/latest/configure-avi-vantage-for-vmware-horizon/>.

Loadbalancing for AppVolumes is very important as without any Apps the production for the VDI platform is often down or affected. There is an alternative high availability mode for AppVolumes based on AppVolumes Agents registry keys. But this mode connects to one load balancer at the same time only. Timeout has to occur, which allows low level fault tolerance only. <https://kb.vmware.com/s/article/2091836>

The general setup of NSX ALB is documented in this blog post: [https://phisiescloud.com/2022/12/configuring-nsx-advanced-basic-edition.html](/2022/12/configuring-nsx-advanced-basic-edition.html)

## Create a new virtual Service

Select Advanced Setup, select a cloud and select a Routing context which is valid for your UseCase. How To create a cloud and a Routing context can be identified using the blog post above.

![Figure 1: Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes](configuring-nsx-advanced-loadbalan-01.png)

The TCP/ UDP profile is the default TCP-Proxy profile. The application profile is a custom one which is located below:

## Application profile

![Figure 2: Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes](configuring-nsx-advanced-loadbalan-02.png)

## Create Poolmember configuration

The following pool configuration will be used. You should install at least 2 AppVolumes servers.

Choose the appropriate logical router for your environment.

![Figure 3: Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes](configuring-nsx-advanced-loadbalan-03.png)

![Figure 4: Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes](configuring-nsx-advanced-loadbalan-04.png)

Pool member and timing configuration. Add the poolmember by IP and optional add an hostname. It is not allowed to add it by hostname only because that is not covered in the Basic license.

## Create Custom health monitor configuration

A custom health monitor will be implemented to check AppVolumes servers health status.

![Figure 5: Configuring NSX Advanced Loadbalancer Basic Edition for VMware AppVolumes](configuring-nsx-advanced-loadbalan-05.png)

That’s it. Click on save and the load balancer and service engines will be created
