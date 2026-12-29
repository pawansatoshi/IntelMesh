# Which vulnerability to patch first

Puts up to 10 software vulnerabilities in the order to fix them, with a reason for each place. Known exploitation comes first, then the estimated chance of exploitation, then severity. So a flaw with a perfect 10 can come after one with 7.5 that attackers are more likely to use.

Telegraph Intent: `VULNERABILITY_TRIAGE_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`VULNERABILITY_TRIAGE_GENERAL?cve_id=CVE-2016-2183,CVE-2021-44228,CVE-2024-3094&internet_facing=true`](https://intelmesh.pawansatoshi.workers.dev/v1/VULNERABILITY_TRIAGE_GENERAL?cve_id=CVE-2016-2183,CVE-2021-44228,CVE-2024-3094&internet_facing=true)
   Three CVEs in order. Log4Shell is first because it is exploited. A CVSS 7.5 flaw ranks above a CVSS 10 one because its estimated chance of exploitation is higher.
2. [`VULNERABILITY_TRIAGE_GENERAL?cve_id=CVE-2016-2183`](https://intelmesh.pawansatoshi.workers.dev/v1/VULNERABILITY_TRIAGE_GENERAL?cve_id=CVE-2016-2183)
   One of them alone, with its priority tier and reasons.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

cve_id (one or more CVE identifiers, separated by commas), required. internet_facing (true or false), optional.

You get the order, an action and the reasons for each CVE, its CVSS and EPSS values, the rule used, and every source with its time and content hash.

## In this repository

- Code: [`miners/security.mjs`](../../../miners/security.mjs)
- Registration file for Telegraph: [`intelmesh-patch-order.yaml`](../../registration/single/intelmesh-patch-order.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: NIST National Vulnerability Database and its copy by Fraunhofer FKIE (US public domain), CVE Program and FIRST EPSS (their terms), CISA KEV and SSVC as carried in CVE records (CC0 1.0). Not endorsed or certified by the NVD.

Limits: up to 10 CVEs per request. The order follows our published rule and does not know your own protections. Estimated chances change daily, so the order can change. Nobody outside the project has tested the service.
