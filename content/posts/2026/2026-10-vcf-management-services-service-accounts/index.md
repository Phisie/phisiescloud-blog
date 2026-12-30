---
title: "Resolve expired VCF Management Services service accounts in VCF 9.1"
date: 2026-10-04
url: /2026/10/vcf-management-services-service-accounts.html
tags:
  - VMware
  - Broadcom
  - VCF
  - vCenter
  - expired
---

The upgrade of VCF Automation or VCF Identity Broker stops in the precheck with a 401 error. In this case the vCenter service account of the VCF Management Services platform (VMSP) has most likely expired. This post shows how to identify the issue and how to resolve it, either with the script from Broadcom or manually.

**Agenda:**

1. Symptoms
2. Cause
3. Before you start
4. Option 1: Remediation script from Broadcom (KB 448804)
5. Option 2: Remediate the service account manually
6. Optional: Renew the Kubernetes secret
7. Check the result
8. Prevent the next expiration

## Symptoms

**VCF Automation / Identity Broker upgrade**

The platform health check fails with one or both of the following errors:

```text
Platform Health Check,Failed,Platform Health Check Error [platform-vmsp-platform-platform-vc-serviceaccount-http : Unexpected status code: 401 expected: 200, response body: "{\"type\":\"com.vmware.vapi.std.errors.unauthenticated\",\"value\":{\"error_type\":\"UNAUTHENTICATED\",\"challenge\":\"SIGN realm=\\\"<SHA1_THUMBPRINT>\\\",sts=\\\"https://<MGMT_VC_FQDN>/sts/STSService/vsphere.local\\\", Basic realm=\\\"vCenter\\\"\",\"messages\":[]}}"] [VCFMS-HEALTH-002]
```
![VCF Automation Upgrade Issue](issue.png)


```text
Platform Health Check,Failed,Platform Health Check Error [platform-vmsp-platform-platform-snapshots-snapshot : unable to create vSphere client: ServerFaultCode: Cannot complete login due to an incorrect user name or password.] [VCFMS-HEALTH-002]
```

VCFMS-HEALTH-002 is only a generic code for a failed health check. The important part is the name of the check in the brackets, here **vc-serviceaccount-http** and **snapshots-snapshot**.

**VCF Operations → Build → Lifecycle**

The lifecycle page shows this error:

```text
Http failure response for .../vcf-operations/plug/fleet-lcm/v1/system?bundleType=PATCH&status=REQUIRED: 500 OK
```

## Cause

The VMSP service account in VCF Management Services, VCF Automation or Identity Broker 9.0 has expired. The platform uses this account to log in to vCenter, for example for snapshots, storage and scaling of nodes. The name of the account starts with `svc-vcfsp-vc-`.

It is a regular account in the vCenter SSO domain, so the password policy of vCenter applies. By default passwords expire after 90 days.

## Before you start

1. **Create a backup** of vCenter and the VCF Management Services. Both options change SSO accounts or platform secrets
2. **Prepare the credentials:** vCenter SSO administrator, root of vCenter and vmware-system-user of the affected platform
3. **Identify the affected platform.** VCF Management Services, VCF Automation and Identity Broker 9.0 each have their own cluster. Run the steps on a control plane node of the cluster which reports the error

| Option | When to use | What happens to the account |
| --- | --- | --- |
| 1: Broadcom script | **Recommended**, first choice | A new service account is created |
| 2: Manual | The script fails or cannot be used | The existing account gets its password back |

## Option 1: Remediation script from Broadcom (KB 448804)

