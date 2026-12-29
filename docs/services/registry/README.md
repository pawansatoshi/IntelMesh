# Official company registration

Official registration details of a company, for onboarding and counterparty checks: legal name, number, status, address and incorporation date. It reads the global LEI register, and the national registers of Norway and France. If nothing is found, it says what was searched and that this proves nothing.

Telegraph Intent: `CORPORATE_REGISTRY_LOOKUP_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Equinor+ASA&jurisdiction=Norway`](https://intelmesh.pawansatoshi.workers.dev/v1/CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Equinor+ASA&jurisdiction=Norway)
   The Norwegian national register, confirmed by the global LEI register. `other_candidates` lists similar names.
2. [`CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Danone&jurisdiction=France`](https://intelmesh.pawansatoshi.workers.dev/v1/CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Danone&jurisdiction=France)
   The same with the French register.
3. [`CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Qwzxv+Nonexistent+Holdings&jurisdiction=Germany`](https://intelmesh.pawansatoshi.workers.dev/v1/CORPORATE_REGISTRY_LOOKUP_GENERAL?company=Qwzxv+Nonexistent+Holdings&jurisdiction=Germany)
   A made-up company. The reply says that nothing was found, where it looked, and why this is not proof.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

company (name, company number or LEI), required. jurisdiction (country name or ISO code), optional.

You get the legal name, registration number, LEI, status, address and incorporation date where published, other candidates, and every source with its licence, time and content hash.

## In this repository

- Code: [`miners/companies.mjs`](../../../miners/companies.mjs)
- Registration file for Telegraph: [`intelmesh-registry.yaml`](../../registration/single/intelmesh-registry.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: GLEIF (CC0 1.0), Brønnøysund Register Centre (NLOD 2.0), Annuaire des Entreprises (Licence Ouverte 2.0).

Limits: outside Norway and France, only companies with a Legal Entity Identifier are covered. An active registration does not show financial health. Directors and owners are not included. Nobody outside the project has tested the service.
