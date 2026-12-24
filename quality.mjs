// A bounded numerical subset of TASK_EXECUTION_QUALITY_GENERAL.
// Integer inputs keep all sums exact. Compare fractional results by cross multiplication.
function requireValid(ok) {
  if (!ok) throw new TypeError('Invalid numerical task or result')
}

function record(value, required, optional = []) {
  requireValid(value && typeof value === 'object' && !Array.isArray(value))
  requireValid(required.every(key => Object.hasOwn(value, key)))
  requireValid(Object.keys(value).every(key => required.includes(key) || optional.includes(key)))
  return value
}

function micros(n) {
  requireValid(Number.isFinite(n) && Math.abs(n) <= 1e9)
  const rounded = Math.round(n * 1e6)
  requireValid(rounded / 1e6 === n)
  return BigInt(rounded)
}

function quantity(operation, values) {
  const xs = values.slice().sort((a,b) => a-b)
  const n = xs.length
  const last = xs[n-1]
  switch (operation) {
    case 'minimum': return [xs[0], 1]
    case 'maximum': return [last, 1]
    case 'range': return [last-xs[0], 1]
    case 'sum': return [xs.reduce((a,b) => a+b), 1]
    case 'mean': return [xs.reduce((a,b) => a+b), n]
    case 'median': return [xs[Math.floor((n-1)/2)]+xs[Math.floor(n/2)], 2]
    default: throw new TypeError('Unknown operation')
  }
}

export function quality(input) {
  const {task, result} = record(input, ['task','result'])
  requireValid(typeof task === 'string' && typeof result === 'string')
  const {operation, values, tolerance, unit} = record(JSON.parse(task),
    ['operation','values','tolerance','unit'])
  const answer = record(JSON.parse(result), ['value'], ['unit'])
  const units = ['m','s','kg']
  requireValid(units.includes(unit) && (answer.unit === undefined || units.includes(answer.unit)))
  requireValid(Array.isArray(values) && values.length >= 1 && values.length <= 512)
  requireValid(values.every(x => Number.isSafeInteger(x) && Math.abs(x) <= 1000000))
  const limit = micros(tolerance)
  requireValid(limit >= 0n)
  const [num, den] = quantity(operation, values)
  const delta = micros(answer.value) * BigInt(den) - BigInt(num) * 1000000n
  const target = 'Expected ' + (num % den === 0 ? num/den : num+'/'+den) + ' ' + unit + '. '
  if ((delta < 0n ? -delta : delta) > limit * BigInt(den))
    return {verdict:'fails', score:0, reason:target+'Value outside absolute tolerance.'}
  if (answer.unit === undefined)
    return {verdict:'partially_satisfies', score:5, reason:target+'Value within tolerance but unit missing.'}
  if (answer.unit !== unit)
    return {verdict:'fails', score:0, reason:target+'Incorrect unit.'}
  return {verdict:'satisfies', score:10, reason:target+'Value within tolerance and unit matches.'}
}
