import {rank,classify,beats,hints} from './combo.js?v=63ea5cdda6'

const labels=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王']
const symbols=['♠','♥','♣','♦']
const suits=['黑桃','红心','梅花','方块']
const name=id=>(id<52?suits[id%4]:'')+labels[rank(id)]
const signed=n=>n>0?'+'+n:String(n)
const crown='<svg width="17" height="17" viewBox="0 0 24 24" fill="#ffcf48" stroke="#794112" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M4 17 2 6l6 4 4-7 4 7 6-4-2 11ZM5 20h14"/></svg>'
const bulb='<svg width="17" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 17Q9 15 7 13a7 7 0 1 1 10 0q-2 2-2 4H9Zm1 4h4M12 17v-6"/></svg>'
const back='<span class="ll-back" aria-hidden="true"><i>♦</i></span>'
function face(id) {
  const label=labels[rank(id)],joker=id>=52,red=joker?id===53:id%2===1
  const symbol=joker?'★':symbols[id%4]
  return `<span class="ll-face${red?' ll-red':''}${joker?' ll-joker':''}" aria-hidden="true"><b>${label}</b><i>${symbol}</i><em>${symbol}</em></span>`
}
function fan(cards){
  return `<div class="ll-fan" aria-label="${cards.map(name).join('、')}">${cards.map(id=>'<div>'+face(id)+'</div>').join('')}</div>`
}
function tag(g,i,id){
  if(g.landlord)return id===g.landlord?`<span class="ll-tag ll-lord">${crown}地主</span>`:'<span class="ll-tag">农民</span>'
  return `<span class="ll-tag">${g.bids[i]===null?'待叫分':g.bids[i]?g.bids[i]+' 分':'不叫'}</span>`
}

