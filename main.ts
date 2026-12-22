import { calculate, distance, money, parse, proposal, remuneration, roundFare, type Trip } from './quote.ts'

const config = {
  name: 'KmFechado', domain: 'kmfechado.com.br', // alternativa: GiroCotado
  title: 'Calculadora de viagens particulares',
}
document.title = config.name + ' | ' + config.title
const el = (selector:string) => document.querySelector<HTMLElement>(selector)!
el('footer span').textContent = config.name
const icon = (path:string) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
el('#brand').innerHTML = icon('M3 20 9 4h6l6 16M12 5v3m0 4v2m0 4v3') + config.name
const theme = document.querySelector<HTMLSelectElement>('#theme')!
try { theme.value = localStorage.theme || 'system' } catch {}
theme.onchange = () => {
  document.documentElement.dataset.theme = theme.value
  try { localStorage.theme = theme.value } catch {}
}
document.documentElement.dataset.theme = theme.value

const form = document.querySelector('form')!
function field(name:keyof Trip, label:string, unit='', required=false) {
  const integer = ['h','min'].includes(unit)
  return `<label>${label}<span class="input"><input name="${name}" inputmode="${integer?'numeric':'decimal'}"
    placeholder="${unit.startsWith('R$')?'0,00':'0'}" ${required?'required':''}
    aria-describedby="${name}-error"><span>${unit}</span></span><small id="${name}-error"></small></label>`
}
form.innerHTML = `
<section><h2>${icon('M3 17v-6l3-7h12l3 7v6H3Zm0-7h18M6 14h2m8 0h2M5 17v3m14-3v3')}Veículo</h2>
<div class="grid">
<label>Modelo <em>(opcional)</em><input name="model" placeholder="Ex.: Onix 1.0"></label>
<label>Combustível<select name="fuel"><option>Gasolina</option><option>Etanol</option><option>Diesel</option><option>Outro</option></select></label>
${field('liter','Preço por litro','R$/L',true)}
${field('efficiency','Consumo real','km/L',true)}
</div></section>
<section><h2>${icon('M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M16 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9')}Trajeto</h2>
<div class="route">
${field('pickup','Buscar passageiro','km')}
${field('outbound','Ida com passageiro','km',true)}
${field('extra','Deslocamentos extras','km')}
<label>Retorno<select name="returnType"><option value="none">Sem volta a considerar</option><option value="empty">Volto sem passageiro</option><option value="with">Volto com passageiro</option></select></label>
${field('back','Distância de volta','km',true)}
</div>
${field('margin','Margem de quilometragem (opcional)','± km')}</section>
<section><h2>${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2')}Tempo e despesas</h2>
<div class="grid durations">
${field('hours','Direção · horas','h')}${field('minutes','Direção · minutos','min')}
${field('wait','Espera · horas','h')}${field('waitMin','Espera · minutos','min')}
</div>
<div class="rate">
<label for="rate">Valor da hora dirigindo</label>
<button type="button" aria-label="Diminuir cinco reais por hora">−</button>
<span class="input"><input id="rate" name="rate" inputmode="decimal" value="25,00"><span>R$/h</span></span>
<button type="button" aria-label="Aumentar cinco reais por hora">+</button>
<small id="rate-error"></small>
</div>
<p id="pay"></p>
<div class="grid expenses">
${field('toll','Total de pedágios','R$')}${field('parking','Estacionamento','R$')}
</div>
<p id="tollHelp">Some os pedágios de todos os trechos, incluindo a volta se houver cobrança. Se pagar R$ 8 na ida e R$ 8 na volta, informe R$ 16.</p>
<details><summary>Mais opções</summary>
<div class="grid">${field('waitRate','Hora de espera','R$/h')}${field('wear','Desgaste e manutenção','R$/km')}</div>
<p>Em branco, a espera usa o valor da hora e o desgaste fica fora da conta. Fechar estas opções desconsidera os valores.</p>
<label><input type="checkbox" name="discount" aria-describedby="hint"> Preço para amigo</label>
<p id="hint"></p>
${field('friend','Quanto você quer receber pelo seu tempo?','R$',true)}
<p id="friendTotal" aria-live="polite"></p>
</details></section>`

