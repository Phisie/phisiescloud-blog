---
title: "VMware Aria Hub & Graph: Next Gen Multi-cloud Management"
date: 2022-12-05T17:25:00+01:00
lastmod: 2022-12-05T18:20:52+01:00
url: /2022/12/vmware-aria-hub-graph-next-gen-multi.html
params:
  bloggerId: "tag:blogger.com,1999:blog-285661658300841131.post-1735465280487294971"
---

Today VMware held a multi-cloud briefing announcing Aria Hub and Graph as a Multi Cloud visibility and organisation and tool. It is designed to ease multi-cloud management by providing information which supports the operational and financial efficiency of workloads.

It pulls metadata of cloud platforms / tenants. It is able to utilize multiple data sources like native public cloud workloads and on Premise infrastructures managed by VMware software. Major public cloud providers and also VMware based Cloud platforms are supported. (see image below)

![Figure 1: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-01.png "(Source: VMware multi-cloud briefing, 12.05.2022)")

In general Aria Graph is the back-end, which collects all inventory, detects changes based on tasks like deploying or reconfiguring services. Aria Hub provides the APIs to connect to the cloud ecosystems.

Metadata may be pulled from cloud native like AWS EC2. But a major increase of data sources is the ability to pull metadata from VMware's portfolio like Aria Operations, Aria cost, Aria Automation, NSX etc.

There will be also an open Collector SDK available in the future to integrate with other partner ecosystems / smaller public cloud service providers.

Currently Aria Hub and Graph are SaaS only, but there may be option to operate it OnPrem Service in the future.

## Technical UseCase Examples

The following image, introduces the general overview page of Aria Hub.

On the left there is a view of the cloud platforms an its percentage of each service. The mid section of the interface contains a cost statement of each platform an while the bottom area consists of availability and performance metrics of the services. There is a steady check of conformity regarding to Security and compliance standards. The right area describes current events and optimization detected by components like NSX or Aria Operations.

![Figure 2: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-02.png "(source: VMware multi-cloud briefing, 12.05.2022)")

### Inventory View

The inventory view allows a detailed overview based on Virtual Machine and infrastructure based assets like in the image below. It also outlines the relationship between components.

![Figure 3: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-03.png "(source: VMware multi-cloud briefing, 12.05.2022)")

## Migration planning

Aria Hubs key feature is it also to support the cloud migration planning of workloads. Based on its collected metadata it can outline based on the relationship between workloads which workloads should be migrated together. This includes technical requirements but also economic requirements.

![Figure 4: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-04.png "(source: VMware multi-cloud briefing, 12.05.2022)")

Based on the individual result of the initial workload migration initiative, Aria Hub allows to start a migration planning assessment, which involves several steps which are highly customizable, to allow organization specific migration approach.

![Figure 5: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-05.png "(source: VMware multi-cloud briefing, 12.05.2022)")

Like in the diagram above the migration steps can be defined individually. This tool won’t migrate the workloads technically, but helps in organization and preparation of these tasks.

![Figure 6: VMware Aria Hub & Graph: Next Gen Multi-cloud Management](vmware-aria-hub-graph-next-gen-mul-06.png "(source: VMware multi-cloud briefing, 12.05.2022)")

All in all VMware Aria Hub and Graph targets to ease workload management and handling in a multi-cloud world. Based on its capabilities, it can help to solve the current emerging multi-cloud challenges.
