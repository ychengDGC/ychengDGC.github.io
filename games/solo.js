import {icon} from './visuals.js?v=c66b516716'
import {createRun,stepRun} from './altitude.js?v=c66b516716'
import {paintScene,coverArt,pad} from './skyart.js?v=c66b516716'

const bestOf=(a,b)=>b.height>a.height||b.height===a.height&&b.stars>a.stars?b:a
const rules=[['cloud','普通云','落脚后自动起跳'],['move','移动云','会左右飘动'],['boost','弹簧云','跳得更高'],['fragile','粉色云','只能踩一次']]
export const skyHelp=`<div class="instructions"><h3>踩云往上跳</h3>
  <p>小兔会自动起跳。用方向键或 A、D 左右移动，手机按住画面左侧或右侧。越过屏幕边缘会从另一侧出现。</p>
  <p>下落时踩中云台即可再次起跳。蓝云会移动，金色弹簧能跳得更高，粉云只能踩一次。掉出画面底部，本局结束。</p>
  <h3>记录与暂停</h3><p>按最高高度记录个人最佳，同高时看星星数。不消耗或奖励摸鱼币。按空格键暂停或继续。切换标签页或按 F2 后，回来可手动继续。</p></div>`

export function showCatalog(el,initial,start){
  let best=initial
  el.innerHTML=`<article class="sky-cover">
    <button type="button" class="sky-art" aria-label="开始云端蹦蹦" tabindex="-1"><canvas aria-hidden="true"></canvas></button>
    <div class="sky-copy"><div class="sky-tag">${icon('pad',20)} 单人挑战</div>
    <h2>云端蹦蹦</h2><p>踩云往上跳，帮小兔收集星星。</p>
    <div class="sky-bestline">${icon('trophy',18)}<span>个人最佳</span><strong></strong></div>
    <button type="button" class="primary sky-start" data-play="sky">${icon('play',20)}开始游戏</button>
    </div></article>
    <p class="sky-note">${icon('account',17)}最佳成绩随账号保存，不影响摸鱼币。</p>`
  coverArt(el.querySelector('canvas'))
  function updateBest(next){
    best=bestOf(best,next)
    el.querySelector('strong').textContent=best.height?`${best.height} 米 · ${best.stars} 颗星`:'还没有记录'
  }
  updateBest(best)
  el.querySelectorAll('button').forEach(button=>button.onclick=()=>start(best))
  return {updateBest}
}

