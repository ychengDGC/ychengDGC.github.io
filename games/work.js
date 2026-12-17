import {icon} from './visuals.js?v=c66b516716'

// Local example data. Nothing in this view is sent to the room service.
const tasks=[
 ['需求梳理','汇总一线反馈，合并重复需求','产品组',-6,100,'共整理 23 条反馈'],
 ['内容更新','复核帮助中心目录及历史链接','运营组',-5,100,'已移除失效链接'],
 ['数据核对','统一周报统计口径','数据组',-4,100,'按自然周统计'],
 ['交互设计','确认移动端表单字段顺序','设计组',-3,100,'方案已评审'],
 ['需求梳理','补充批量导入的校验规则','产品组',-2,100,'交付研发组'],
 ['流程优化','整理跨部门审批节点','项目组',0,90,'待确认两处例外情况'],
 ['内容更新','核对新用户引导文案','运营组',0,85,'校对第二版'],
 ['版本迭代','修复列表切换时的定位问题','研发组',1,80,'等待回归验证'],
 ['数据核对','核验本周各渠道新增数据','数据组',1,75,'补齐渠道来源'],
 ['交互设计','完善空白页和异常状态提示','设计组',2,70,'同步组件规范'],
 ['测试验收','复测导入与导出功能','测试组',2,60,'覆盖常用文件格式'],
 ['版本迭代','优化首屏加载时间','研发组',3,55,'完成对照测试'],
 ['项目管理','汇总阶段成果和待确认事项','项目组',3,50,'周会讨论'],
 ['内容更新','更新产品操作手册截图','运营组',4,45,'等待版本确认'],
 ['测试验收','整理移动端兼容性测试记录','测试组',5,35,'补充平板端数据'],
 ['数据核对','核对本月趋势图与明细表','数据组',5,30,'按区域抽样'],
 ['流程优化','编写问题反馈处理指南','产品组',6,20,'整理典型案例'],
 ['版本迭代','汇总版本变更记录','研发组',7,10,'待合并修订'],
 ['测试验收','复核上线检查清单','测试组',8,0,'等待提测'],
 ['项目管理','归档会议纪要和验收文档','项目组',9,0,'统一命名规则'],
 ['需求梳理','汇总下一阶段需求优先级','产品组',10,0,'安排需求评审'],
 ['项目管理','确认下阶段项目排期','项目组',11,0,'与各组确认工时']
]
const columns=['工作模块','任务事项','负责小组','计划完成日','状态','完成进度','备注']
function dateFor(offset){
  const d=new Date()
  d.setDate(d.getDate()+offset)
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
function statusOf(n){return n===100?'已完成':n?'进行中':'未开始'}
function setupSheet(view){
  view.innerHTML=`<header class="sheet-top">
    <img src="./sheet.svg" alt="" width="30" height="30">
    <h1 id="sheet-title">项目进度表</h1><span class="sheet-read">只读</span>
    <button id="work-back" title="切换视图 (F2)" aria-label="切换视图" aria-keyshortcuts="F2">${icon('work',19)}<kbd>F2</kbd></button>
  </header>
  <div class="sheet-tools">
    <label class="sheet-filter"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 5h16M5 10h10m-7 5h4"/></svg>
    <select aria-label="按状态筛选"><option value="">全部状态</option><option>已完成</option><option>进行中</option><option>未开始</option></select>
    <svg width="14" height="14" viewBox="0 0 20 20"><path d="M4 7l6 6 6-6" stroke="currentColor" stroke-width="2" fill="none"/></svg></label>
    <label class="sheet-search"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><path d="m13 13 5 5"/></svg>
    <input type="search" placeholder="查找任务" aria-label="查找任务" autocomplete="off"></label>
  </div>
  <div class="sheet-grid" tabindex="0" aria-label="项目任务列表" autofocus>
    <table><colgroup><col><col><col><col><col><col><col><col></colgroup>
      <thead><tr><th>#</th>${columns.map((c,i)=>`<th scope="col"><button title="按${c}排序" data-col="${i}">${c}<span aria-hidden="true"></span></button></th>`).join('')}</tr></thead>
      <tbody></tbody>
    </table>
    <p class="sheet-empty" hidden>没有找到符合条件的任务</p>
  </div>
  <footer class="sheet-foot"><strong>任务明细</strong><span role="status"></span></footer>`
  const find=s=>view.querySelector(s)
  const rows=tasks.map(([area,name,team,offset,percent,note])=>[area,name,team,dateFor(offset),statusOf(percent),percent,note])
  const query=find('input'), filter=find('select'), grid=find('.sheet-grid')
  let col=3, direction=1
  function render(){
    const q=query.value.toLowerCase().trim()
    const matches=rows.filter(row=>(!filter.value||row[4]===filter.value)&&row.join(' ').toLowerCase().includes(q))
    matches.sort((a,b)=>direction*(col===5?a[col]-b[col]:a[col].localeCompare(b[col],'zh-CN')))
    view.querySelectorAll('[data-col]').forEach(btn=>{
      const sorted=Number(btn.dataset.col)===col
      btn.parentElement.setAttribute('aria-sort',sorted?(direction===1?'ascending':'descending'):'none')
    })
    find('tbody').innerHTML=matches.map(([area,name,team,day,status,done,note],i)=>`<tr>
      <th scope="row">${i+1}</th><td>${area}</td><td>${name}</td><td>${team}</td><td>${day}</td>
      <td><span class="sheet-state" data-state="${status}">${status}</span></td>
      <td><div class="sheet-progress"><i style="--percent:${done}%"></i>${done}%</div></td>
      <td>${note}</td></tr>`).join('')
    find('.sheet-empty').hidden=matches.length>0
    find('.sheet-foot span').textContent=`共 ${matches.length} 项　已完成 ${matches.filter(r=>r[5]===100).length} 项`
    grid.scrollTop=0
  }
  query.oninput=filter.onchange=render
  find('thead').onclick=e=>{
    const btn=e.target.closest('[data-col]')
    if(!btn)return
    const next=Number(btn.dataset.col)
    direction=next===col?-direction:1
    col=next
    render()
  }
  render()
}

export function installWorkView(onEnter,onReturn){
  // A top-layer dialog also covers an existing game modal, preserving its form and focus.
  const view=document.createElement('dialog')
  view.id='work-view'
  view.setAttribute('aria-labelledby','sheet-title')
  document.body.append(view)
  setupSheet(view)
  const favicon=document.querySelector('link[rel~="icon"]')
  const gameIcon=favicon?.href
  const theme=document.querySelector('meta[name="theme-color"]')
  const gameTheme=theme?.content
  let gameTitle=document.title
  function toggle(){
    const entering=!view.open
    if(entering){
      gameTitle=document.title
      view.showModal()
    }else view.close()
    document.documentElement.classList.toggle('work-active',entering)
    document.title=entering?'项目进度表 · 工作台':gameTitle
    if(favicon)favicon.href=entering?'./sheet.svg':gameIcon
    if(theme)theme.content=entering?'#ffffff':gameTheme
    if(entering)onEnter()
    else onReturn()
  }
  view.querySelector('#work-back').onclick=toggle
  // Escape and long key presses should never reveal the game by accident.
  view.addEventListener('cancel',event=>event.preventDefault())
  window.addEventListener('keydown',event=>{
    if((event.key!=='F2'&&event.code!=='F2')||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return
    event.preventDefault()
    event.stopImmediatePropagation()
    if(!event.repeat)toggle()
  },true)
  return {
    toggle,
    get active(){return view.open},
    setGameTitle(title){
      gameTitle=title
      if(!view.open)document.title=title
    }
  }
}
