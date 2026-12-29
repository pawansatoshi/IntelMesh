# Supplier and tax number check

Checks a supplier before you pay: is the tax number valid, and does it belong to that name? It reads the EU's VAT service and the Norwegian company register, and compares the registered name with the supplier's. Without a tax number it says that a manual check is needed.

Telegraph Intent: `VENDOR_VERIFY_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`VENDOR_VERIFY_GENERAL?vendor=EQUINOR+ASA&vat_number=NO923609016MVA`](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=EQUINOR+ASA&vat_number=NO923609016MVA)
   Name, number and VAT registration match in the Norwegian register.
2. [`VENDOR_VERIFY_GENERAL?vendor=EQUINOR+ASA&vat_number=NO999999999MVA`](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=EQUINOR+ASA&vat_number=NO999999999MVA)
   The same name with a wrong number.
3. [`VENDOR_VERIFY_GENERAL?vendor=Tata+Consultancy+Services`](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=Tata+Consultancy+Services)
   No tax number. The decision is `review`, and the reply says what to ask the supplier for.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

vendor (supplier name), required. vat_number (with its country prefix), needed for a verdict.

You get whether the number is valid, the registered name and address, whether the name matches, a decision with the reason, and every source with its time and content hash.

## In this repository

- Code: [`miners/companies.mjs`](../../../miners/companies.mjs)
- Registration file for Telegraph: [`intelmesh-vendor.yaml`](../../registration/single/intelmesh-vendor.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: European Commission VIES (reuse with attribution), GLEIF (CC0 1.0), Brønnøysund Register Centre (NLOD 2.0).

Limits: EU, Northern Irish and Norwegian numbers only. The EU service depends on each country's register. On 29 December 2026 at about 06:20 UTC the Irish one did not answer, and our reply was a 503 that says so. Some countries do not disclose the name. Bank details, certifications and sanctions are not checked. Nobody outside the project has tested the service.
