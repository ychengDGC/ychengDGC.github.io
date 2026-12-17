const faces = {s: '♠', h: '♥', d: '♦', c: '♣'};
const streets = ['翻牌前', '翻牌', '转牌', '河牌'];
const ranks = [
  ['同花顺', '9h 8h 7h 6h 5h'], ['四条', 'As Ah Ad Ac 6d'],
  ['葫芦', 'Ks Kh Kd 6s 6h'], ['同花', 'Ad Jd 9d 7d 3d'],
  ['顺子', 'Th 9c 8s 7d 6d'], ['三条', 'Qs Qh Qc 5s 2c'],
  ['两对', 'Js Jc 7h 7d 2s'], ['一对', 'Ts Th 8s 6c 4s'],
  ['高牌', 'As Qh 8d 7d 2c']
];
const red = card => card[1] === 'h' || card[1] === 'd';
const value = card => card[0] === 'T' ? '10' : card[0];
const icon = name => '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ({
  records: '<path d="M4 5h16M4 12h16M4 19h10"/>',
  rules: '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M4 7v13a2 2 0 0 0 2 2h10M12 11l2-3 2 3-2 3z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>'
})[name] + '</svg>';

const chip = '<i class="pk-chip" aria-hidden="true"></i>';
function face(card) {
  if (!card) return '<span class="pk-card pk-back" aria-label="暗牌"></span>';
  return '<span class="pk-card' + (red(card) ? ' pk-red' : '') + '"><b>' + value(card) + '</b><i>' + faces[card[1]] + '</i></span>';
}
function hand(s) {
  return '<div class="pk-hand">' + (s.cards ?? [null, null]).map(face).join('') + '</div>';
}
function rankHelp() {
  return '<p>从 2 张底牌和 5 张公共牌中选出最强的 5 张。下表按牌力从强到弱排列。</p>' +
    '<div class="pk-ranks">' + ranks.map(([name, cards]) => '<div><b>' + name + '</b>' +
    cards.split(' ').map(c => '<span class="' + (red(c) ? 'pk-red' : '') + '">' + value(c) + faces[c[1]] + '</span>').join('') +
    '</div>').join('') + '</div>' +
    '<p>同牌型按点数比大小，花色不分高低。A 可接在 2 之前组成最小顺子。完全平手则平分奖池。</p>' +
    '<p>庄家每手顺时针轮换。小盲 5 分，大盲 10 分。每次行动限时 45 秒，超时自动过牌，无法过牌时自动弃牌。</p>' +
    '<p>每人起始 1000 分，积分用完后下一手自动补至 1000 分。积分仅限房内娱乐，无法兑现。</p>';
}

