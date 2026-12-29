# CVSS score of one vulnerability

Severity of one known software vulnerability, for teams that decide what to fix. It reads the US National Vulnerability Database and the CVE Program, compares them, and gives the CVSS score, version, vector, description and references. An unknown number, or text without a CVE number, gets a clear refusal, not a guess.

Telegraph Intent: `CVE_LOOKUP_CVSS`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228`](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228)
   Log4Shell, scored 10 CRITICAL. `vector` shows why, and `verification` shows whether the two databases agree.
2. [`CVE_LOOKUP_CVSS?cve_id=CVE-1999-99999`](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-1999-99999)
   A number that neither database holds.
3. [`CVE_LOOKUP_CVSS?cve_id=log4shell`](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=log4shell)
   A nickname instead of a CVE number. The reply says what to send.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

cve_id, one CVE identifier, required.

You get the CVSS score, severity, version and vector, who assessed it, the description, references, and every source with its time and content hash.

## In this repository

- Code: [`miners/security.mjs`](../../../miners/security.mjs)
- Registration file for Telegraph: [`intelmesh-cve.yaml`](../../registration/single/intelmesh-cve.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: NIST National Vulnerability Database and its copy by Fraunhofer FKIE (US public domain), CVE Program (its terms of use). This product uses data from the NVD API but is not endorsed or certified by the NVD.

Limits: new CVEs may not have a score yet. One CVE per request. A score is not a patch order; our patch-order service ranks several CVEs. Nobody outside the project has tested the service.
