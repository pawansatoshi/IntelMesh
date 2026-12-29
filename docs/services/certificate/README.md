# Is this website certificate valid?

Tells you whether a website has a valid TLS certificate, and why not: expired, wrong name, self-signed or not from a trusted authority. It reads the certificate from the site itself and follows it to a root that Mozilla trusts. Useful for uptime checks and renewals. A valid certificate does not mean that a site is honest.

Telegraph Intent: `SSL_VERIFICATION_CERT`

## Guided demo

It takes about two minutes and needs no key or account. It is meant as the accessible equivalent of a demo video. Every link calls the live public service.

1. [`SSL_VERIFICATION_CERT?host=github.com`](https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=github.com)
   A valid certificate, with its issuer, expiry date and trusted root.
2. [`SSL_VERIFICATION_CERT?host=expired.badssl.com`](https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=expired.badssl.com)
   A public test site whose certificate expired in 2015. The reply is no, with the date.
3. [`SSL_VERIFICATION_CERT?host=wrong.host.badssl.com`](https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=wrong.host.badssl.com)
   A certificate issued for another name.
4. [`SSL_VERIFICATION_CERT?host=zzqxv-blorptang-wuggletron.com`](https://intelmesh.pawansatoshi.workers.dev/v1/SSL_VERIFICATION_CERT?host=zzqxv-blorptang-wuggletron.com)
   A site that does not exist. The service says that it could read nothing, and does not answer yes or no.

Every reply also has `provenance`, which lists the sources read, and `limitations`.

## Send your own question

host (the public host name of a website), required.

You get yes or no, the reasons, issuer, names covered, dates, days left, the trusted root, and whether an ordinary HTTPS connection agrees.

## In this repository

- Code: [`miners/certificate.mjs`](../../../miners/certificate.mjs)
- Registration file for Telegraph: [`intelmesh-certificate.yaml`](../../registration/single/intelmesh-certificate.yaml)
- Live cases, run in every release: [`deploy.yml` runs](https://github.com/pawansatoshi/IntelMesh/actions/workflows/deploy.yml)
- Record of every scheduled call since 24 December 2026: [live-record](../../live-record/README.md)

## Sources and limits

Sources: the website's own server, and Mozilla's list of trusted authorities (MPL 2.0).

Limits: revocation is not checked, so a revoked certificate is reported as valid, with that note. Port 443 only. For sites on Cloudflare's network the reply is yes or no without issuer or expiry date. A site that can't be reached gets a 503. On 29 December 2026 it agreed with Python's TLS library on all 15 websites that both could judge. Nobody outside the project has tested the service.
