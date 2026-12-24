// What Telegraph's registration portal requires at the top level of a miner file. Telegraph's documentation calls both schemas
// optional, but on 24 December 2026 the portal refused our file without them, with exactly these three messages.
// Reads the text of a file whose top-level keys start in the first column. The other required keys are the ones the portal's
// own error list names, plus the ones all 120 of the newest registered files have.
const always=['version','kind','slug','name','base_url'],miner=['input_schema','output_schema']
export function portalErrors(text){
  const keys=new Set([...text.matchAll(/^([a-z_]+):/gm)].map(m=>m[1])),missing=k=>!keys.has(k),need=k=>`(root): ${k} is required`
  const schemas=/^kind: "?miner"?\s*$/m.test(text)?miner.filter(missing):[]
  return [...always.filter(missing).map(need),...(schemas.length?['(root): Must validate "then" as "if" was valid']:[]),...schemas.map(need)]
}
