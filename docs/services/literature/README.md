# Papers by subject, title, author or DOI

Finds scholarly papers by subject, title, author or DOI, and gives real titles and identifiers. It searches four scholarly indexes, removes papers that an index marks as retracted, and shows where it looked. If nothing is found, or an index did not answer, it says so instead of inventing a citation.

Telegraph Intent: `ACADEMIC_SEARCH_GENERAL`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`ACADEMIC_SEARCH_GENERAL?query=CRISPR+base+editing+sickle+cell+disease`](https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?query=CRISPR+base+editing+sickle+cell+disease)
   Papers on one subject, each with a DOI you can open.
2. [`ACADEMIC_SEARCH_GENERAL?query=zzqxv+blorptang+wuggletron`](https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?query=zzqxv+blorptang+wuggletron)
   Nonsense words. The reply lists no papers and says which indexes it searched.
3. [`ACADEMIC_SEARCH_GENERAL?query=the+of+and`](https://intelmesh.pawansatoshi.workers.dev/v1/ACADEMIC_SEARCH_GENERAL?query=the+of+and)
   No subject at all.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

query, required. Phrases such as "since 2023" limit the dates.

You get up to about ten papers with title, authors, year, venue and DOI, the indexes searched, how many retracted papers were removed, and every source with its time and content hash.

## In this repository

- Code: [`miners/science.mjs`](../../../miners/science.mjs)
- Registration file for Telegraph: [`intelmesh-literature.yaml`](../../registration/single/intelmesh-literature.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: Crossref and Europe PMC (their terms), OpenAlex (CC0 1.0), arXiv metadata (CC0 1.0), DataCite (CC0 1.0).

Limits: titles and identifiers only, no abstracts. Replies can take 5 to 10 seconds. A famous paper can come back as a later copy: on 29 December 2026 "Attention is all you need" was listed first with a 2025 DOI, not the 2017 original. Retractions are removed only when an index has recorded them. Nobody outside the project has tested the service.