const control = (name:string) => form.elements.namedItem(name) as HTMLInputElement
form.querySelectorAll<HTMLButtonElement>('.rate button').forEach((button,i) => {
  button.onclick = () => {
    const rate = control('rate')
    const value = parse(rate.value)
    if (!Number.isFinite(value)) return rate.focus()
    rate.value = Math.max(0,value + (i ? 5 : -5)).toFixed(2).replace('.',',')
    update()
  }
})
const options = form.querySelector('details')!
const choice = document.querySelector<HTMLSelectElement>('#choice')!
const copy = document.querySelector<HTMLButtonElement>('#copy')!
const message = document.querySelector('textarea')!
const status = el('[role=status]')
const preview = el('#preview')
const quote = el('#quote')
new IntersectionObserver(() => {
  preview.classList.toggle('past',quote.getBoundingClientRect().top < window.innerHeight)
}).observe(quote)
control('rate').setAttribute('aria-describedby','rate-error pay')
control('toll').setAttribute('aria-describedby','toll-error tollHelp')
control('friend').setAttribute('aria-describedby','friend-error hint')
let revision = 0
function resetCopy() {
  revision++
  status.textContent = ''
  message.hidden = true
  message.value = ''
}
async function copyField(field: HTMLTextAreaElement) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(field.value)
      return true
    }
    // Compatibilidade com acesso por IP em HTTP, sem a Clipboard API.
    field.focus()
    field.select()
    return document.execCommand('copy')
  } catch {
    return false
  }
}