Download **service-account-remediation.sh** from [KB 448804](https://knowledge.broadcom.com/external/article/448804). It can be used for VCF Management Services and VCF Automation 9.0 and 9.1. For the upgrade of Identity Broker from 9.0 to 9.1 see [KB 445327](https://knowledge.broadcom.com/external/article/445327).

Copy the script to a control plane node:

```shell
scp service-account-remediation.sh vmware-system-user@<node-ip>:/home/vmware-system-user/
```

If the copy fails, add the parameter -O to use the legacy SCP protocol.

Connect to the node via SSH and run the script:

```shell
chmod +x /home/vmware-system-user/service-account-remediation.sh
/home/vmware-system-user/service-account-remediation.sh
```

The script asks for the credentials of a vCenter administrator and of vmware-system-user. If you need to confirm a certificate thumbprint, compare it with the certificate of your vCenter first.

Repeat this for each VCF instance and continue with [Check the result](#check-the-result).

## Option 2: Remediate the service account manually

The idea is simple: the password is still stored in the Kubernetes secret of the vSphere CSI driver. Read it from there and set exactly the same password in vCenter again. So the secret does not need to be changed.

**1. Connect to the control plane node**

```shell
ssh vmware-system-user@<node-ip>
sudo -i
export KUBECONFIG=/etc/kubernetes/admin.conf
```

**2. Check the logs of the CSI driver**

The names of the pods are different in each environment, so list them first:

```shell
kubectl -n kube-system get pods | grep vsphere-csi
```

```shell
kubectl -n kube-system logs <vsphere-csi-controller-pod> -c vsphere-csi-controller --previous --tail=300
kubectl -n kube-system logs <vsphere-csi-node-pod> -c vsphere-csi-node --previous --tail=300
```

Look for login errors to vCenter. The parameter --previous shows the logs of the crashed container. If the container has not been restarted yet, remove it.

**3. Read the secret**

Check that the secret contains the key csi-vsphere.conf:

```shell
kubectl -n kube-system get secret vsphere-config-secret -o json | jq -r '.data | keys[]'
```

Export the configuration. With umask 077 only root can read the file:

```shell
umask 077
kubectl -n kube-system get secret vsphere-config-secret -o jsonpath='{.data.csi-vsphere\.conf}' | base64 -d > /root/csi-vsphere.conf
```

Show the vCenter and the service account without the password:

```shell
grep -Ei '^\[VirtualCenter|^user[[:space:]]*=|^port[[:space:]]*=|^insecure-flag[[:space:]]*=|^datacenters[[:space:]]*=' /root/csi-vsphere.conf
```

Note the user, as it is needed in the next step. Now show the password:

```shell
grep -Ei '^password[[:space:]]*=' /root/csi-vsphere.conf
```

The quotation marks around the value are not part of the password.

**4. Reset the password in vCenter**

Connect to the vCenter from the configuration file via SSH as root and open the shell. Check the account first:

```shell
/usr/lib/vmware-vmafd/bin/dir-cli user find-by-name \
  --account <svc-vcfsp-vc-xxxxxx> \
  --level 2 \
  --login administrator@<sso-domain>
```

Then reset the password:

```shell
/usr/lib/vmware-vmafd/bin/dir-cli password reset \
  --account <svc-vcfsp-vc-xxxxxx> \
  --login administrator@<sso-domain>
```

Enter the account name without the domain. The command asks for the password of the administrator first and then for the new password of the service account. **Use the password from the secret here.** Both passwords are entered in the prompt, so they do not end up in the shell history.

**5. Restart the CSI driver**

Go back to the control plane node and restart the controller:

```shell
kubectl -n kube-system rollout restart deployment/vsphere-csi-controller
kubectl -n kube-system rollout status deployment/vsphere-csi-controller --timeout=10m
```

Afterwards restart the node pods:

```shell
kubectl -n kube-system rollout restart daemonset/vsphere-csi-node
kubectl -n kube-system rollout status daemonset/vsphere-csi-node --timeout=15m
```

Wait until all pods are running:

```shell
watch -n 5 'kubectl -n kube-system get pods | grep vsphere-csi'
```

If the health check still fails, run the script from option 1 again. Broadcom describes this combination in [KB 462071](https://knowledge.broadcom.com/external/article/462071): reset the password first, then run the script.

## Optional: Renew the Kubernetes secret

This is only necessary if the password in the secret is not the same as in vCenter, for example because a new password has been set.

Please note that the CSI driver is not the only consumer. The secrets **vsphere-cloud-secret** (kube-system) and **vcf-runtime-vsphere-secret** (vmsp-platform) also contain credentials for vCenter. If you set a new password, the steps below only update the CSI driver. That is why I recommend keeping the existing password or using the script.

Save the current secret and export the configuration again:

```shell
umask 077
kubectl -n kube-system get secret vsphere-config-secret -o yaml > /root/vsphere-config-secret.bak.yaml
kubectl -n kube-system get secret vsphere-config-secret \
  -o jsonpath='{.data.csi-vsphere\.conf}' | base64 -d \
  > /root/csi-vsphere.conf
```

Change the password in the file:

```shell
vi /root/csi-vsphere.conf
```

Apply the secret:

```shell
kubectl -n kube-system create secret generic vsphere-config-secret \
  --from-file=csi-vsphere.conf=/root/csi-vsphere.conf \
  --dry-run=client -o yaml | \
kubectl -n kube-system apply -f -
```

Check the resource version. It changes when the secret has been updated:

```shell
kubectl -n kube-system get secret vsphere-config-secret \
  -o jsonpath='{.metadata.name}{" resourceVersion="}{.metadata.resourceVersion}{"\n"}'
```

Restart the CSI driver afterwards as described in option 2, step 5.

## Check the result

1. All vsphere-csi pods are running and the logs do not show new login errors
2. The lifecycle page in VCF Operations opens without the error 500
3. The precheck of the upgrade is successful. Run it again before you retry the upgrade

The exported files contain the password in plain text. Delete them when everything is working:

```shell
rm -f /root/csi-vsphere.conf /root/vsphere-config-secret.bak.yaml
```

## Prevent the next expiration

If your security policy allows it, disable the password expiration for this account in vCenter:

```shell
/usr/lib/vmware-vmafd/bin/dir-cli user modify \
  --account <svc-vcfsp-vc-xxxxxx> \
  --password-never-expires \
  --login administrator@<sso-domain>
```

This does not repair a password which is already expired, so reset it first. After using the script, check the name of the account again, because it has changed.

If this is not allowed, check the service accounts before each upgrade. Otherwise you will see the same error again after 90 days.

## Links

**KB 448804: Remediate the vCenter service account for VCF Management Services and VCF Automation**\
<https://knowledge.broadcom.com/external/article/448804>\
**KB 462071: VCFMS-HEALTH-002 due to an expired vCenter service account**\
<https://knowledge.broadcom.com/external/article/462071>\
**KB 445327: Identity Broker upgrade precheck failing from 9.0 to 9.1**\
<https://knowledge.broadcom.com/external/article/445327>\
**KB 367383: Password expiration for a specific SSO user in vCenter**\
<https://knowledge.broadcom.com/external/article/367383>\