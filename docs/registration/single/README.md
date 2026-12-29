# One registration file per capability

Telegraph refuses every question type in a file when one of them fails its check, so each file here holds one capability. `scripts/build_single.py` writes the files, and `manifest.json` lists their SHA-256, question types and inputs.

Register a file from an address that names a commit, so that its content can never change. Never edit a file that has been registered. A new version gets a new slug.

`scripts/registration_check.py` downloads each file, compares its hash and asks every question type once at the live address. It runs in every release.

| File | What it answers |
|---|---|
| `intelmesh-fx.yaml` | US dollar to euro and krona, and conversions between currencies |
| `intelmesh-cve.yaml` | CVSS score of one vulnerability |
| `intelmesh-forecast.yaml` | Weather forecast for a place, first version. Telegraph rejected it on 29 December 2026 with 2 of 5 answers passed |
| `intelmesh-grid-price.yaml` | Hourly wholesale electricity price |
| `intelmesh-registry.yaml` | Official registration of a company |
| `intelmesh-dns.yaml` | One DNS record type of a domain |
| `intelmesh-vendor.yaml` | Supplier and tax number check |
| `intelmesh-storm.yaml` | Storm risk and official US alerts |
| `intelmesh-patch-order.yaml` | Which vulnerability to patch first |
| `intelmesh-wallet.yaml` | Coin or token balance of an address |
| `intelmesh-literature.yaml` | Papers by subject, title, author or DOI |
| `intelmesh-certificate.yaml` | Whether a website's TLS certificate is valid |
| `intelmesh-outlook.yaml` | Weather forecast for a place, after the repair |