let manual: string | undefined
let friendReady = false
function update() {
  control('back').closest('label')!.hidden = control('returnType').value === 'none'
  const t = {returnType:control('returnType').value} as Trip
  let valid = true
  function error(input:HTMLInputElement, reason:string) {
    if (input.name !== 'friend') valid = false
    if (input.dataset.touched) {
      input.setAttribute('aria-invalid','true')
      document.getElementById(input.name+'-error')!.textContent = reason
    }
  }
  for (const input of form.querySelectorAll<HTMLInputElement>('input[inputmode]')) {
    input.removeAttribute('aria-invalid')
    document.getElementById(input.name+'-error')!.textContent = ''
    if (input.name === 'friend' || input.closest('[hidden],details:not([open])')) continue
    if (!input.value.trim() && ['wear','waitRate'].includes(input.name)) continue
    const integer = input.inputMode === 'numeric'
    const n = parse(input.value,input.required,integer)
    if (!Number.isFinite(n)) error(input, !input.value.trim()?'Campo obrigatório.':integer?'Use um inteiro não negativo.':'Use um número não negativo.')
    else if (input.name==='efficiency' && !n) error(input,'Informe consumo maior que zero.')
    else if (integer && input.name.toLowerCase().includes('min') && n>59) error(input,'Use de 0 a 59 minutos.')
    Object.assign(t,{[input.name]:n})
  }
  const friend = control('friend')
  const discount = control('discount')
  const time = remuneration(t)
  discount.disabled = !(time > 0)
  const active = options.open && discount.checked && !discount.disabled
  friend.closest('label')!.hidden = !active
  el('#hint').textContent = discount.disabled
    ? 'Para ativar, informe a duração e o valor da hora. Sem remuneração, só restam os custos.'
    : active
      ? `Pela tarifa normal, você receberia ${money(time)} pelo tempo de direção e espera. Para dar desconto, digite um valor menor pelo tempo todo. Digite 0 para cobrar só os custos.`
      : 'Dê um desconto no seu tempo e mantenha os custos da viagem.'
  if (active) {
    const amount = parse(friend.value,true)
    if (!Number.isFinite(amount)) error(friend,'Informe um valor a partir de R$ 0,00.')
    else if (amount >= time) error(friend,'Para dar desconto, cobre menos que os '+money(time)+' da tarifa normal pelo tempo.')
    else t.friend = amount
  }
  const q = calculate(t)
  const breakdown = el('#friendTotal')
  breakdown.hidden = !active || !valid
  breakdown.textContent = !active || !valid ? '' : q.friend === undefined
    ? `Somaremos ${money(q.cost)} de custos ao valor que você digitar.`
    : `Base para amigo: ${money(q.friend)}. São ${money(q.cost)} de custos + ${money(t.friend!)} pelo seu tempo. Desconto de ${money(time - t.friend!)} antes de ajustes.`
  const unpaid = (t.hours || t.minutes) && !t.rate
    ? 'Informe o valor da hora dirigindo para incluir a direção.'
    : (t.wait || t.waitMin) && !(t.waitRate ?? t.rate)
      ? 'Informe o valor da hora para incluir a espera.' : ''
  el('#pay').textContent = unpaid || 'Ajuste em passos de R$ 5 ou digite outro valor. A espera usa a mesma tarifa, salvo ajuste em Mais opções.'
  preview.hidden = !valid
  el('.ticket > span').textContent = 'Valor para o passageiro'
  const row = (label:string,value:string) => `<div class="row"><span>${label}</span><b>${value}</b></div>`
  const price = (n:number) => valid?money(n):'—'

  const guidance = !valid ? 'Confira preço por litro, consumo e km de ida. Corrija os campos indicados.'
    : unpaid || (!time ? 'Informe o tempo de direção para incluir sua remuneração.' : '')
  el('#prices').innerHTML = (guidance ? '<p>'+guidance+'</p>' : '') +
    row('Preço sugerido sem ajuste',price(q.suggested)) +
    row('Mínimo para cobrir os custos',price(q.cost)) +
    (t.friend!==undefined?row('Preço para amigo',price(q.friend!)):'') +
    (valid && t.margin?`<p>${distance(q.min)}–${distance(q.max)} km · ${money(q.low)} a ${money(q.high)}<br>Só combustível e desgaste variam. Tempo e despesas ficam fixos.</p>`:'')
  el('#items').innerHTML = row('Distância total',valid?distance(q.km)+' km':'—') +
    row('Combustível',price(q.fuel)) + (t.wear===undefined?row('Desgaste não incluído',''):row('Desgaste',price(q.wear))) +
    row('Pedágio e estacionamento',price(t.toll+t.parking)) + row('Remuneração pelo tempo',price(q.time))
  const prices:Record<string,number> = {}
  if (time) prices['Preço sugerido'] = q.suggested
  prices[time ? 'Mínimo' : 'Só custos'] = q.cost
  if(q.friend!==undefined) prices['Preço para amigo']=q.friend
  const upper = 'Fechado no limite superior'
  if(t.margin) prices[upper]=q.high
  const ready = active && q.friend !== undefined
  const previous = ready && !friendReady ? 'Preço para amigo' : choice.value
  const switchMode = valid && ready !== friendReady
  if (switchMode) {
    manual = undefined
    friendReady = ready
  }
  if (active && !ready) valid = false
  choice.replaceChildren(...Object.entries(prices).map(([label,n])=>new Option(label+' · '+price(n),label)))
  if(previous in prices) choice.value=previous
  copy.disabled = choice.disabled = !valid
  const deal = el('#deal')
  const offer = document.querySelector<HTMLInputElement>('#offer')!
  const [minus,plus] = deal.querySelectorAll('button')
  const round = document.querySelector<HTMLInputElement>('#round')!
  if (switchMode) round.checked = !ready
  let amount = 0
  function showMessage() {
    resetCopy()
    deal.hidden = !valid
    const numeric = Number.isFinite(amount)
    el('#total').textContent = valid && numeric ? money(amount) : 'R$ —'
    const isFriend = choice.value === 'Preço para amigo'
    const label = isFriend ? choice.value : manual !== undefined ? 'Preço negociado' : choice.value
    el('.ticket > span').textContent = valid ? label + (isFriend && manual !== undefined ? ' · ajustado' : '')
      : active && !ready ? 'Informe o valor para amigo' : 'Confira os dados da viagem'
    el('#preview span').textContent = label
    preview.hidden = !valid
    el('#automatic').hidden = manual === undefined
    el('#preview b').textContent = numeric ? money(amount) : '—'
    el('#balance').hidden = !valid
    if (!valid) return
    const capped = choice.value === upper
    const cost = capped ? q.high - q.time : q.cost
    const base = prices[choice.value]
    const difference = amount - base
    const remaining = amount - cost
    const hours = t.hours + t.wait + (t.minutes + t.waitMin) / 60
    const comparison = Math.abs(difference) < 0.005 ? 'Igual à base'
      : money(Math.abs(difference)) + (difference > 0 ? ' acima da base' : ' abaixo da base')
    minus.disabled = !numeric || amount < 5
    plus.disabled = !numeric
    const warning = !numeric ? 'Digite um total válido com até duas casas decimais.'
      : remaining < -0.005 ? `Faltam ${money(-remaining)} para cobrir os custos. Aumente o valor para copiar.`
      : choice.value === 'Preço para amigo' && amount >= q.suggested ? 'Para manter o desconto, use um valor abaixo do preço sugerido.'
      : ''
    copy.disabled = !!warning
    offer.setAttribute('aria-invalid',String(!!warning))
    el('#balance').innerHTML = row(capped ? 'Custos no limite de km' : 'Custos informados',money(cost)) +
      (numeric && remaining >= -0.005 ? row('Sobra para você',money(Math.max(0,remaining))) +
        (hours ? row('Por hora',money(Math.max(0,remaining)/hours)) : '') : '') +
      (warning ? `<p class="warning">${warning}</p>` : `<p>${manual !== undefined ? 'Preço mantido. ' : ''}${comparison}.${remaining < 0.005 ? ' Sem remuneração pelo tempo.' : ''}</p>`) +
      (t.wear === undefined ? '<p>Desgaste não incluído.</p>' : '')
    if (warning) return
    message.value = proposal(t,amount,capped?q.max:undefined)
    message.hidden = false
  }
  function setAmount(value:number) {
    offer.value = value.toFixed(2).replace('.',',')
    amount = parse(offer.value,true)
    showMessage()
  }
  function startOffer() {
    manual = undefined
    const base = prices[choice.value]
    const friendOffer = choice.value === 'Preço para amigo'
    const noDiscount = friendOffer && roundFare(q.cost) >= q.suggested
    round.disabled = !valid || noDiscount
    if (noDiscount) round.checked = false
    amount = round.checked ? roundFare(base) : base
    if (round.checked && friendOffer && amount >= q.suggested) amount -= 5
    setAmount(amount)
    if (valid && noDiscount) el('#balance').insertAdjacentHTML('beforeend','<p>Nenhum múltiplo de R$ 5 cobre os custos e mantém o desconto para amigo.</p>')
  }
  function keepOffer() {
    manual = offer.value
    round.checked = false
    amount = /[.,]\d{3}/.test(offer.value) ? NaN : parse(offer.value,true)
    showMessage()
  }
  offer.oninput = keepOffer
  function adjust(step:number) {
    offer.value = (amount + step).toFixed(2).replace('.',',')
    keepOffer()
  }
  minus.onclick = () => adjust(-5)
  plus.onclick = () => adjust(5)
  round.onchange = startOffer
  choice.onchange = () => {
    if (choice.value === 'Preço para amigo') round.checked = false
    startOffer()
  }
  el('#automatic').onclick = () => {
    round.checked = true
    startOffer()
  }
  if (manual === undefined) startOffer()
  else {
    offer.value = manual
    keepOffer()
  }
  copy.onclick = async () => {
    const current = revision
    const copied = await copyField(message)
    if(current!==revision) return
    if(copied) {
      status.textContent='✓ Orçamento copiado! É só colar na conversa.'
      setTimeout(() => { if(current===revision) status.textContent='' },4000)
    } else {
      message.focus()
      message.select()
      status.textContent='Cópia automática indisponível. Use Copiar no texto selecionado.'
    }
  }
}
form.oninput = update
form.addEventListener('focusout', event => {
  const input = event.target as HTMLInputElement
  if(input.inputMode) { input.dataset.touched='yes'; update() }
})
form.onsubmit = e => e.preventDefault()
options.ontoggle = update
const help = el('#help')
help.onclick = () => {
  const steps = el('#steps')
  steps.hidden = !steps.hidden
  help.setAttribute('aria-expanded',String(!steps.hidden))
}
const example = el('#example')
const original = example.innerHTML
let feedbackTimer: number
example.onclick = () => {
  clearTimeout(feedbackTimer)
  example.innerHTML = icon('M4 12l5 5L20 6') + '<span>Exemplo inserido</span>'
  example.classList.add('done')
  feedbackTimer = window.setTimeout(() => {
    example.innerHTML = original
    example.classList.remove('done')
  },2400)
  manual = undefined
  choice.selectedIndex = 0
  document.querySelector<HTMLInputElement>('#round')!.checked = true
  form.reset()
  options.open=true
  for(const [key,value] of Object.entries({model:'Onix 1.0',liter:'6,53',efficiency:'12',pickup:'10',outbound:'75',returnType:'with',back:'75',hours:'3',wait:'1',waitMin:'30',wear:'0,45',toll:'16'})) control(key).value=value
  update()
}
update()


