# One DNS record type of a domain

Tells you whether a domain has a DNS record of a given type, what it holds, and whether it contains the value you expect. Two independent public resolvers are asked and compared. Useful before a mail, domain or certificate change. A broken or missing domain is reported as such.

Telegraph Intent: `DNS_RECORD_LOOKUP_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`DNS_RECORD_LOOKUP_GENERAL?name=gmail.com&record_type=MX&expected=gmail-smtp-in.l.google.com`](https://intelmesh.pawansatoshi.workers.dev/v1/DNS_RECORD_LOOKUP_GENERAL?name=gmail.com&record_type=MX&expected=gmail-smtp-in.l.google.com)
   Gmail's mail servers, and whether the expected one is among them.
2. [`DNS_RECORD_LOOKUP_GENERAL?name=zzqxv-blorptang-wuggletron.com&record_type=A`](https://intelmesh.pawansatoshi.workers.dev/v1/DNS_RECORD_LOOKUP_GENERAL?name=zzqxv-blorptang-wuggletron.com&record_type=A)
   A domain that does not exist (NXDOMAIN).
3. [`DNS_RECORD_LOOKUP_GENERAL?name=dnssec-failed.org&record_type=A`](https://intelmesh.pawansatoshi.workers.dev/v1/DNS_RECORD_LOOKUP_GENERAL?name=dnssec-failed.org&record_type=A)
   A test domain with a broken signature. The reply shows SERVFAIL and counts it as no usable record.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

name (domain) and record_type (A, AAAA, CNAME, MX, NS, TXT, SOA, CAA, SRV or PTR), both required. expected (a value to look for), optional.

You get yes or no, the records, the response code, whether both resolvers agree, whether the expected value is there, and the time to live.

## In this repository

- Code: [`miners/names.mjs`](../../../miners/names.mjs)
- Registration file for Telegraph: [`intelmesh-dns.yaml`](../../registration/single/intelmesh-dns.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: Cloudflare 1.1.1.1 and Google Public DNS, under their terms.

Limits: large sites give different addresses to different resolvers, so differing addresses are listed and not called an error. A resolver may hold an old answer until its time to live runs out. Nobody outside the project has tested the service.
