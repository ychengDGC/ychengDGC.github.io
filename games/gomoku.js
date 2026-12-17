const SIZE = 15;
const center = pos => ((pos + 0.5) / SIZE * 100) + '%';
const coord = pos => 'ABCDEFGHIJKLMNO'[pos % SIZE] + (SIZE - Math.floor(pos / SIZE));
const sideName = side => side === 0 ? '黑棋' : '白棋';
const stone = side => `<i aria-hidden="true" class="gm-stone gm-${side ? 'white' : 'black'}"></i>`;
const undoIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
const flagIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4c5-5 9 3 15 0v11c-6 3-10-5-15 0"/></svg>';

function gridLines() {
  let html = '';
  for (let i = 0; i < SIZE; i++) {
    html += `<i class="gm-h" style="top:${center(i)}"></i><i class="gm-v" style="left:${center(i)}"></i>
      <i class="gm-x" style="left:${center(i)}">${'ABCDEFGHIJKLMNO'[i]}</i>
      <i class="gm-y" style="top:${center(i)}">${SIZE - i}</i>`;
  }
  for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) {
    html += `<i class="gm-point" style="top:${center(y)};left:${center(x)}"></i>`;
  }
  return html;
}

export function mount(el, ctx) {
  const root = document.createElement('div');
  root.className = 'gm-main';
  root.innerHTML = `
    <div class="gm-board">
      <div class="gm-grid">
        <div class="gm-lines" aria-hidden="true">${gridLines()}</div>
        <div class="gm-spots" role="group" aria-label="15 路棋盘，可用方向键移动，回车落子"></div>
        <i class="gm-streak" hidden></i>
      </div>
    </div>
    <div class="gm-state" aria-live="polite"></div>
    <div class="gm-players"></div>
    <div class="gm-controls"></div>`;
  el.replaceChildren(root);
  const board = root.querySelector('.gm-spots');
  const line = root.querySelector('.gm-streak');
  const state = root.querySelector('.gm-state');
  const players = root.querySelector('.gm-players');
  const controls = root.querySelector('.gm-controls');

  let room, game, busy = false, disposed = false, confirmResign = false;
  let focusPos = 112, selected = null, countdown;
  const cells = Array.from({ length: SIZE * SIZE }, (_, pos) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'gm-cell';
    cell.setAttribute('aria-label', coord(pos));
    cell.tabIndex = focusPos === pos ? 0 : -1;
    cell.dataset.pos = pos;
    board.append(cell);
    return cell;
  });

  function myTurn() {
    return !busy && !confirmResign && !game.result && !game.undo &&
      game.seats[game.moves.length % 2] === ctx.id;
  }

  function setFocus(pos, moveFocus = false) {
    cells[focusPos].tabIndex = -1;
    focusPos = pos;
    cells[pos].tabIndex = 0;
    if (moveFocus) cells[pos].focus({ preventScroll: true });
  }

  async function send(action) {
    if (busy || disposed) return;
    busy = true;
    confirmResign = false;
    selected = null;
    renderControls();
    try {
      await ctx.send({ ...action, round: game.round, ply: game.moves.length });
    } finally {
      busy = false;
      if (!disposed) renderControls();
    }
  }

  board.addEventListener('keydown', event => {
    const delta = { ArrowUp: -SIZE, ArrowDown: SIZE, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (delta === -1 && focusPos % SIZE === 0) return;
    if (delta === 1 && focusPos % SIZE === SIZE - 1) return;
    if (cells[focusPos + delta]) setFocus(focusPos + delta, true);
  });

  board.addEventListener('click', event => {
    const cell = event.target.closest('.gm-cell');
    if (!cell || !myTurn()) return;
    const pos = Number(cell.dataset.pos);
    setFocus(pos);
    if (game.moves.includes(pos)) return;
    // A first tap previews the position; taps elsewhere adjust the preview.
    const touch = event.pointerType === 'touch' ||
      (!event.pointerType && event.detail > 0 && matchMedia('(pointer: coarse)').matches);
    if (touch && selected !== pos) {
      selected = pos;
      renderControls();
    } else {
      send({ type: 'move', pos });
    }
  });

  controls.addEventListener('click', event => {
    const action = event.target.closest('button')?.dataset.action;
    if (!action || busy) return;
    switch (action) {
      case 'resign':
        confirmResign = true;
        break;
      case 'dismiss':
        confirmResign = false;
        selected = null;
        break;
      case 'confirm':
        return send({ type: 'resign' });
      case 'place':
        if (myTurn() && selected !== null) return send({ type: 'move', pos: selected });
        break;
      case 'agree':
      case 'deny':
        return send({ type: 'reply', accept: action === 'agree' });
      case 'cancel':
      case 'undo':
        return send({ type: action });
    }
    renderControls();
  });

  function renderBoard() {
    const occupied = new Map(game.moves.map((pos, i) => [pos, i]));
    const last = game.moves[game.moves.length - 1];
    board.dataset.side = game.moves.length % 2 ? 'white' : 'black';
    cells.forEach((cell, pos) => {
      const turn = occupied.get(pos);
      const type = turn === undefined ? '' : (turn % 2 ? 'gm-white' : 'gm-black');
      const cls = ['gm-cell', type, pos === last ? 'gm-last' : '', game.line?.includes(pos) ? 'gm-win' : ''].filter(Boolean).join(' ');
      if (cell.className === cls) return;
      cell.className = cls;
      const label = turn === undefined ? '' : `，${sideName(turn % 2)}第 ${turn + 1} 手`;
      cell.setAttribute('aria-label', coord(pos) + label + (pos === last ? '，最后落子' : ''));
    });
    line.hidden = !game.line;
    if (game.line) {
      const a = game.line[0], b = game.line[game.line.length - 1];
      const dx = b % SIZE - a % SIZE;
      const dy = Math.floor(b / SIZE) - Math.floor(a / SIZE);
      line.style.left = center(a % SIZE);
      line.style.top = center(Math.floor(a / SIZE));
      line.style.width = Math.hypot(dx, dy) / SIZE * 100 + '%';
      line.style.transform = `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`;
    }
  }

  function renderStatus() {
    const n = game.moves.length;
    const turn = n % 2;
    const me = game.seats[turn] === ctx.id;
    let title = me ? '轮到你落子' : '等待对方落子';
    let detail = n ? `第 ${n} 手 · ${sideName(1 - turn)} ${coord(game.moves[n - 1])}` : '黑棋先手';
    if (game.result) {
      title = !game.winner ? '本局平局' : game.winner === ctx.id ? '你赢了！' : '对方获胜';
      const reason = game.result === 'draw' ? '棋盘已满' : game.result === 'resign'
        ? sideName(game.seats.indexOf(game.winner) ^ 1) + (room.settlement?.rows.some(p=>p.left) ? '离席' : '认输')
        : sideName(game.seats.indexOf(game.winner)) + '连五';
      detail = `${reason} · 共 ${n} 手`;
    } else if (game.undo) {
      title = game.undo.id === ctx.id ? '等待对方回应' : '对方申请悔棋';
      detail = `请求撤回 ${game.undo.count} 手`;
    }
    state.innerHTML = `<div class="gm-meta"><span>第 ${game.round} 局</span>${detail}</div>
      <h3>${title}</h3>`;

    players.innerHTML = game.seats.map((id, i) => {
      const player = room.players.find(p => p.id === id);
      const active = game.result ? game.winner === id : i === turn && !game.undo;
      return `<div class="gm-player${active ? ' gm-active' : ''}">
        <div class="gm-avatar">${ctx.avatar(player)}</div>
        <div class="gm-info">
          <div class="gm-name"><strong>${ctx.esc(player.name)}</strong>${id === ctx.id ? '<small>你</small>' : ''}</div>
          <div class="gm-color">${stone(i)}${sideName(i)}<span>${game.wins[i]} 胜</span></div>
        </div>
      </div>`;
    }).join('');
  }

  function renderControls() {
    clearInterval(countdown);
    board.classList.toggle('gm-playable', myTurn());
    board.querySelector('.gm-picked')?.classList.remove('gm-picked');
    if (selected !== null) cells[selected].classList.add('gm-picked');
    const button = (action, text, kind = '', disabled = false) =>
      `<button type="button" class="gm-btn ${kind}" data-action="${action}"${busy || disabled ? ' disabled' : ''}>${text}</button>`;
    let hint, buttons;
    if (game.result) {
      hint = '再来一局将交换黑白棋';
      buttons = '';
    } else if (game.undo) {
      hint = '<span class="gm-seconds"></span> 秒后自动取消';
      buttons = game.undo.id === ctx.id
        ? button('cancel', '取消请求')
        : button('deny', '拒绝') + button('agree', '同意悔棋', 'gm-primary');
    } else if (confirmResign) {
      hint = '确定认输并结束本局？';
      buttons = button('dismiss', '继续对局') + button('confirm', '确认认输', 'gm-red');
    } else if (selected !== null) {
      hint = `已选 ${coord(selected)}，再点一次即可落子`;
      buttons = button('dismiss', '取消') + button('place', '确认落子', 'gm-primary');
    } else {
      const canUndo = game.moves.length > game.seats.indexOf(ctx.id) && !game.asked.includes(ctx.id);
      hint = game.note || '横、竖或斜线先连成五子获胜';
      buttons = button('undo', undoIcon + '悔棋', '', !canUndo) + button('resign', flagIcon + '认输');
    }
    controls.innerHTML = `<p class="gm-hint">${hint}</p>${buttons ? '<div class="gm-actions">' + buttons + '</div>' : ''}`;
    if (game.undo) {
      const seconds = controls.querySelector('.gm-seconds');
      const until = game.undo.until;
      const updateClock = () => { seconds.textContent = Math.max(0, Math.ceil((until - ctx.now()) / 1000)); };
      updateClock();
      countdown = setInterval(updateClock, 500);
    }
  }

  return {
    update(nextRoom) {
      room = nextRoom;
      const next = nextRoom.game;
      if (!game || next.round !== game.round || next.moves.length !== game.moves.length || next.undo || next.result) {
        selected = null;
        confirmResign = false;
      }
      if (!game || game.round !== next.round) setFocus(112);
      game = next;
      renderBoard();
      renderStatus();
      renderControls();
    },
    destroy() {
      disposed = true;
      clearInterval(countdown);
      root.remove();
    }
  };
}
