export function roundFare(value: number) {
  // Evita subir mais R$ 5 por ruído de ponto flutuante em um múltiplo exato.
  return Math.ceil(value / 5 - Number.EPSILON * (value / 5)) * 5
}

export function parse(raw: string, required = false, integer = false) {
  const value = raw.trim()
  if (!value && !required) return 0
  if (!(integer ? /^\d+$/ : /^\d+(?:[.,]\d+)?$/).test(value)) return NaN
  const number = Number(value.replace(',', '.'))
  return number <= Number.MAX_SAFE_INTEGER ? number : NaN
}

export interface Trip {
  returnType?:string; pickup:number; outbound:number; extra:number; back?:number; margin:number
  efficiency:number; liter:number; wear?:number; toll:number; parking:number
  hours:number; minutes:number; wait:number; waitMin:number
  rate:number; waitRate?:number; friend?:number
}

export function remuneration(t:Trip) {
  return (t.hours + t.minutes / 60) * t.rate +
    (t.wait + t.waitMin / 60) * (t.waitRate ?? t.rate)
}

export function calculate(t:Trip) {
  const km = t.pickup + t.outbound + t.extra + (t.back ?? 0)
  const fuel = km / t.efficiency * t.liter
  const wear = km * (t.wear ?? 0)
  const cost = fuel + wear + t.toll + t.parking
  const time = remuneration(t)
  const suggested = cost + time
  const min = Math.max(0, km - t.margin)
  const max = km + t.margin
  const variable = t.liter / t.efficiency + (t.wear ?? 0)
  return {km, fuel, wear, cost, time, suggested, min, max,
    low: suggested - (km - min) * variable,
    high: suggested + t.margin * variable,
    friend: t.friend === undefined ? undefined : cost + t.friend}
}

export const money = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format
export const distance = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:8}).format

export function proposal(t:Trip, price:number, limit?:number) {
  const includes = [t.back && t.returnType === 'with' ? 'ida e volta' : 'ida']
  const wait = [t.wait && `${t.wait}h`, t.waitMin && `${t.waitMin} min`].filter(Boolean).join(' ')
  if (wait) includes.push(`${wait} de espera`)
  if (t.toll) includes.push('pedágio')
  if (t.parking) includes.push('estacionamento')
  const scope = new Intl.ListFormat('pt-BR').format(includes)
  const cap = limit === undefined ? '' : `\nValor fechado para até ${distance(limit)} km de percurso total.`
  return `Olá! A viagem particular fica em ${money(price)}.\nO valor inclui ${scope}.${cap}`
}
