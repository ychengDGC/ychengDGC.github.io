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
const signed = n => (n > 0 ? '+' : '') + n;
const unit = g => g.mode === 'stake' ? '摸鱼币' : '筹码';
function face(card) {
  if (!card) return '<span class="pk-card pk-back" aria-label="暗牌"></span>';
  return '<span class="pk-card' + (red(card) ? ' pk-red' : '') + '"><b>' + value(card) + '</b><i>' + faces[card[1]] + '</i></span>';
}
function hand(s) {
  if (s.out) return '<div class="pk-sitting">' + (s.left ? '已离席' : '观战中') + '</div>';
  return '<div class="pk-hand">' + (s.cards ?? [null, null]).map(face).join('') + '</div>';
}
function rankHelp(g) {
  return '<p>从 2 张底牌和 5 张公共牌中选出最强的 5 张。下表按牌力从强到弱排列。</p>' +
    '<div class="pk-ranks">' + ranks.map(([name, cards]) => '<div><b>' + name + '</b>' +
    cards.split(' ').map(c => '<span class="' + (red(c) ? 'pk-red' : '') + '">' + value(c) + faces[c[1]] + '</span>').join('') +
    '</div>').join('') + '</div>' +
    '<p>同牌型按点数比大小，花色不分高低。A 可接在 2 之前组成最小顺子。完全平手则平分奖池。</p>' +
    '<p>庄家每手顺时针轮换。小盲 ' + g.sb + '，大盲 ' + g.bb + '。每次行动限时 45 秒，超时自动过牌，无法过牌时自动弃牌。</p>' +
    '<p>本局最多 ' + g.hands + ' 手，每手结束后展示结果 5 秒。筹码为零时转为观战，剩余可参与人数不足 2 人即提前结算。</p>' +
    (g.mode === 'stake'
      ? '<p class="pk-risk">积分局使用全部摸鱼币，按实际盈亏结算，余额可能清零。</p>'
      : '<p>普通局每人起始 1,000 筹码。整局最高者获得 2 摸鱼币，最低者扣除 2 摸鱼币，最低扣至零。并列同奖同罚，全部平手时不计分。提前离席判负。</p>') +
    '<p>离席视为弃牌，已下的注留在底池。若已全下，本手仍可参与摊牌。摸鱼币仅供娱乐，不能兑现。</p>';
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
    const avatar = ctx.avatar(players.find(p => p.id === s.id) || {avatar:0});
    const net = s.won - s.total;
    const result = g.turnId === null;
    const turn = g.turnId === s.id;
    const bet = s.bet ? ' ' + s.bet : '';
    const state = s.out ? '' : s.left && s.folded ? '已离席' : result ? (s.folded ? '弃牌' : s.hand || '胜出') :
      s.left ? '离席全下' :
      s.folded ? '弃牌' : (s.label || (bet ? '已下' : turn ? '行动中' : '等待')) + bet;
    const points = result && !s.out ? '<em>' + signed(net) + '</em>' : '';
    const info = '<div class="pk-person"><div class="pk-avatar">' + avatar + '</div><div class="pk-data"><div class="pk-name"><b>' +
      esc(s.name) + '</b>' + mark + '</div><span class="pk-balance">' + chip + s.stack + '</span></div></div>';
    const detail = '<div class="pk-detail">' + state + points + '</div>';
    const cls = ['pk-seat', me ? 'pk-me' : 'pk-rival', turn ? 'pk-active' : '', s.folded ? 'pk-folded' : '', s.won ? 'pk-won' : '', s.out ? 'pk-out' : ''].join(' ');
    return '<div class="' + cls + '">' + info + hand(s) + detail + '</div>';
  }

  function controls(me) {
    if (g.turnId === null) {
      const rewards = g.pots.map((pot, i) => {
        const label = g.pots.length === 1 ? '' : (i === 0 ? '主池' : '边池 ' + i) + ' · ';
        return '<span>' + label + '<strong>' + pot.ids.map(nameOf).join('、') + '</strong> ' + (pot.ids.length > 1 ? '平分' : '赢得') + ' ' + pot.amount + ' ' + unit(g) + '</span>';
      });
      const next = g.phase === 'break' ? '<div class="pk-next"><b class="pk-countdown">5</b> 秒后自动发牌</div>' : '';
      return '<div class="pk-results" role="status">' + chip + '<div>' + rewards.join('') + '</div></div>' + next;
    }
    const mine = !!g.options;
    const label = mine ? '轮到你了' : '等待 ' + nameOf(g.turnId) + ' 行动';
    const sub = me.out ? '筹码已用完，正在观战' : mine ? '你已下注 ' + me.bet : me.folded ? '本手已弃牌' : !me.stack ? '你已全下' : '你还有 ' + me.stack + ' ' + unit(g);
    const status = '<div class="pk-turn"><span class="pk-clock"></span><div><b>' + label + '</b><p>' + sub + ' · 本轮最高注 ' + g.price + '</p></div></div>';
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

  function finalRanking() {
    const stake = g.mode === 'stake';
    const order = [...g.seats].sort((a,b) => Number(a.left)-Number(b.left) || b.delta-a.delta);
    const title = g.number < g.hands ? '本局提前结束' : '本局结束';
    const heading = stake ? '按摸鱼币净盈亏排名' : '按最终筹码排名';
    const list = order.map(s => {
      const rank = s.left ? (stake?'离席':'末位') : String(1+order.filter(p => !p.left && p.delta > s.delta).length);
      const name = esc(s.name)+(s.id===id?'（我）':s.left&&!stake?'（离席）':'');
      return '<tr class="' + (s.id===id?'pk-self ':'') + (s.left?'pk-gone':'') + '"><td>'+rank+'</td><th scope="row">'+name+
        '</th><td>'+s.initial+'</td><td>'+s.stack+'</td><td class="'+(s.delta>0?'pk-positive':s.delta<0?'pk-negative':'')+'">'+signed(s.delta)+'</td></tr>';
    });
    return '<section class="pk-standings"><header><h3>'+title+'</h3><span>'+heading+'</span></header>'+
      '<table><thead><tr><th>排名</th><th>玩家</th><th>入场</th><th>最终</th><th>盈亏</th></tr></thead><tbody>'+list.join('')+'</tbody></table></section>';
  }

  function redraw() {
    const idx = g.seats.findIndex(s => s.id === id);
    const me = g.seats[idx];
    const others = [...g.seats.slice(idx + 1), ...g.seats.slice(0, idx)];
    const stage = g.turnId === null ? (g.showdown ? '摊牌' : '本手结束') : streets[g.street];
    const mode = g.mode === 'stake' ? '积分局' : '普通局';
    const message = g.mode === 'stake' ? '全部摸鱼币参局，余额可能清零' : '每人 1,000 筹码 · 清零后观战';
    const board = Array.from({length: 5}, (_, i) => g.board[i] ? face(g.board[i]) : '<span class="pk-card pk-slot"></span>').join('');
    scene.innerHTML =
      '<header class="pk-top"><div><b>第 ' + g.number + ' / ' + g.hands + ' 手</b><span>' + stage + '</span></div>' +
      '<div><button type="button" data-pk="rules">' + icon('rules') + '牌型</button>' +
      '<button type="button" data-pk="records">' + icon('records') + '记录</button></div></header>' +
      '<div class="pk-mode '+(g.mode === 'stake'?'pk-risk':'')+'"><b>'+mode+'</b><span>盲注 '+g.sb+' / '+g.bb+'</span><span>'+message+'</span></div>' +
      (g.phase==='finished'?finalRanking():'')+
      '<div class="pk-felt"><div class="pk-rivals" data-players="' + others.length + '">' + others.map(s => seat(s, false)).join('') + '</div>' +
      '<div class="pk-center"><div class="pk-pot">' + chip + '底池 <b>' + g.pot + '</b></div><div class="pk-board" aria-label="公共牌">' + board +
      '</div></div>' + seat(me, true) + '</div>' +
      '<footer class="pk-bar">' + controls(me) + '</footer>';
    timer();
  }

  function timer() {
    if (!g) return;
    const clock = scene.querySelector('.pk-clock,.pk-countdown');
    if (!clock) return;
    const remaining = Math.max(0, g.deadline - ctx.now());
    const number = String(Math.ceil(remaining / 1000));
    if (clock.textContent !== number) clock.textContent = number;
    if (g.phase === 'break') return;
    clock.style.setProperty('--left', Math.min(360, remaining / 125) + 'deg');
    clock.classList.toggle('pk-short', remaining < 10000);
    const hint = pop.querySelector('.pk-remaining');
    if (hint) hint.textContent = '剩余 ' + number + ' 秒';
  }

  function log() {
    const me = g.seats.findIndex(s => s.id === id);
    const recaps = g.recap.slice().reverse().map(h => '<li>第 '+h.number+' 手 · 底池 '+h.pot+' · 我 '+signed(h.net[me])+'</li>');
    body.innerHTML = '<h4>第 '+g.number+' 手</h4><ol class="pk-log">' + g.history.slice().reverse().map(line => '<li>' + esc(line) + '</li>').join('') + '</ol>'+
      (recaps.length?'<h4>每手盈亏 · '+unit(g)+'</h4><ol class="pk-log">'+recaps.join('')+'</ol>':'');
  }
  function raiseBody() {
    const {min, max, call} = g.options;
    const label = g.price ? '加注至' : '下注至';
    const quick = [['最小', min], ['半池', g.price + Math.floor((g.pot + call) / 2)], ['满池', g.price + g.pot + call], ['全下', max]];
    const attrs = ' min="' + min + '" max="' + max + '" step="1" value="' + min + '"';
    return '<form class="pk-form"><label>' + label + '<input aria-label="本轮下注总额" type="number" inputmode="numeric" required' + attrs + '> '+unit(g)+'</label>' +
      (min < max ? '<input type="range" aria-label="调整下注总额"' + attrs + '><div class="pk-quick">' +
      quick.map(([title, value]) => '<button type="button" data-pk="amount" data-size="' + Math.min(max, Math.max(min, value)) + '">' + title + '</button>').join('') + '</div>' : '') +
      '<p>范围 ' + min + ' – ' + max + '，含本轮已下的注。</p>'+(g.mode==='stake'?'<p class="pk-risk">全下可能导致摸鱼币清零。</p>':'')+'<div class="pk-confirm"><span class="pk-remaining"></span>' +
      '<button type="submit" class="pk-primary">' + (min === max ? '确认全下' : g.price ? '确认加注' : '确认下注') + '</button></div></form>';
  }

  function openPane(type) {
    pane = type;
    pop.querySelector('h3').textContent = ({rules: '牌型与规则', records: '牌局记录', raise: '选择下注总额'})[type];
    if (type === 'records') log();
    else body.innerHTML = type === 'rules' ? rankHelp(g) : raiseBody();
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
      const stamp = [room.game.number, room.game.seq, room.status, room.game.deadline, room.game.seats.map(s=>Number(s.left)).join('')].join('-');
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
