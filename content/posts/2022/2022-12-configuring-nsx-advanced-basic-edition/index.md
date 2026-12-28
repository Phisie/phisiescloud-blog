---
title: "Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)"
date: 2022-12-30T23:09:00+01:00
lastmod: 2024-02-24T11:27:01+01:00
url: /2022/12/configuring-nsx-advanced-basic-edition.html
tags:
  - NSX
  - AVI
  - Unified Access Gateway
  - Advanced Loadbalancer
  - Horizon
  - VDI
  - AppVolumes
params:
  translation: /2022/12/installation-des-vmware-nsx-advanced.html
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-4261926434606089398"
---

Update: 2023/01/22: Added the general NSX ALB deployment tasks. I will also create more blog posts around the Basic Edition as there are some gaps in the documentation.

Since NSX for vSphere is end-of-life and the NSX-T integrated load balancer based on nginx will not be available in a future NSX(-T) release, there is a need to install Horizon load balancers for connection servers, unified access gateways or AppVolumes in NSX environments based on NSX Advanced Loadbalancer in Basic Edition.

Licensing is done using a points based scoring system for the AVI service cores of the load balancer.\
An NSX for Desktop license allows the usage depending on the licensed CCU quantities. The exact guidelines can be found here: https://avinetworks.com/docs/latest/nsx-alb-basic-edition/.

In this post a basic edition One-Arm loadbalancer will be deployed from scratch.

## Deployment

1. At first the Appliance needs to be Downloaded and deployed as an ova rollout of the AVI Connector. NSX based variables are not required.

   ![Figure 1: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-01.png)

2. After the ova rollout the first start configuration will be performed. Enter system settings like DNS and choose a multi-tenant mode.As a general start choose the Share IP route domain and the provider mode. Both options can be changed later by demand.

   ![Figure 2: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-02.png)

   Add the Cross for Setup Cloud after.

3. Optional: As the AVI Controller is existing as a standalone VM now, it is recommended to deploy two additional controller, as the controllers are necessary for important operations decisions for example failover in the Basic Edition.

   ![Figure 3: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-03.png)

   The additional nodes has to be deployed by ova initially like before. After ova deployment they can be added to the cluster

   ![Figure 4: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-04.png)

4. After the deployment of the Connector, the license edition will be changed from Enterprise to Basic

   Edit Service Engine Default Group -> Edit Default Group
   1. Turn on Legacy HA
   2. Set Memory Caching MB to 0
   3. Disable Health Monitoring Standby Engines

      ![Figure 5: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-05.png)

5. Import licenses: Administration --> Licensing and Basic Edition

   1. Adding a NSX license
   2. Check if the number of service cores has been increased

6. Adding NSX-T managers

This step is required in Basic Edition. A vCenter can be added directly only in Enterprise Edition.

7. Adding vCenter and NSX-T Manager:

It is necessary to attach vCenter and NSX-T Manager to the AVI controllers. This is done using a service account

![Figure 6: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-06.png)

![Figure 7: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-07.png)

8. Create a NSX-T Cloud. In this step, the Advanced Loadbalancer is integrated into NSX-T. The configuration is done under Infrastructure --> Clouds

   The AVI Serviceengine MGMT network as well as the NSX-T client and the network in which the load balancer is to be rolled out later are defined.

   ![Figure 8: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-08.png)

   ![Figure 9: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-09.png)
9. As a pre requisite before installing the Loadbalancer it is recommended to create an IP-Pool. Infrastructure --> Networks

   ![Figure 10: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-10.png)

   ![Figure 11: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-11.png)

This is required for the MGMT-network and all networks which require load balancing.

10. Create Virtual Service

    In this example a Connectionserver loadbalancer will be deployed with default settings. For settings specialisied for the connectionserver and other Horizon components, please refer to the other blogposts.
    1. Create Virtual Service
    2. Cloud „Cloud name"
    3. VRF Context: Tenant where the ServiceEngines should run
    4. For https based Services https will be used as Type using port 443 hinterlegt. The certificate selected should be one that covers the FQDN of the "connection server" service etc.
    5. The pool members are defined in the lower third. These can be e.g. the connection servers. The Basic Edition only supports the addition of pool members via IP address. DNS resolution is reserved for the Enterprise Edition

![Figure 12: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-12.png)

Create VIP. This is the IP-Address used by the clients to connect to the Loadbalancer.

![Figure 13: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-13.png)

![Figure 14: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-14.png)

Click Save to finish configuration.

In order for the load balancer to be accessible across networks after configuration, it is necessary to edit the VRF context (**Infrastructure** > **Cloud Resources** > **VRF Context**) to add static routes. For default route choose 0.0.0.0/0 and the gateway in this subnet where the VIP and the ServiceEngines are located.

![Figure 15: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-15.png)

11. In addition to the step above an IPAM profile is **optional** to automatically assign IP-Adresses, Routes and DNS servers.

![Figure 16: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-16.png)

![Figure 17: Configuring an NSX Advanced Basic Edition Loadbalancer for VDI UseCases (Horizon, AppVolumes)](configuring-nsx-advanced-basic-edi-17.png)

In summary, a simple Active Standby Loadbalancer based on the NSX Advanced Loadbalancer is now in operation. This post does not focus on health checks to detect the actual state of a web service.
