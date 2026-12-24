# Values for Telegraph's "Build a YAML" form

A fallback only. Use [the hosted file](REGISTRATION.md) if you can. The builder has two drawbacks, read from the portal's own page code on 24 December 2026:

- **It does not avoid the download.** "Proceed to register" opens the same form, which asks for the address of a hosted file.
- **It leaves out `intent_mapping`.** That part tells Telegraph which field holds the answer. All 120 of the newest registered files have it, and so does ours. A file from the builder would need it added by hand.

After filling it in, tap "Download YAML" and send the file to the project to be completed and hosted.

## 1. Basics

| Field | Value |
|---|---|
| Schema version | `1` (fixed) |
| Integration ID | `0`, only because the form refuses an empty box |
| Kind | `miner` |
| Protocol | `generic` |
| Slug | `intelmesh` |
| Name | `IntelMesh` |
| Description | Answers from official and openly available records, checked against a second source where one exists, with every source listed. |
| Repository | `https://github.com/pawansatoshi/IntelMesh` |
| Website, Documentation, Twitter, Discord | leave empty |

**About the Integration ID.** Nobody assigns it. Telegraph's [format page](https://anjoman.ai/docs/miners/yaml-config) says the field is optional and ignored, and accepts any whole number from 0. The real ID is the registration ID, which the chain gives you when you register. None of the 120 newest registered files has this field, so its absence from ours is correct.

## 2. Connection

| Field | Value |
|---|---|
| Base URL | `https://intelmesh.pawansatoshi.workers.dev` |
| Auth type | `none` |
| Additional injection points | none |
| Message path | `error.message` |
| Code path | `error.code` |
| Status path, Success values | leave empty |
| Rate limit / sec | `5` |
| Cache TTL | leave empty |
| Circuit threshold | `5` |
| Circuit cooldown (sec) | `30` |

## 3. Endpoints

Add eight endpoints in "manual" mode. For each one the endpoint path and the API endpoint path are the same, the method is `GET` and the price is `0.01`. Leave content type, base URL, multipart fields and the parameter map empty.

### 1. CVE_LOOKUP_CVSS

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/CVE_LOOKUP_CVSS` |
| Intent | `CVE_LOOKUP_CVSS` |
| Description | CVSS score, severity and references for one CVE, compared across NVD and the CVE Program. This product uses data from the NVD API but is not endorsed or certified by the NVD. |

Params JSON:

```json
{"query": {"required": [{"name": "cve_id", "type": "string", "intents": ["*"], "description": "One CVE identifier, for example CVE-2021-44228"}]}}
```

### 2. VULNERABILITY_TRIAGE_GENERAL

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/VULNERABILITY_TRIAGE_GENERAL` |
| Intent | `VULNERABILITY_TRIAGE_GENERAL` |
| Description | Ranks CVEs by confirmed exploitation, likelihood of exploitation and severity, with the reason for each place. Up to 10 CVEs per request. |

Params JSON:

```json
{"query": {"required": [{"name": "cve_id", "type": "string", "intents": ["*"], "description": "One or more CVE identifiers, separated by commas"}], "optional": [{"name": "internet_facing", "type": "boolean", "intents": ["*"], "description": "Whether the affected asset is reachable from the internet"}]}}
```

### 3. MACRO_ECONOMIC_INDICATOR_GENERAL

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/MACRO_ECONOMIC_INDICATOR_GENERAL` |
| Intent | `MACRO_ECONOMIC_INDICATOR_GENERAL` |
| Description | Unemployment, inflation and GDP growth for any World Bank economy, by year. Annual figures. The latest year can trail the current year by one or two. |

Params JSON:

```json
{"query": {"required": [{"name": "country", "type": "string", "intents": ["*"], "description": "Country name or ISO code"}], "optional": [{"name": "indicator", "type": "string", "intents": ["*"], "description": "unemployment rate, inflation or gdp growth"}, {"name": "year", "type": "integer", "intents": ["*"], "description": "Calendar year. Omit for the latest."}]}}
```

### 4. WEATHER_CHECK_TEMPERATURE

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/WEATHER_CHECK_TEMPERATURE` |
| Intent | `WEATHER_CHECK_TEMPERATURE` |
| Description | Current temperature from nearby stations checked against a model, forecasts for up to 10 days, and storm risk with official US alerts. Not for safety-critical decisions. Follow official warnings. |

Params JSON:

```json
{"query": {"required": [{"name": "location", "type": "string", "intents": ["*"], "description": "City, \"City, Country\", or latitude,longitude"}]}}
```

### 5. FX_NOW_EUR

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/FX_NOW_EUR` |
| Intent | `FX_NOW_EUR` |
| Description | Exchange rates and conversions checked across up to three central banks. Daily reference rates, not tradable live quotes. Check reference_date. |

Params JSON:

```json
{"query": {"optional": [{"name": "currency", "type": "string", "intents": ["*"], "description": "Quote currency per US dollar. Defaults to EUR."}]}}
```

### 6. FX_NOW_CAD

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/FX_NOW_CAD` |
| Intent | `FX_NOW_CAD` |
| Description | Exchange rates and conversions checked across up to three central banks. Daily reference rates, not tradable live quotes. Check reference_date. |

Params JSON:

```json
{"query": {"optional": [{"name": "currency", "type": "string", "intents": ["*"], "description": "Quote currency per US dollar. Defaults to CAD."}]}}
```

