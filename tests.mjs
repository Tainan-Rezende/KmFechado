import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, parse, proposal, roundFare } from './quote.ts'

test('preço redondo em múltiplos de cinco, preservando valores exatos', () => {
  assert.equal(roundFare(152.64),155)
  assert.equal(roundFare(155),155)
  assert.deepEqual([157.64,198.32,150,150.01,150.00000000000003,0].map(roundFare),
    [160,200,150,155,150,0])
})

const trip = {
  pickup:10, outbound:75, extra:0, back:75, margin:0,
  efficiency:10, liter:4.5, wear:0.45, toll:16, parking:0,
  hours:3, minutes:0, wait:4, waitMin:0, rate:25
}

test('exemplo e retorno único', () => {
  const q = calculate(trip)
  assert.deepEqual([q.km,q.cost,q.suggested],[160,160,335])
  assert.equal(calculate({...trip,back:undefined}).km,85)
  assert.equal(calculate({...trip,wear:undefined}).cost,88)
})

test('margem mantém despesas e tempo', () => {
  const q = calculate({...trip,extra:40,margin:10})
  assert.deepEqual([q.min,q.max,q.low,q.suggested,q.high],[190,210,362,371,380])
  assert.equal(calculate({...trip,margin:300}).min,0)
})

test('amigo, espera e texto externo', () => {
  const t = {...trip,waitRate:20,waitMin:30,friend:50,returnType:'with'}
  const q = calculate(t)
  assert.equal(q.suggested,325)
  assert.equal(q.friend,210)
  assert.equal(proposal(t,q.friend,170).replaceAll('\u00a0',' '),
    'Olá! A viagem particular fica em R$ 210,00.\nO valor inclui ida e volta, 4h 30 min de espera e pedágio.\nValor fechado para até 170 km de percurso total.')
})

test('210 km, espera zerada e tarifa de direção separada', () => {
  const data = {...trip, pickup:5, outbound:100, extra:5, back:100, margin:5,
    efficiency:11, liter:4.09, wear:undefined, toll:0, parking:5,
    minutes:30, rate:0, wait:0, waitRate:20}
  const q = calculate(data)
  assert.equal(q.time,0)
  assert.equal(q.suggested.toFixed(2),'83.08')
  const paid = calculate({...data,rate:20,friend:40})
  assert.equal(paid.suggested.toFixed(2),'153.08')
  assert.equal(paid.friend.toFixed(2),'123.08')
})

test('entrada decimal e inválidos', () => {
  assert.equal(parse('4,50'),4.5)
  for (const value of ['','-1','1e2','4,5.0']) assert.ok(Number.isNaN(parse(value,true)))
  assert.ok(Number.isNaN(parse('1,2',false,true)))
})
