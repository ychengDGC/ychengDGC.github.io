const colors = ['#26243c', '#ee425c', '#f97c31', '#ffcb31', '#14ab79', '#3383f5', '#9b56e7', '#995532', '#fff']
const widths = [4, 10, 22]
const colorNames = ['墨黑', '红色', '橙色', '黄色', '绿色', '蓝色', '紫色', '棕色']
const paths = {
  eraser: '<path d="M20 21H9l-6-6a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l6 6a2 2 0 0 1 0 3l-9 9M7 8l9 9"/>',
  undo: '<path d="m8 4-6 6 6 6M3 10h11a7 7 0 0 1 7 7v2"/>',
  clear: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  paint: '<path d="m4 15-1 6 6-1L21 8l-5-5zM13 6l5 5M4 15l5 5"/>',
  swap: '<path d="M3 10a9 9 0 0 1 15-5l3 3m-6 0h6V2m0 12A9 9 0 0 1 6 19l-3-3m6 0H3v6"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0zm5 11v6m-4 1h8M7 5H3v1q0 5 5 5M17 5h4v1q0 5-5 5"/>'
}
const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`
const randomId = () => crypto.getRandomValues(new Uint32Array(1))[0]
const x = p => p % 1000
const y = p => Math.floor(p / 1000)

function paintLine(pen, line, start = 3) {
  const color = colors[line[1]]
  const width = widths[line[2]] * (line[1] === 8 ? 3 : 1)
  pen.beginPath()
  if (start === line.length - 1) {
    pen.fillStyle = color
    pen.arc(x(line[start]), y(line[start]), width / 2, 0, 2 * Math.PI)
    pen.fill()
  } else {
    pen.strokeStyle = color
    pen.lineWidth = width
    pen.moveTo(x(line[start]), y(line[start]))
    for (let i = start + 1; i < line.length; i++) pen.lineTo(x(line[i]), y(line[i]))
    pen.stroke()
  }
}

function append(lines, batch) {
  for (const line of batch) {
    const last = lines[lines.length - 1]
    if (last && last[0] === line[0]) last.push(...line.slice(3))
    else lines.push(line.slice())
  }
}

export function mount(el, ctx) {
  el.innerHTML = `<section class="dg">
    <header class="dg-top">
      <div class="dg-who"></div>
      <div class="dg-prompt"><span></span><strong></strong>
        <button type="button" class="dg-swap" hidden>${icon('swap')}换题</button>
      </div>
      <div class="dg-clock" role="timer"><b></b></div>
    </header>
    <div class="dg-main">
      <div class="dg-work">
        <div class="dg-paper">
          <canvas width="1800" height="1080" aria-label="共享画板"></canvas>
          <div class="dg-empty">${icon('paint')}<span></span></div>
        </div>
        <div class="dg-tools" hidden>
          <div class="dg-colors" role="group" aria-label="画笔颜色">
            ${colorNames.map((name,i) => `<button type="button" data-color="${i}" title="${name}" aria-label="${name}" style="--paint:${colors[i]}"><i></i></button>`).join('')}
          </div>
          <div class="dg-sizes" role="group" aria-label="画笔粗细">
            ${['细','中','粗'].map((name,i) => `<button type="button" data-width="${i}" title="${name}笔" aria-label="${name}笔"><i style="width:${5+5*i}px"></i></button>`).join('')}
          </div>
          <div class="dg-options">
            <button type="button" data-color="8" title="橡皮擦">${icon('eraser')}橡皮</button>
            <button type="button" class="dg-undo">${icon('undo')}撤销</button>
            <button type="button" class="dg-clear">${icon('clear')}清空</button>
          </div>
        </div>
        <form class="dg-form" hidden>
          <input type="text" aria-label="输入猜测" autocomplete="off" enterkeyhint="send" maxlength="24" placeholder="猜猜画的是什么…">
          <button type="submit">猜一下</button>
        </form>
        <div class="dg-notice" role="status" hidden></div>
      </div>
      <div class="dg-side">
        <div class="dg-ranking"><h3>积分榜</h3><div></div></div>
        <div class="dg-chat"><h3>大家在猜</h3><div role="log"></div></div>
      </div>
    </div>
  </section>
  <p class="dg-help">每人画一次，每轮 60 秒。猜中得 2 分，首位猜中额外得 1 分。每有一人猜中，画手得 1 分。</p>`
  const $ = q => el.querySelector(q)
  const canvas = $('canvas')
  const pen = canvas.getContext('2d')
  pen.scale(2,2)
  pen.lineCap = pen.lineJoin = 'round'
  const form = $('.dg-form'), input = $('input'), swap = $('.dg-swap')
  const tools = $('.dg-tools'), clock = $('.dg-clock'), notice = $('.dg-notice')
  const undo = $('.dg-undo'), clear = $('.dg-clear')
  const empty = $('.dg-empty'), log = $('.dg-chat div')
  const palette = [...el.querySelectorAll('[data-color]')]
  const sizes = [...el.querySelectorAll('[data-width]')]
  let room, game, me, painter, guessed, active, disposed = false
  let color = 0, size = 1, lastColor = 0
  let pointer = null, strokeId, strokeColor, strokeSize
  let draft = [], buffered = [], pending = [], points = 0, unsent = 0
  let queue = [], sending = false
  let lastPanel = '', lastLog = '', timedOut = false, guessing = false

  function chooseBrush() {
    palette.forEach((btn,i) => btn.setAttribute('aria-pressed', String(color === i)))
    sizes.forEach((btn,i) => btn.setAttribute('aria-pressed', String(size === i)))
  }
  palette.forEach((btn,i) => {
    btn.onclick = () => {
      color = color === i && i === 8 ? lastColor : i
      if (color !== 8) lastColor = color
      chooseBrush()
    }
  })
  sizes.forEach((btn,i) => { btn.onclick = () => { size = i; chooseBrush() } })
  chooseBrush()

  function refreshTools() {
    empty.hidden = !!draft.length || !active
    undo.disabled = clear.disabled = !draft.length || timedOut
    swap.hidden = !(painter && active && game.canSwap && !draft.length)
  }

  // Keep optimistic strokes on top until the authoritative view includes their receipt.
  function redraw() {
    draft = game.lines.map(line => line.slice())
    for (const action of pending) {
      if (action.type === 'undo') draft.pop()
      else if (action.type === 'clear') draft = []
      else append(draft, action.lines)
    }
    append(draft, buffered)
    points = 0
    pen.clearRect(0,0,900,540)
    for (const line of draft) {
      points += line.length - 3
      paintLine(pen, line)
    }
    refreshTools()
  }
  // Backpressure matters on a slow connection. Keep one request in flight
  // and combine adjacent unsent paint packets without reordering edits.
  async function pump() {
    if (sending || disposed || !queue.length || !active || game.deadline <= ctx.now()) return
    const action = queue.shift()
    sending = true
    try {
      const ok = await ctx.send(action)
      if (!ok && !disposed && pending.includes(action)) {
        pending = pending.filter(item => item !== action)
        redraw()
      }
    } finally {
      sending = false
      pump()
    }
  }
  function send(type, lines) {
    const last = queue[queue.length - 1]
    if (type === 'paint' && last?.type === type &&
        JSON.stringify(last.lines).length + JSON.stringify(lines).length < 12500) {
      append(last.lines, lines)
      return
    }
    const action = { type, token: game.token, receipt: randomId(), lines }
    pending.push(action)
    queue.push(action)
    pump()
  }
  function flush() {
    if (!buffered.length) return
    const batch = buffered
    buffered = []
    unsent = 0
    send('paint', batch)
  }
  function change(type) {
    if (!active || !painter || timedOut || !draft.length) return
    pointer = null
    flush()
    send(type)
    redraw()
  }
  undo.onclick = () => change('undo')
  clear.onclick = () => change('clear')
  swap.onclick = async () => {
    if (timedOut || pointer !== null || draft.length) return
    swap.disabled = true
    await ctx.send({type:'swap', token:game.token})
    swap.disabled = false
  }

  function addPoint(event) {
    const rect = canvas.getBoundingClientRect()
    const px = Math.max(0,Math.min(900,Math.round((event.clientX - rect.left) * 900 / rect.width)))
    const py = Math.max(0,Math.min(540,Math.round((event.clientY - rect.top) * 540 / rect.height)))
    const point = px + py * 1000
    let line = draft[draft.length-1]
    const fresh = !line || line[0] !== strokeId
    if (!fresh) {
      const prev = line[line.length-1]
      if ((x(prev)-px)**2 + (y(prev)-py)**2 < 6) return
    }
    if (points >= 6600 || (fresh && draft.length >= 240)) {
      pointer = null
      ctx.toast('画板已满，请撤销或清空后继续')
      return
    }
    if (fresh) {
      line = [strokeId, strokeColor, strokeSize]
      draft.push(line)
      refreshTools()
    }
    line.push(point)
    points++
    paintLine(pen, line, Math.max(3,line.length-2))
    let part = buffered[buffered.length-1]
    if (!part || part[0] !== strokeId) {
      part = [strokeId, strokeColor, strokeSize]
      buffered.push(part)
    }
    part.push(point)
    if (++unsent >= 800 || buffered.length >= 100) flush()
  }
  canvas.onpointerdown = event => {
    if (!painter || !active || timedOut || swap.disabled || pointer !== null || event.button !== 0) return
    event.preventDefault()
    pointer = event.pointerId
    canvas.setPointerCapture(pointer)
    strokeId = randomId()
    strokeColor = color
    strokeSize = size
    addPoint(event)
  }
  canvas.onpointermove = event => {
    if (event.pointerId === pointer) addPoint(event)
  }
  canvas.onpointerup = event => {
    if (event.pointerId !== pointer) return
    addPoint(event)
    pointer = null
  }
  canvas.onlostpointercapture = canvas.onpointercancel = event => {
    if (event.pointerId === pointer) pointer = null
  }

  form.onsubmit = async event => {
    event.preventDefault()
    if (!active || painter || guessed || guessing || timedOut) return
    const text = input.value.trim()
    if (!text) return input.focus()
    guessing = true
    const token = game.token
    input.focus()
    const ok = await ctx.send({type:'guess', text, token})
    guessing = false
    if (ok && game.token === token && input.value.trim() === text) input.value = ''
  }

  function refreshPanel() {
    const players = room.players
    const drawer = players[game.index]
    const done = game.phase === 'done'
    const name = player => ctx.esc(player.name)
    const who = $('.dg-who')
    who.innerHTML = `${ctx.avatar(drawer)}<div><span>第 ${game.index+1} / ${players.length} 轮</span>
      <strong>${painter ? '你' : name(drawer)}${active ? '在画' : '的画作'}</strong></div>`
    $('.dg-prompt span').textContent = !active ? '答案' : painter ? '请画' : game.category
    $('.dg-prompt strong').textContent = game.word ?? `${game.letters} 个字`
    $('.dg-empty span').textContent = painter ? '在这里画，别写出答案哦' : '等画手落笔…'
    canvas.classList.toggle('dg-drawing', painter && active)
    tools.hidden = !(painter && active)
    form.hidden = !active || painter || guessed
    notice.hidden = active && !guessed
    if (guessed && active) {
      notice.textContent = `猜对了！本轮 +${game.guessed[0] === me ? 3 : 2} 分，等其他人猜猜看`
    } else if (done) {
      const winners = room.settlement.rows.filter(p => p.result === 'win')
      const result = !winners.length ? (Math.max(...game.scores) ? '全场同分，平局' : '本局无人猜中') :
        winners.length === 1 ? `${name(winners[0])} 获胜 · ${winners[0].score} 分` :
        `${winners.length} 人并列第一 · ${winners[0].score} 分`
      notice.innerHTML = icon('trophy') + result
    } else if (!active) {
      const next = players.find((p,i) => i>game.index && !p.left)
      const why = drawer.left ? '画手已离席' : players.every((p,i)=>p.left || i===game.index || game.guessed.includes(i)) ? '全部猜对了' : '时间到'
      notice.textContent = `${why}，下一轮由${next.id === ctx.id ? '你' : ' ' + next.name + ' '}作画`
    }
    const order = players.map((_,i) => i).sort((a,b) => Number(players[a].left)-Number(players[b].left) || game.scores[b] - game.scores[a])
    $('.dg-ranking > div').innerHTML = order.map(i => {
      const player = players[i]
      const tag = player.left ? '离席' : i === game.index ? '画手' : game.guessed.includes(i) ? '猜中' : ''
      const self = me === i
      return `<div class="dg-person${self ? ' dg-self' : ''}">
        <div class="dg-avatar">${ctx.avatar(player)}</div>
        <span title="${name(player)}">${name(player)}</span>${self ? '<small>我</small>' : ''}
        ${tag ? `<em>${tag}</em>` : ''}<b>${game.scores[i]} 分</b>
      </div>`
    }).join('')
    clock.hidden = done
    $('.dg-top').classList.toggle('dg-done', done)
  }

  function refreshLog() {
    const wasNearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 40
    log.innerHTML = game.log.length ? game.log.map(item => {
      const name = ctx.esc(room.players[item.index].name)
      return `<p><span>${name}</span> ${item.award
        ? `<b>猜对了！+${item.award} 分</b>` : ctx.esc(item.text)}</p>`
    }).join('') : '<p class="dg-quiet">猜词记录会显示在这里</p>'
    if (wasNearEnd) log.scrollTop = log.scrollHeight
  }

  function timer() {
    if (!game || game.phase === 'done') return
    const left = Math.max(0, game.deadline - ctx.now())
    if (timedOut !== (left <= 0)) {
      timedOut = left <= 0
      if (timedOut) pointer = null
      input.disabled = timedOut
      $('.dg-form button').disabled = timedOut
      refreshTools()
    }
    const seconds = Math.ceil(left/1000)
    const remaining = Math.min(100, left / (active ? 600 : 50))
    clock.style.setProperty('--remaining', remaining + '%')
    clock.classList.toggle('dg-urgent', active && seconds <= 10)
    clock.querySelector('b').textContent = seconds + 's'
  }

  const flushTimer = setInterval(flush, 165)
  const tickTimer = setInterval(timer, 200)
  return {
    update(nextRoom) {
      const changed = nextRoom.game.token !== game?.token
      const previous = game
      room = nextRoom
      game = room.game
      me = room.players.findIndex(p => p.id === ctx.id)
      painter = me === game.index
      guessed = game.guessed.includes(me)
      active = game.phase === 'play'
      if (changed || !active) {
        pointer = null
        buffered = []
        unsent = 0
        pending = []
        queue = []
        input.value = ''
      } else if (painter) {
        const i = pending.findIndex(action => action.receipt === game.receipt)
        if (i !== -1) pending.splice(0,i+1)
      }
      const panelKey = [game.token,game.phase,...game.guessed,...room.players.map(p=>p.left)].join('/')
      if (panelKey !== lastPanel) {
        refreshPanel()
        lastPanel = panelKey
      }
      const logKey = JSON.stringify(game.log)
      if (logKey !== lastLog || changed) {
        refreshLog()
        lastLog = logKey
      }
      if (changed || previous?.phase !== game.phase || previous?.receipt !== game.receipt ||
          (!painter && JSON.stringify(previous?.lines) !== JSON.stringify(game.lines))) redraw()
      else refreshTools()
      timer()
    },
    finishStroke() {
      if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
      pointer = null
      flush()
    },
    destroy() {
      disposed = true
      clearInterval(flushTimer)
      clearInterval(tickTimer)
      el.replaceChildren()
    }
  }
}

