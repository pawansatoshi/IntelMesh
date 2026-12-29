// Writes miners/data/roots.mjs from the root certificates that ship with Node, which are Mozilla's list (MPL 2.0).
import {X509Certificate} from 'node:crypto'
import {rootCertificates} from 'node:tls'
import {writeFileSync} from 'node:fs'
const rows=rootCertificates.map(p=>new X509Certificate(p).subject.replaceAll('\n','|')+'\t'+p.replace(/-----[^-]+-----|\s/g,''))
writeFileSync(new URL('../miners/data/roots.mjs',import.meta.url),`// The certificate authorities that Mozilla trusts for websites, as shipped with Node ${process.version}. Mozilla Public License 2.0, https://www.mozilla.org/MPL/2.0/\n// Written by scripts/root_certificates.mjs. Each line is a name and its certificate in base64.\nexport const roots=String.raw\`${rows.join('\n')}\`.split('\\n')\n`)
console.log(rows.length,'roots')