export function mount(el,ctx){
  el.innerHTML=`<section id="ll-table" aria-label="斗地主牌桌">
    <div class="ll-meta">
      <div><b id="ll-round"></b><span class="ll-progress"></span></div>
      <span class="ll-rewards">总分最高 +2 币，最低 −2 币</span>
      <button id="ll-record" aria-expanded="false">计分板 <i>⌄</i></button>
    </div>
    <div class="ll-sheet" hidden></div>
    <div class="ll-felt">
      <div class="ll-seats"><div id="ll-prev"></div>
        <div class="ll-bank"><div id="ll-bottom" aria-label="底牌"></div><div class="ll-base"></div></div>
        <div id="ll-next"></div></div>
      <div class="ll-middle"></div>
      <div class="ll-message" role="status"><i id="ll-clock"></i><b id="ll-turn"></b></div>
    </div>
    <div class="ll-tray">
      <div class="ll-tools"><div class="ll-self"></div><div class="ll-actions"></div></div>
      <div class="ll-guide" role="status"></div>
      <div class="ll-hand" aria-label="我的手牌"></div>
    </div>
    <div class="ll-reveal"></div>
  </section>`
  const $=s=>el.querySelector(s),board=$('#ll-table'),hand=$('.ll-hand'),clock=$('#ll-clock')
  const compact=matchMedia('(max-width: 650px)')
  let room,g,me,choice=new Set(),options=[],hintAt=0,drag=null,sending=false,gone=false,timed=false
  const mine=()=>g.turnId===ctx.id
  const owner=id=>room.players.find(p=>p.id===id)
  const display=id=>id===ctx.id?'你':ctx.esc(owner(id)?.name||'玩家')
  function seat(i){
    const p=room.players[i],n=g.counts[i]
    const state=p.left?'托管':g.passed.includes(p.id)?'不出':p.id===g.turnId?(g.phase==='bid'?'叫分中':'出牌中'):g.last?.id===p.id?'刚出牌':''
    return `<div class="ll-player${p.id===g.turnId?' ll-turn':''}">
      <div class="ll-portrait">${ctx.avatar(p)}${tag(g,i,p.id)}</div>
      <div class="ll-info"><b title="${ctx.esc(p.name)}">${ctx.esc(p.name)}</b>
        <span class="ll-count${n<=2?' ll-low':''}"><i></i>${n} 张</span>
        <small>${state}</small></div><strong class="ll-total">${signed(g.scores[i])}<small> 总分</small></strong></div>`
  }
  const intermission=()=>g.phase==='break'||g.phase==='done'
  function sheet(){
    $('#ll-round').textContent='第 '+g.number+' / 6 轮'
    $('.ll-progress').innerHTML=Array.from({length:6},(_,i)=>`<i class="${i<g.recap.length?'finished':i===g.number-1?'current':''}"></i>`).join('')
    $('.ll-sheet').innerHTML=`<table><thead><tr><th>轮次</th>${room.players.map(p=>`<th>${display(p.id)}</th>`).join('')}</tr></thead>
      <tbody>${g.recap.map(h=>`<tr><td>第 ${h.number} 轮 <small>${h.bid} × ${h.multiplier}</small></td>${h.scores.map((n,i)=>`<td class="${n>0?'ac-up':'ac-down'}">${h.landlord===room.players[i].id?crown:''}${signed(n)}</td>`).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th>累计分</th>${g.scores.map(n=>`<th>${signed(n)}</th>`).join('')}</tr></tfoot></table>
      <p>${crown} 标记当轮地主。第 6 轮结束后才结算摸鱼币，并列同奖罚，全员同分不增减。</p>`
  }
  $('#ll-record').onclick=e=>{
    const panel=$('.ll-sheet')
    panel.hidden=!panel.hidden;e.currentTarget.setAttribute('aria-expanded',String(!panel.hidden))
  }
  function center(){
    const done=g.phase==='done',last=g.last
    let heading='',body=''
    if(intermission()){
      const h=g.recap.at(-1)
      heading=(done?'第 6 轮 · ':'')+(g.winner===g.landlord?'地主':'农民')+'获胜'+(g.spring?' · '+g.spring:'')
      body=`<div class="ll-closing"><small>${display(g.winner)} · ${ctx.esc(last.combo.name)}</small>${fan(last.cards)}</div><div class="ll-winners">${room.players.map((p,i)=>`<span>${display(p.id)} <b>${signed(h.scores[i])}</b></span>`).join('')}</div>`
    }else if(g.phase==='bid'){
      heading=g.deal>1?'无人叫分，重新发牌':'叫地主'
      body=`<p>${g.bid?'当前最高 '+g.bid+' 分，请叫更高分或选择不叫':'叫到 3 分直接成为地主'}</p>`
    }else if(last){
      heading=`${display(last.id)}<span class="ll-kind">${ctx.esc(last.combo.name)}</span>`
      body=fan(last.cards)
    }else{
      heading=g.counts.every(n=>n>=17)?'地主先出牌':'重新领出'
      body=`<p>${mine()?'请选择任意合法牌型':display(g.turnId)+' 领出'}</p>`
    }
    $('.ll-middle').innerHTML=`<div class="ll-center${intermission()?' ll-finish':''}${last?' ll-placed':''}"><h3>${heading}</h3>${body}</div>`
    $('#ll-turn').innerHTML=done?'6 轮已结束，按总分结算':g.phase==='break'?'秒后开始第 '+(g.number+1)+' 轮':
      (mine()?'轮到你': '等待 '+display(g.turnId)+' ')+(g.phase==='bid'?'叫分':'出牌')
    $('.ll-message').classList.toggle('ll-your',mine())
    clock.hidden=done
  }
  function renderHand(){
    if(!g||intermission())return
    drag=null
    const cards=g.hand
    let rows=[cards]
    if(compact.matches&&cards.length>11){
      // Keep pairs and bombs together when a nearby row boundary permits.
      let cut=Math.ceil(cards.length/2)
      const breaks=cards.map((id,i)=>i>0&&rank(id)!==rank(cards[i-1])?i:0)
        .filter(i=>i>0&&i<=11&&cards.length-i<=11&&Math.abs(i-cut)<=2)
      if(breaks.length)cut=breaks.sort((a,b)=>Math.abs(a-cut)-Math.abs(b-cut))[0]
      rows=[cards.slice(0,cut),cards.slice(cut)]
    }
    hand.innerHTML=rows.map(row=>`<div class="ll-row">${row.map(id=>
      `<button type="button" class="ll-card" data-card="${id}" aria-label="${name(id)}" aria-pressed="false" ${g.phase!=='play'?'disabled':''}>${face(id)}</button>`).join('')}</div>`).join('')
    paint()
  }
  function paint(){
    for(const btn of hand.querySelectorAll('[data-card]'))btn.setAttribute('aria-pressed',String(choice.has(+btn.dataset.card)))
    if(!g)return
    const guide=$('.ll-guide')
    if(g.phase==='bid'){
      guide.textContent=g.bids[me]===null?'你的手牌 · 17 张':g.bids[me]?'你叫了 '+g.bids[me]+' 分':'你选择了不叫'
      for(const b of el.querySelectorAll('[data-bid]'))b.disabled=sending||!mine()||timed||(+b.dataset.bid>0&&+b.dataset.bid<=g.bid)
    }else if(g.phase==='play'){
      const combo=classify([...choice]),ok=beats(combo,g.last?.combo)
      const locked=sending||timed||!mine()
      $('#ll-pass').disabled=locked||!g.last
      $('#ll-play').disabled=locked||!ok
      $('#ll-hint').disabled=locked||!options.length
      $('#ll-clear').disabled=sending||!choice.size
      guide.textContent=choice.size?
        (!combo?'已选 '+choice.size+' 张，请调整牌型':!ok&&mine()?combo.name+' · 压不过上一手':combo.name+' · 已选 '+choice.size+' 张'):
        mine()&&!options.length?'没有更大的牌，可以选择不出':mine()?'点击或滑动选牌，点提示切换出法':'等待时也可以提前选牌'
    }else guide.textContent=''
  }
  function select(cards){
    choice=new Set(cards);paint()
  }
  function timer(){
    if(!g||g.phase==='done'||gone)return
    const secs=Math.max(0,Math.ceil((g.deadline-ctx.now())/1000))
    if(clock.textContent!==String(secs))clock.textContent=String(secs)
    clock.classList.toggle('ll-timeout',secs<=5)
    if(timed!==(secs===0)){timed=secs===0;paint()}
  }
  async function send(action){
    if(sending||timed||gone||!mine())return
    const seq=g.seq
    sending=true;paint()
    try{
      await ctx.send({...action,seq})
    }finally{sending=false;if(!gone)paint()}
  }
  $('.ll-actions').onclick=e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled||sending)return
    if(b.dataset.bid!==undefined)send({type:'bid',value:+b.dataset.bid})
    if(b.id==='ll-pass')send({type:'pass'})
    if(b.id==='ll-play')send({type:'play',cards:[...choice]})
    if(b.id==='ll-clear'){hintAt=0;select([])}
    if(b.id==='ll-hint'&&options.length)select(options[hintAt++%options.length])
  }
  hand.onclick=e=>{
    const btn=e.target.closest('[data-card]')
    if(!btn||btn.disabled||e.detail!==0||sending)return
    const id=+btn.dataset.card
    if(choice.has(id))choice.delete(id);else choice.add(id)
    paint()
  }
  function track(button){
    const end=g.hand.indexOf(+button.dataset.card)
    if(end<0||end===drag.end)return
    drag.end=end
    choice=new Set(drag.was)
    for(let i=Math.min(drag.first,end);i<=Math.max(drag.first,end);i++){
      if(drag.add)choice.add(g.hand[i])
      else choice.delete(g.hand[i])
    }
    paint()
  }
  hand.onpointerdown=e=>{
    const btn=e.target.closest('[data-card]')
    if(drag||!btn||btn.disabled||g.phase!=='play'||e.button!==0||sending)return
    e.preventDefault()
    const id=+btn.dataset.card
    drag={id:e.pointerId,first:g.hand.indexOf(id),was:new Set(choice),add:!choice.has(id)}
    hand.setPointerCapture(e.pointerId)
    track(btn)
  }
  hand.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-card]')
    if(over&&hand.contains(over))track(over)
  }
  hand.onpointerup=hand.onpointercancel=hand.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
  hand.oncontextmenu=e=>e.preventDefault()
  const interval=setInterval(timer,200)
  compact.addEventListener('change',renderHand)
  return {
    update(next){
      const prev=g
      room=next;g=room.game;me=room.players.findIndex(p=>p.id===ctx.id)
      sheet()
      const handChanged=!prev||prev.phase!==g.phase||prev.deal!==g.deal||prev.hand.join(',')!==g.hand.join(',')
      if(!prev||handChanged||prev.turnId===ctx.id&&prev.seq!==g.seq)choice.clear()
      if(mine()&&(!prev||prev.turnId!==ctx.id||prev.phase!==g.phase))ctx.chime?.([659,880])
      if(prev&&g.bombs>prev.bombs)ctx.chime?.([196,247,392])
      board.dataset.seq=String(g.seq);board.dataset.phase=g.phase
      board.classList.toggle('ll-mine',mine())
      $('#ll-prev').innerHTML=seat((me+2)%3)
      $('#ll-next').innerHTML=seat((me+1)%3)
      $('#ll-bottom').innerHTML=g.bottom?g.bottom.map(face).join(''):back.repeat(3)
      $('.ll-base').innerHTML=`底分 <b>${g.bid||'–'}</b> <span>·</span> 倍数 <b>×${g.multiplier}</b>`
      center()
      const player=room.players[me]
      $('.ll-self').innerHTML=`${ctx.avatar(player)}<b>我</b>${tag(g,me,ctx.id)}<span>${g.counts[me]} 张</span><strong>总分 ${signed(g.scores[me])}</strong>`
      options=g.phase==='play'&&mine()?hints(g.hand,g.last?.combo):[]
      hintAt=0;timed=false
      $('.ll-actions').innerHTML=g.phase==='bid'?[0,1,2,3].map(n=>`<button data-bid="${n}">${n?n+' 分':'不叫'}</button>`).join(''):
        g.phase==='play'?`<button id="ll-clear">重选</button><button id="ll-pass">不出</button><button id="ll-hint">${bulb}提示</button><button id="ll-play">出牌</button>`:
        g.phase==='break'?'<b>本轮结束，已累计得分</b>':'<a href="#after">查看总排名 ↓</a>'
      $('.ll-reveal').innerHTML=intermission()&&g.revealed?`<details><summary>查看各家余牌</summary>${room.players.map((p,i)=>
        `<section><b>${display(p.id)} · ${g.counts[i]} 张</b>${g.revealed[i].length?fan(g.revealed[i]):'<small>已出完</small>'}</section>`).join('')}</details>`:''
      if(intermission()){drag=null;hand.innerHTML=''}
      else if(handChanged)renderHand()
      else paint()
      hand.hidden=intermission()
      $('.ll-guide').hidden=intermission()
      timer()
    },
    finishStroke(){drag=null},
    destroy(){gone=true;clearInterval(interval);compact.removeEventListener('change',renderHand);el.replaceChildren()}
  }
}