export function mount(el, ctx) {
  const {id, esc} = ctx;
  let g, players, key, sending = false, pane = '', disposed = false;
  el.innerHTML = '<section class="pk-ui"><div class="pk-scene"></div>' +
    '<dialog class="pk-pop" aria-labelledby="pk-title"><header><h3 id="pk-title"></h3><button type="button" aria-label="关闭" data-pk="close">' +
    icon('close') + '</button></header><div class="pk-body"></div></dialog></section>';
  const root = el.querySelector('.pk-ui');
  const scene = root.querySelector('.pk-scene');
  const pop = root.querySelector('.pk-pop');
  const body = pop.querySelector('.pk-body');
  const nameOf = uid => esc(g.seats.find(s => s.id === uid)?.name || '');
  function seat(s, me) {
    const idx = g.seats.indexOf(s);
    const role = [idx === g.dealer ? '庄' : '', idx === g.small ? '小盲' : idx === g.big ? '大盲' : ''].filter(Boolean).join('·');
    const mark = role ? '<small>' + role + '</small>' : '';
    const avatar = ctx.avatar(players.find(p => p.id === s.id));
    const net = s.won - s.total;
    const result = g.turnId === null;
    const turn = g.turnId === s.id;
    const bet = s.bet ? ' ' + s.bet : '';
    const state = result ? (s.folded ? '弃牌' : s.hand || '胜出') :
      s.folded ? '弃牌' : (s.label || (bet ? '已下' : turn ? '行动中' : '等待')) + bet;
    const points = result ? '<em>' + (net > 0 ? '+' : '') + net + '</em>' : '';
    const info = '<div class="pk-person"><div class="pk-avatar">' + avatar + '</div><div class="pk-data"><div class="pk-name"><b>' +
      esc(s.name) + '</b>' + mark + '</div><span class="pk-balance">' + chip + s.stack + '</span></div></div>';
    const detail = '<div class="pk-detail">' + state + points + '</div>';
    const cls = ['pk-seat', me ? 'pk-me' : 'pk-rival', turn ? 'pk-active' : '', s.folded ? 'pk-folded' : '', s.won ? 'pk-won' : ''].join(' ');
    return '<div class="' + cls + '">' + info + hand(s) + detail + '</div>';
  }

  function controls(me) {
    if (g.turnId === null) {
      const rewards = g.pots.map((pot, i) => {
        const label = g.pots.length === 1 ? '' : (i === 0 ? '主池' : '边池 ' + i) + ' · ';
        return '<span>' + label + '<strong>' + pot.ids.map(nameOf).join('、') + '</strong> ' + (pot.ids.length > 1 ? '平分' : '赢得') + ' ' + pot.amount + ' 分</span>';
      });
      return '<div class="pk-results" role="status">' + chip + '<div>' + rewards.join('') + '</div></div>';
    }
    const mine = !!g.options;
    const label = mine ? '轮到你了' : '等待 ' + nameOf(g.turnId) + ' 行动';
    const sub = mine ? '你已下注 ' + me.bet + ' 分' : me.folded ? '本手已弃牌' : !me.stack ? '你已全下' : '你还有 ' + me.stack + ' 分';
    const status = '<div class="pk-turn"><span class="pk-clock"></span><div><b>' + label + '</b><p>' + sub + ' · 本轮最高注 ' + g.price + ' 分</p></div></div>';
    let buttons = '';
    if (mine) {
      const {call, canRaise, min, max} = g.options;
      const raise = min === max ? '全下' : g.price ? '加注' : '下注';
      const main = call ? (call === me.stack ? '全下 ' : '跟注 ') + call : '过牌';
      buttons = '<div class="pk-buttons"><button type="button" data-pk="fold">弃牌</button>' +
        '<button type="button" class="pk-primary" data-pk="' + (call ? 'call' : 'check') + '">' + main + '</button>' +
        (canRaise ? '<button type="button" class="pk-raise" data-pk="raise">' + raise + '</button>' : '') + '</div>';
    }
    return status + buttons;
  }

  function redraw() {
    const idx = g.seats.findIndex(s => s.id === id);
    const me = g.seats[idx];
    const others = [...g.seats.slice(idx + 1), ...g.seats.slice(0, idx)];
    const stage = g.turnId === null ? (g.showdown ? '摊牌' : '本手结束') : streets[g.street];
    const board = Array.from({length: 5}, (_, i) => g.board[i] ? face(g.board[i]) : '<span class="pk-card pk-slot"></span>').join('');
    scene.innerHTML =
      '<header class="pk-top"><div><b>第 ' + g.number + ' 手</b><span>' + stage + '</span><small>盲注 5 / 10</small></div>' +
      '<div><button type="button" data-pk="rules">' + icon('rules') + '牌型</button>' +
      '<button type="button" data-pk="records">' + icon('records') + '记录</button></div></header>' +
      '<div class="pk-felt"><div class="pk-rivals" data-players="' + others.length + '">' + others.map(s => seat(s, false)).join('') + '</div>' +
      '<div class="pk-center"><div class="pk-pot">' + chip + '底池 <b>' + g.pot + '</b></div><div class="pk-board" aria-label="公共牌">' + board +
      '</div></div>' + seat(me, true) + '</div>' +
      '<footer class="pk-bar">' + controls(me) + '</footer>';
    timer();
  }

  function timer() {
    const clock = scene.querySelector('.pk-clock');
    if (!clock || !g) return;
    const remaining = Math.max(0, g.deadline - ctx.now());
    const number = String(Math.ceil(remaining / 1000));
    if (clock.textContent !== number) clock.textContent = number;
    clock.style.setProperty('--left', Math.min(360, remaining / 125) + 'deg');
    clock.classList.toggle('pk-short', remaining < 10000);
    const hint = pop.querySelector('.pk-remaining');
    if (hint) hint.textContent = '剩余 ' + number + ' 秒';
  }

  function log() {
    body.innerHTML = '<ol class="pk-log">' + g.history.slice().reverse().map(line => '<li>' + esc(line) + '</li>').join('') + '</ol>';
  }
  function raiseBody() {
    const {min, max, call} = g.options;
    const label = g.price ? '加注至' : '下注至';
    const quick = [['最小', min], ['半池', g.price + Math.floor((g.pot + call) / 2)], ['满池', g.price + g.pot + call], ['全下', max]];
    const attrs = ' min="' + min + '" max="' + max + '" step="1" value="' + min + '"';
    return '<form class="pk-form"><label>' + label + '<input aria-label="本轮下注总额" type="number" inputmode="numeric" required' + attrs + '> 分</label>' +
      (min < max ? '<input type="range" aria-label="调整下注总额"' + attrs + '><div class="pk-quick">' +
      quick.map(([title, value]) => '<button type="button" data-pk="amount" data-size="' + Math.min(max, Math.max(min, value)) + '">' + title + '</button>').join('') + '</div>' : '') +
      '<p>范围 ' + min + ' – ' + max + ' 分，含本轮已下注积分。</p><div class="pk-confirm"><span class="pk-remaining"></span>' +
      '<button type="submit" class="pk-primary">' + (min === max ? '确认全下' : g.price ? '确认加注' : '确认下注') + '</button></div></form>';
  }

  function openPane(type) {
    pane = type;
    pop.querySelector('h3').textContent = ({rules: '牌型与规则', records: '本手记录', raise: '选择下注总额'})[type];
    if (type === 'records') log();
    else body.innerHTML = type === 'rules' ? rankHelp() : raiseBody();
    pop.showModal();
    pop.scrollTop = 0;
    timer();
  }

  async function send(action) {
    if (!g.options || sending || ctx.now() >= g.deadline) return;
    sending = true;
    if (pop.open) pop.close();
    const before = key;
    scene.querySelectorAll('.pk-buttons button').forEach(b => { b.disabled = true; });
    try {
      await ctx.send({...action, number: g.number, seq: g.seq});
    } finally {
      sending = false;
      if (!disposed && before === key) scene.querySelectorAll('.pk-buttons button').forEach(b => { b.disabled = false; });
    }
  }
  function sync(value) {
    for (const input of body.querySelectorAll('input')) input.value = value;
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-pk]');
    if (!button) {
      if (event.target === pop) {
        const box = pop.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) pop.close();
      }
      return;
    }
    const type = button.dataset.pk;
    if (type === 'close') pop.close();
    else if (type === 'amount') sync(button.dataset.size);
    else if (['rules', 'records', 'raise'].includes(type)) openPane(type);
    else send({type});
  });
  body.addEventListener('input', event => {
    const input = event.target;
    if (input.type === 'range') sync(input.value);
    else if (input.type === 'number') {
      const range = body.querySelector('input[type=range]');
      if (range) range.value = input.value;
    }
  });
  body.addEventListener('submit', event => {
    event.preventDefault();
    const amount = body.querySelector('input[type=number]').valueAsNumber;
    send({type: 'raise', amount});
  });
  const interval = setInterval(timer, 200);
  return {
    update(room) {
      if (!room.game || disposed) return;
      const stamp = [room.game.number, room.game.seq, room.status, room.game.deadline].join('-');
      if (stamp === key) return;
      key = stamp;
      g = room.game;
      players = room.players;
      if (pop.open && pane === 'raise') pop.close();
      if (pop.open && pane === 'records') log();
      redraw();
    },
    destroy() {
      disposed = true;
      clearInterval(interval);
      if (pop.open) pop.close();
      root.remove();
    }
  };
}