export function playSky(main,{best,chime,wake,onBest,back}){
  main.className='sky-play'
  main.innerHTML=`<div class="sky-board">
    <div class="sky-top"><button class="subtle" id="sky-back">${icon('back',19)}返回合集</button><h1>云端蹦蹦</h1>
      <button class="subtle" data-op="help">${icon('help',18)}玩法</button></div>
    <section id="sky-stage" aria-label="云端蹦蹦游戏区" data-phase="running">
      <canvas id="sky-canvas" tabindex="0" width="800" height="1280" aria-label="用左右方向键移动，空格键暂停。手机按住画面左边或右边。"></canvas>
      <div class="sky-hud">
       <div class="sky-score"><strong id="sky-height">0</strong>米</div>
       <div class="sky-stars">${icon('star',20)}<b id="sky-stars">0</b></div>
       <button id="sky-pause" aria-label="暂停游戏" title="暂停游戏（空格键）">${icon('pause',21)}</button>
      </div>
      <div id="sky-hint"><span>← 左移</span><span>右移 →</span></div>
      <div class="sky-mask" hidden><div class="sky-modal" role="group" aria-live="polite">
        <div class="sky-emblem"></div><h2></h2><p></p><div class="sky-status"></div>
        <button class="primary" id="sky-resume">${icon('play')}继续游戏</button>
        <button class="primary" id="sky-retry">${icon('reconnect')}再来一次</button>
        <button class="sky-exit">返回合集</button>
      </div></div>
    </section>
    <div class="sky-touch">按住画面左侧或右侧移动</div>
    </div>
    <aside class="sky-guide">
      <div class="sky-record">${icon('trophy',23)} 个人最佳 <strong><b id="sky-best"></b> 米</strong></div>
      <section><h2>操作方法</h2>
      <p>小兔自动跳，左右两侧可以穿屏。</p>
      <div class="sky-keys"><kbd>←</kbd><kbd>→</kbd><small>或</small><kbd>A</kbd><kbd>D</kbd><span>左右移动</span></div>
      <div class="sky-keys"><kbd>空格键</kbd><span>暂停 / 继续</span></div>
      </section>
      <section class="sky-clouds"><h2>云朵图鉴</h2>
      ${rules.map(([,name,note])=>`<div><canvas width="150" height="60" aria-hidden="true"></canvas><b>${name}</b><span>${note}</span></div>`).join('')}
      </section>
    </aside>`
  const $=s=>main.querySelector(s)
  const stage=$('#sky-stage'),canvas=$('#sky-canvas'),layer=$('.sky-mask')
  const c=canvas.getContext('2d',{alpha:false})
  c.scale(2,2)
  main.querySelectorAll('.sky-clouds canvas').forEach((el,i)=>{
    const g=el.getContext('2d')
    g.scale(1.65,1.65);pad(g,44,7,72,rules[i][0])
  })
  const keys=new Set(),pointers=new Map(),controller=new AbortController()
  const listen=(el,type,listener,opts={})=>el.addEventListener(type,listener,{...opts,signal:controller.signal})
  const readout=$('#sky-height'),stars=$('#sky-stars'),record=$('#sky-best'),hint=$('#sky-hint')
  const step=1/120
  let run,anim,t,prev,acc,fx,phase,disposed=false,base
  function updateBest(next){
    best=bestOf(best,next)
    record.textContent=String(best.height)
  }
  updateBest(best)
  function commit(){
    const score={height:run.height,stars:run.stars}
    if(bestOf(best,score)===score){updateBest(score);onBest(score)}
  }
  function effect(e){
    const hit=e.type==='land'
    if(hit)run.bounce=t+.115
    const shine=e.type==='boost'||e.type==='star'
    if(e.type==='star')chime([990,1320])
    else if(e.type==='boost')chime([440,659,880])
    else if(e.type==='break')chime([275,196])
    else if(hit&&run.height>13)chime([e.y%100+335])
    if(e.type==='end')return
    for(let i=0;i<(hit?5:11);i++){
      const color=shine?i%2?'#fbb829':'#ff8031':hit?'#56b6b1':'#ed77a0'
      fx.push({x:e.x,y:e.y,vx:(Math.random()-.5)*240,vy:Math.random()*(hit?95:230),age:0,
        life:.25+Math.random()*.29,size:shine?.26+Math.random()*.35:1+Math.random()*3,color,shine})
    }
  }
  function draw(){
    paintScene(c,run,t,fx)
    if(readout.textContent!==String(run.height))readout.textContent=String(run.height)
    if(stars.textContent!==String(run.stars))stars.textContent=String(run.stars)
  }
  function tick(ms){
    if(disposed||phase!=='running')return
    if(prev!==null)acc+=Math.max(0,Math.min((ms-prev)/1000,.083))
    prev=ms
    const left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD')
    const axis=pointers.size?Array.from(pointers.values()).at(-1):Number(right)-Number(left)
    if(axis){run.facing=axis;hint.hidden=true}
    while(acc>=step&&!run.over){
      t+=step;acc-=step
      for(const e of stepRun(run,axis,step))effect(e)
      for(const p of fx)p.age+=step
      if(fx.length)fx=fx.filter(p=>p.age<p.life)
    }
    draw()
    if(run.over){chime([392,294,196]);stop('over');return}
    anim=requestAnimationFrame(tick)
  }
  function stop(why='paused'){
    if(disposed||phase!=='running')return
    cancelAnimationFrame(anim)
    keys.clear();pointers.clear()
    phase=stage.dataset.phase=why
    const over=why==='over'
    const fresh=run.height>base.height||run.height===base.height&&run.stars>base.stars
    commit()
    layer.hidden=false;$('#sky-pause').hidden=true
    $('.sky-emblem').innerHTML=icon(over?'trophy':'pause',27)
    $('.sky-modal h2').textContent=over?fresh?'刷新个人最佳！':'本局结束':'已暂停'
    $('.sky-modal p').textContent=`${run.height} 米  ·  ${run.stars} 颗星`
    $('.sky-status').textContent=`个人最佳 ${best.height} 米  ·  ${best.stars} 颗星`
    $('#sky-resume').hidden=over;$('#sky-retry').hidden=!over
    if(!document.querySelector('dialog[open]'))$(over?'#sky-retry':'#sky-resume').focus({preventScroll:true})
  }
  function launch(fresh){
    if(disposed||phase==='running'||document.querySelector('dialog[open]'))return
    if(fresh){
      run=createRun();t=0;fx=[];acc=0;base=best;hint.hidden=false
    }
    prev=null
    phase=stage.dataset.phase='running'
    layer.hidden=true;$('#sky-pause').hidden=false
    canvas.focus({preventScroll:true})
    wake()
    if(fresh)chime([523,784])
    draw()
    anim=requestAnimationFrame(tick)
  }
  const pause=()=>stop()
  const exit=()=>{commit();back(best)}
  $('#sky-back').onclick=exit;$('.sky-exit').onclick=exit
  $('#sky-pause').onclick=pause
  $('#sky-resume').onclick=()=>launch(false)
  $('#sky-retry').onclick=()=>launch(true)
  const moves=['ArrowLeft','ArrowRight','KeyA','KeyD']
  listen(window,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||document.querySelector('dialog[open]'))return
    if(e.code==='Space'||e.code==='Escape'){
      if(e.code==='Space'&&e.target?.closest?.('button:not(#sky-resume):not(#sky-retry)'))return
      e.preventDefault()
      if(e.repeat)return
      if(phase==='running')pause()
      else if(phase==='paused')launch(false)
      else if(e.code==='Space')launch(true)
    }else if(moves.includes(e.code)&&phase==='running'){
      e.preventDefault();keys.add(e.code)
    }
  })
  listen(window,'keyup',e=>keys.delete(e.code))
  const steer=e=>{const b=canvas.getBoundingClientRect();pointers.set(e.pointerId,e.clientX<b.left+b.width/2?-1:1)}
  listen(canvas,'pointerdown',e=>{
    if(phase!=='running'||e.button!==0)return
    e.preventDefault();canvas.setPointerCapture(e.pointerId);steer(e)
    canvas.focus({preventScroll:true})
  })
  listen(canvas,'pointermove',e=>{if(pointers.has(e.pointerId))steer(e)})
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,name,e=>pointers.delete(e.pointerId))
  listen(canvas,'contextmenu',e=>e.preventDefault())
  listen(window,'blur',pause)
  listen(window,'pagehide',pause)
  listen(document,'visibilitychange',()=>{if(document.hidden)pause()})
  launch(true)
  return {playing:true,pause,updateBest,destroy(){
    if(disposed)return
    disposed=true;cancelAnimationFrame(anim);controller.abort();commit()
  }}
}
