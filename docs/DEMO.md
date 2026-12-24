# IntelMesh Miners · guided demo

About four minutes. This is the accessible equivalent of a demo video. Every link calls the live public service, and no key or account is needed. Answers change as the sources change.

Base address: https://intelmesh.pawansatoshi.workers.dev

1. **See what is running.** The [website](https://intelmesh.pawansatoshi.workers.dev) shares this address. [Health](https://intelmesh.pawansatoshi.workers.dev/v1/health) shows the deployed commit. [Miners](https://intelmesh.pawansatoshi.workers.dev/v1/miners) lists every service and its inputs.
2. **Two databases agree.** Ask for the severity of [CVE-2021-44228](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-2021-44228). The answer compares NVD with the CVE Program. Each source has its address, licence, time and a hash of what it returned.
3. **A valid number under the wrong name.** [Google Ireland Limited](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=Google+Ireland+Limited&vat_number=IE6388047V) matches its VAT number. [Acme Widgets](https://intelmesh.pawansatoshi.workers.dev/v1/VENDOR_VERIFY_GENERAL?vendor=Acme+Widgets&vat_number=IE6388047V) with the same number is reported as a conflict.
4. **Papers beyond medicine.** Search for [a named computer science paper](https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?query=Reversible+multi-agent+reasoning+for+knowledge-enhanced+multi-hop+QA). It returns the title and a DOI. In our [Telegraph run](telegraph/PAID-RUN.md), the two top-listed Miners asked for this paper searched only PubMed and did not find it.
5. **A blockchain fact at one block.** [UNI total supply](https://intelmesh.pawansatoshi.workers.dev/v1/TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL?token=UNI) is read at a finalized block. The answer shows which public nodes responded and whether they agree. When nodes are busy, it may rest on one and says so.
6. **Forecast.** [Mumbai, next 24 hours](https://intelmesh.pawansatoshi.workers.dev/v1/WEATHER_FORECAST_GENERAL?location=Mumbai&window_hours=24). Rain probability is empty because the source does not give it there. The service says so instead of guessing.
7. **Refusals.** [log4shell](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=log4shell) is not a CVE number and returns a 400 with the reason. [CVE-1999-99999](https://intelmesh.pawansatoshi.workers.dev/v1/CVE_LOOKUP_CVSS?cve_id=CVE-1999-99999) does not exist and returns a 404.

For all 74 checks on the entered Miners, see the [release run for the live commit](https://github.com/pawansatoshi/IntelMesh/actions/runs/51516459274), where 73 passed, and the [run on the previous commit](https://github.com/pawansatoshi/IntelMesh/actions/runs/51513332160) with the same service code, where all 74 passed.
