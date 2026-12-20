import {readFileSync, writeFileSync, statSync} from 'node:fs'
import {randomInt, randomUUID, createHash} from 'node:crypto'
import {quality} from '../quality.mjs'

function check(ok) {
  if (!ok) throw Error('Invalid or inconsistent review data')
}

function read(path) {
  check(statSync(path).size <= 2_000_000)
  return JSON.parse(readFileSync(path,'utf8'))
}

// This function also runs inside the isolated reviewer page.
function validate(packet, draft, complete = false) {
  const exact = (x, names) => x && typeof x === 'object' && !Array.isArray(x)
    && Object.keys(x).sort().join('|') === names && !Object.keys(x).some(k=>k.includes('|'))
  if (!exact(draft,'packet|reviews') || draft.packet !== packet.id ||
      !Array.isArray(draft.reviews) || draft.reviews.length > packet.items.length ||
      (complete && draft.reviews.length !== packet.items.length) ||
      !draft.reviews.every((r,i)=>exact(r,'id|score') && r.id === packet.items[i].id &&
        [0,5,10,'unsure'].includes(r.score))) throw Error('Invalid draft')
  return draft.reviews
}

function demo() {
  const rows = []
  for (const [i,operation] of ['mean','median','minimum','maximum','sum','range'].entries()) {
    for (let j=0;j<6;j++) {
      const a = i*13 - j*4
      const unit = ['m','s','kg'][(i+j)%3]
      const values = [a+6,a,a+3]
      const target = [a+3,a+3,a,a+6,3*a+9,6][i]
      const tolerance = [0.25,0.01,0.5][i%3]
      const value = target + [0,tolerance,-tolerance,tolerance+0.000001,0,0][j]
      rows.push({task:{operation,values,unit,tolerance},
        result:j===4 ? {value} : {value,unit:j===5 ? (unit==='s'?'kg':'s') : unit}})
    }
  }
  return rows
}

function judge({task,result}) {
  return quality({task:JSON.stringify(task),result:JSON.stringify(result)})
}

function build(rows, synthetic) {
  check(Array.isArray(rows) && rows.length && rows.length <= 144)
  const seen = new Set()
  const items = rows.map(row=>{
    check(Object.keys(row).sort().join(',')==='result,task' && Object.keys(row).length===2)
    judge(row)
    const {task,result} = row
    const key = JSON.stringify([task.operation,[...task.values].sort((a,b)=>a-b),
      task.unit,task.tolerance,result.value,result.unit])
    check(!seen.has(key))
    seen.add(key)
    return {id:randomUUID(),task,result}
  })
  for (let i=items.length-1;i>0;i--) {
    const j=randomInt(i+1)
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  const id=createHash('sha256').update(JSON.stringify({synthetic,items})).digest('hex')
  return {id,synthetic,items}
}

try {
  const [mode,path,extra] = process.argv.slice(2)
  check(!extra)
  const template = readFileSync(new URL('numerical.html', import.meta.url),'utf8')
  if (mode==='build') {
    const packet = build(path ? read(path) : demo(), !path)
    const html = template.replace('/*VALIDATE*/',validate.toString())
      .replace('/*PACKET*/',JSON.stringify(packet).replaceAll('<','\\u003c'))
    writeFileSync('private/Numerical.html',html,{flag:'wx',mode:0o600})
    console.log('Prepared',packet.items.length,'cases. Keep the original HTML for audit.')
  } else {
    check(mode==='audit' && path)
    const html=readFileSync('private/Numerical.html','utf8')
    const packet=JSON.parse(html.match(/^const packet = (.+)$/m)[1])
    const {synthetic,items,id}=packet
    check(createHash('sha256').update(JSON.stringify({synthetic,items})).digest('hex')===id)
    const reviews=validate(packet,read(path),true)
    const results=reviews.map(({id,score},i)=>({id,score,reference:judge(items[i]).score}))
    console.log(JSON.stringify({synthetic,packet:id,results},null,2))
  }
} catch {
  console.error('Review failed. Check input, packet, completeness and output path. Existing files are protected.')
  process.exitCode=1
}