### 7. FX_NOW_SEK

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/FX_NOW_SEK` |
| Intent | `FX_NOW_SEK` |
| Description | Exchange rates and conversions checked across up to three central banks. Daily reference rates, not tradable live quotes. Check reference_date. |

Params JSON:

```json
{"query": {"optional": [{"name": "currency", "type": "string", "intents": ["*"], "description": "Quote currency per US dollar. Defaults to SEK."}]}}
```

### 8. CURRENCY_EXCHANGE_CONVERT

| Field | Value |
|---|---|
| Path and API endpoint path | `/v1/CURRENCY_EXCHANGE_CONVERT` |
| Intent | `CURRENCY_EXCHANGE_CONVERT` |
| Description | Exchange rates and conversions checked across up to three central banks. Daily reference rates, not tradable live quotes. Check reference_date. |

Params JSON:

```json
{"query": {"required": [{"name": "from_currency", "type": "string", "intents": ["*"], "description": "ISO 4217 code, for example EUR"}, {"name": "to_currency", "type": "string", "intents": ["*"], "description": "ISO 4217 code, for example EUR"}], "optional": [{"name": "amount", "type": "number", "intents": ["*"], "description": "Amount to convert. Defaults to 1."}]}}
```

## 4. Semantics

Signal mapping is optional: leave all three fields empty. They name one field for every answer, and our eight question types answer in different fields. Three of the 120 newest registered files also leave it out, and they are active.

Supported intents, all eight:

- `CVE_LOOKUP_CVSS`
- `VULNERABILITY_TRIAGE_GENERAL`
- `MACRO_ECONOMIC_INDICATOR_GENERAL`
- `WEATHER_CHECK_TEMPERATURE`
- `FX_NOW_EUR`
- `FX_NOW_CAD`
- `FX_NOW_SEK`
- `CURRENCY_EXCHANGE_CONVERT`

## 5. Advanced

Add no limitations. Choose "raw" for both schemas and paste these.

Input schema:

```json
{"type": "object", "properties": {"cve_id": {"type": "string", "description": "One CVE identifier, for example CVE-2021-44228. Used by CVE_LOOKUP_CVSS. One or more CVE identifiers, separated by commas. Used by VULNERABILITY_TRIAGE_GENERAL."}, "internet_facing": {"type": "boolean", "description": "Whether the affected asset is reachable from the internet. Used by VULNERABILITY_TRIAGE_GENERAL."}, "indicator": {"type": "string", "description": "unemployment rate, inflation or gdp growth. Used by MACRO_ECONOMIC_INDICATOR_GENERAL."}, "country": {"type": "string", "description": "Country name or ISO code. Used by MACRO_ECONOMIC_INDICATOR_GENERAL."}, "year": {"type": "integer", "description": "Calendar year. Omit for the latest. Used by MACRO_ECONOMIC_INDICATOR_GENERAL."}, "location": {"type": "string", "description": "City, \"City, Country\", or latitude,longitude. Used by WEATHER_CHECK_TEMPERATURE."}, "currency": {"type": "string", "description": "Quote currency per US dollar. Defaults to EUR. Used by FX_NOW_EUR. Quote currency per US dollar. Defaults to CAD. Used by FX_NOW_CAD. Quote currency per US dollar. Defaults to SEK. Used by FX_NOW_SEK."}, "from_currency": {"type": "string", "description": "ISO 4217 code, for example EUR. Used by CURRENCY_EXCHANGE_CONVERT."}, "to_currency": {"type": "string", "description": "ISO 4217 code, for example EUR. Used by CURRENCY_EXCHANGE_CONVERT."}, "amount": {"type": "number", "description": "Amount to convert. Defaults to 1. Used by CURRENCY_EXCHANGE_CONVERT."}}}
```

Output schema:

```json
{"type": "object", "properties": {"miner": {"type": "string", "description": "The service that answered."}, "intent": {"type": "string", "description": "The question type answered."}, "version": {"type": "string", "description": "Version of the service."}, "result": {"type": "object", "description": "The answer. Each question type fills its own fields.", "properties": {"cve_id": {"type": ["string", "null"], "description": "Returned by CVE_LOOKUP_CVSS."}, "cvss_score": {"type": ["number", "null"], "description": "Returned by CVE_LOOKUP_CVSS."}, "severity": {"type": ["string", "null"], "description": "Returned by CVE_LOOKUP_CVSS."}, "description": {"type": ["string", "null"], "description": "Returned by CVE_LOOKUP_CVSS."}, "published": {"type": ["string", "null"], "description": "Returned by CVE_LOOKUP_CVSS."}, "references": {"type": ["array", "null"], "description": "Returned by CVE_LOOKUP_CVSS.", "items": {"type": "string"}}, "cvss_base_score": {"type": ["number", "null"], "description": "Returned by VULNERABILITY_TRIAGE_GENERAL."}, "rate_pct": {"type": ["number", "null"], "description": "Returned by MACRO_ECONOMIC_INDICATOR_GENERAL."}, "temperature_c": {"type": ["number", "null"], "description": "Returned by WEATHER_CHECK_TEMPERATURE."}, "rate": {"type": ["number", "null"], "description": "Returned by FX_NOW_EUR, FX_NOW_CAD, FX_NOW_SEK."}, "converted_amount": {"type": ["number", "null"], "description": "Returned by CURRENCY_EXCHANGE_CONVERT."}}}, "verification": {"type": "object", "description": "Whether a second source agreed, and how that was checked."}, "provenance": {"type": "array", "description": "Every source read, with its address, license, time and SHA-256.", "items": {"type": "object"}}, "limitations": {"type": "array", "description": "What the answer does not cover.", "items": {"type": "string"}}, "served_at": {"type": "string", "description": "Time of the answer, ISO 8601."}, "ms": {"type": "integer", "description": "Milliseconds taken."}}}
```