const dialog = document.querySelector('dialog')!
const pix = document.querySelector<HTMLTextAreaElement>('#pix')!
const pixStatus = el('dialog [role=status]')
const heart = icon('M20 5a5.5 5.5 0 0 0-8 1 5.5 5.5 0 0 0-8-1c-5 5 1 11 8 16 7-5 13-11 8-16Z')
el('#support').insertAdjacentHTML('afterbegin',heart)
el('.support-heading span').innerHTML = heart
el('#closePix').innerHTML = icon('M6 6l12 12M18 6 6 18')
el('#copyPix').insertAdjacentHTML('afterbegin',icon('M9 9h12v12H9zM15 6V3H3v12h3'))
const scan = document.querySelector<HTMLDetailsElement>('#scan')!
const wide = matchMedia('(min-width: 660px)')
wide.onchange = () => { if (wide.matches) scan.open = true }
el('#support').onclick = () => {
  pixStatus.textContent = ''
  pixLabel.textContent = 'Copiar chave Pix'
  scan.open = wide.matches
  dialog.showModal()
  dialog.scrollTop = 0
}
el('#closePix').onclick = () => dialog.close()
const pixLabel = el('#copyPix').lastChild!
el('#copyPix').onclick = async () => {
  const copied = await copyField(pix)
  if (!dialog.open) return
  pixLabel.textContent = copied ? 'Chave Pix copiada!' : 'Tentar copiar novamente'
  if (copied) {
    pixStatus.textContent = 'Agora é só colar a chave no app do banco.'
  } else {
    pix.focus()
    pix.select()
    pixStatus.textContent = 'A chave ainda não foi copiada. Use Copiar na seleção acima ou Ctrl+C.'
  }
}
