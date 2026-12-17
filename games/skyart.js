// Coordinates in these illustrations are local to the sprite. The runner uses
// the feet as its pivot, the same point that the physics engine collides with.
const dark='#302c4e', white='#fffdfa'
const shapes=new Map()
function path(c,d,fill=null,stroke=dark,size=2.6){
  if(!shapes.has(d))shapes.set(d,new Path2D(d))
  const p=shapes.get(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=size;c.strokeStyle=stroke;c.stroke(p)}
}
function oval(c,x,y,w,h,color,edge=null,sw=2){
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
  if(color){c.fillStyle=color;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=sw;c.stroke()}
}
function pose(c,x,y,s=1,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.lineCap=c.lineJoin='round'
}
export function sparkle(c,x,y,s,color='#fff'){
  pose(c,x,y,s)
  path(c,'M0 -13Q1 -2 10 0Q1 2 0 13Q-2 2 -10 0Q-2 -2 0 -13Z',color,null)
  c.restore()
}
function star(c,x,y,s,angle=0){
  pose(c,x,y,s,angle)
  const d='M-3 -12Q0 -19 3 -12L6 -6L13 -5Q19 -4 14 1L9 6L10 12Q11 18 5 15L0 12L-6 15Q-11 17 -10 12L-9 6L-14 1Q-19 -4 -13 -5L-6 -6Z'
  path(c,d,'#ffd041','#633d45',2.1)
  path(c,'M-9 7Q3 11 14 -3L9 6 10 12Q11 18 5 15L0 12L-6 15Q-11 17 -10 12Z','#fda22a',null)
  path(c,d,null,'#633d45',2.1)
  path(c,'M-10 -2L-4 -3 -1 -9',null,'#fff9bd',2.4)
  c.restore()
}
function rabbit(c,x,y,s,lean,t,blink=false){
  pose(c,x,y,s,lean)
  const shadow='#f2dfeb'
  // Two separate scarf tails, cotton tail and articulated feet.
  pose(c,-12,-20,1,.08*Math.sin(t*13))
  path(c,'M0 0Q-13 -11 -22 -7T-43 -6L-38 1 -42 6Q-30 9 -21 4T-2 7Z','#fa5262')
  path(c,'M-32 -4L-31 5M-27 -4L-26 4',null,'#ffbb87',2.2)
  path(c,'M0 4Q-7 7 -15 5L-28 13 -21 13 -20 19Q-10 17 0 4Z','#ef445d')
  c.restore()
  oval(c,-18,-10,7,7,'#fff',dark,2.7)
  pose(c,-8,-7,1,.36+Math.sin(t*8)*.14)
  oval(c,-3,2,7,5,shadow,dark,2.6)
  c.restore()
  path(c,'M-12 -24Q-20 -4 -6 -4H9Q20 -5 14 -23Z',white)
  path(c,'M2 -7Q12 -17 17 -11Q20 -5 13 -2Q5 1 3 -3',white)
  path(c,'M-13 -22Q-20 -20 -21 -14Q-21 -9 -15 -11L-10 -15',white)
  path(c,'M11 -16Q17 -11 23 -18Q26 -24 22 -25L15 -23',white)
  path(c,'M-16 -25Q0 -32 15 -25Q20 -19 13 -17Q1 -14 -13 -18Q-20 -19 -16 -25Z','#ff5262')
  path(c,'M1 -19L8 -19',null,'#ffa17f',2)
  pose(c,0,-34,1,Math.sin(t*7)*.028)
  pose(c,-7,-11,1,Math.sin(t*10)*.085)
  path(c,'M-7 3C-14 -7 -22 -19 -14 -22Q-5 -25 2 2',white)
  path(c,'M-11 -15L-6 -5',null,'#ffaba7',4)
  c.restore()
  pose(c,7,-11,1,.1+Math.sin(t*9)*.07)
  path(c,'M-6 2C-7 -9 -5 -26 3 -25C12 -24 5 -5 4 1',white)
  path(c,'M1 -18L0 -8',null,'#ffaba7',4.3)
  c.restore()
  path(c,'M-16 -10C-22 -7 -26 8 -17 12Q-5 18 11 14C26 11 23 -3 16 -10Q11 -15 -3 -14',white)
  path(c,'M-16 -9Q-9 -14 1 -13L2 6L-12 3Z',white,null)
  path(c,'M-19 3Q-14 13 10 12Q2 16 -12 13Q-19 11 -19 3Z',shadow,null)
  oval(c,-11,5,4.4,2.5,'#ff9b9b')
  oval(c,15,4.3,3.6,2.3,'#ff9b9b')
  if(blink)path(c,'M-10 0Q-7 -4 -4 0M9 0Q12 -4 15 0',null,dark,2.6)
  else{
    oval(c,-6,-.3,2.15,3.05,dark)
    oval(c,11,-1,2.15,3.05,dark)
    oval(c,-5.4,-1.6,.68,.76,white)
    oval(c,11.6,-2.3,.68,.76,white)
  }
  path(c,'M0 3Q3 5 6 2Q7 8 4 8Q1 8 0 3Z','#ff8a82',dark,1.6)
  star(c,-16,-10,.36,-.28)
  c.restore();c.restore()
}
export function pad(c,x,y,w,kind,t=0){
  const [rim,tint,shade]=({cloud:['#353349','#b0f0bc','#55bf87'],boost:['#8a4a34','#ffe68b','#ffa333'],
    move:['#30334e','#9cdaff','#4d9fd5'],fragile:['#4f3548','#ffd4e6','#ff8fb5']})[kind]
  pose(c,x,y,1)
  if(kind==='boost'){
    path(c,'M-14 5L12 8 -12 12 12 16 -12 20',null,rim,5)
    path(c,'M-14 5L12 8 -12 12 12 16 -12 20',null,'#fff59d',2)
    path(c,'M-20 19H20Q25 21 21 25H-21Q-25 21 -20 19Z',shade,rim,2)
  }
  const h=kind==='boost'?11:18
  c.save();c.scale(w/90,h/18)
  const d=kind==='boost'?'M-36 0H36C48 0 48 16 36 16H-36C-48 16 -48 0 -36 0Z':
    'M-32 0H32C48 0 48 16 34 15C29 20 19 20 14 17Q0 22 -12 17Q-25 22 -32 15C-49 15 -48 0 -32 0Z'
  path(c,d,shade,rim,2.3)
  path(c,'M-33 1H33Q43 1 43 8Q40 6 32 10Q21 8 14 12Q2 9 -12 12Q-23 8 -32 10Q-39 7 -43 9Q-43 1 -33 1Z',tint,null)
  path(c,d,null,rim,2.3)
  path(c,'M-33 4H-21',null,'#fff9',2)
  path(c,'M-32 12l4 -5m1 7 5 -6m2 6 3 -4m38 4 3 -4m3 3 4 -5m2 4 3 -4',null,'#39265472',1.35)
  c.restore()
  if(kind==='fragile')path(c,'M2 0L-4 7 3 9 -2 19M17 2L14 6',null,rim,2)
  if(kind==='move'){
    c.translate(Math.sin(t*4)*2,0)
    path(c,'M-7 5L-12 9 -7 13M7 5L12 9 7 13M-11 9H11',null,rim,2)
  }
  if(kind==='boost')path(c,'M-9 7L-5 3 -1 7M2 7L6 3 10 7',null,rim,2)
  c.restore()
}
function wisp(c,x,y,s,color){
  pose(c,x,y,s)
  path(c,'M-53 1Q-74 0 -61 -13Q-52 -21 -39 -17C-36 -32 -22 -35 -12 -29C-2 -59 43 -49 40 -23Q56 -29 60 -10C78 -13 78 3 66 1L16 2 -15 0 -42 2Z',color,'#7393af',2)
  path(c,'M-58 -5L-54 -11 M-52 -3L-47 -10 M-46 -3L-43 -7 M-32 7L20 6M27 7H39',null,'#91adc1',1.6)
  c.restore()
}
function balloon(c,x,y,s){
  pose(c,x,y,s,-.09)
  path(c,'M-13 21L-5 37M12 21L5 37',null,'#855563',2)
  const d='M-7 28C-44 -8 -13 -27 3 -25C30 -23 34 2 7 28Z'
  path(c,d,'#ff937c',null)
  path(c,'M0 -25C-13 -17 -12 11 -3 28H4Q16 -12 0 -25Z','#fffbdc',dark,1)
  path(c,d,null,dark,2)
  path(c,'M-7 35H7L5 44H-5Z','#ffca5e',dark,1.9)
  path(c,'M-17 -7l3 -5m-4 12 4 -6m28 10 4 -7m-5 13 3 -4',null,'#c15450',1.4)
  c.restore()
}
function plane(c,x,y,s){
  pose(c,x,y,s,-.16)
  path(c,'M-26 -12L29 -17 -18 2 -15 19 -7 8 7 16 29 -17Z','#cceafb','#476186',2)
  path(c,'M-18 2L29 -17 -10 5 7 16',null,'#476186',1.9)
  path(c,'M-15 19L-10 5 -7 8Z','#7ea6d9','#476186',1.9)
  c.setLineDash([4,6])
  path(c,'M-24 11Q-57 40 -60 14T-28 9Q-24 38 -98 38',null,'#668bb8',1.8)
  c.restore()
}
function pencilSun(c,x,y,s,moon){
  pose(c,x,y,s,.15)
  if(moon){
    path(c,'M19 -19Q-18 -7 6 21C-40 12 -26 -35 19 -19Z','#fbd775','#675f7a',2)
  }else{
    path(c,'M-21 3C-22 -24 -2 -25 12 -19C26 -13 25 18 10 21Q-17 29 -21 3Z','#ffe684','#ad8060',2.4)
    path(c,'M-15 7L-5 -12M-14 13L3 -14M-9 14L10 -16M-4 16L15 -11M4 14L15 -3M10 15L17 4',null,'#ffc547',3)
    for(let n=0;n<12;n++){
      c.rotate(Math.PI/6)
      path(c,n%2?'M27 0L35 1':'M29 -1L39 0',null,'#bd8446',2.4)
    }
  }
  c.restore()
}
// A single recycled graph-paper tile, textured once instead of per frame.
let paper
function notebook(c,w,h,depth){
  if(!paper){
    paper=document.createElement('canvas')
    paper.width=paper.height=320
    const g=paper.getContext('2d')
    g.fillStyle='#fffbed';g.fillRect(0,0,320,320)
    g.lineWidth=1.35;g.strokeStyle='#a6c4d877'
    for(let i=0;i<10;i++){
      const q=i*32+1
      g.beginPath();g.moveTo(0,q);g.lineTo(320,q);g.moveTo(q,0);g.lineTo(q,320);g.stroke()
    }
    for(let i=0;i<3000;i++){
      g.fillStyle=i%4?'#966c3011':'#ffffff8c'
      g.fillRect((i*1551.01)%320,(i*i*1.73)%320,1+(i%3),1)
    }
  }
  const y0=Math.round(depth*.38*2)/2%160
  for(let x=0;x<w;x+=160)for(let y=y0-160;y<h;y+=160)c.drawImage(paper,x,y,160,160)
}
function landscape(c,width,height,shift,t,cover=false){
  notebook(c,width,height,shift)
  c.save()
  const moon=Math.floor(shift/2400)%2===1
  if(!cover){
    c.globalAlpha=.61
    pencilSun(c,332,116,.89,moon)
    for(let i=0;i<4;i++){
      const y=((i*183+shift*.22+84)%780)-60
      wisp(c,i%2?372:20,y,.65+.1*(i%3),'#fffefa')
    }
    c.globalAlpha=.46
    if(moon)balloon(c,56,(shift*.25)%800-64,.77)
    else plane(c,90,((shift*.25+206)%800)-64,.74)
    for(let i=0;i<8;i++)sparkle(c,26+(i*131)%355,(i*239+73+shift*.18)%685-18,.38,i%2?'#a8793e':'#6d88a9')
    pose(c,0,height+Math.min(shift*.5,162))
    path(c,'M-5 -71Q27 -134 81 -90T178 -45Q203 -58 237 -42C328 -8 319 -140 411 -96V21H-5Z','#c4e9e8','#6895a2',2.5)
    for(let i=0;i<6;i++)wisp(c,i*85,11+i%2*14,1.1,'#fffef9')
    c.restore()
  }
  c.restore()
}
export function coverArt(canvas){
  canvas.width=1160;canvas.height=760
  const c=canvas.getContext('2d')
  c.scale(2,2)
  landscape(c,580,380,0,0,true)
  balloon(c,85,87,1.06)
  pencilSun(c,506,74,1.08,false)
  plane(c,162,49,.84)
  wisp(c,321,395,2.25,'#fffeef')
  wisp(c,23,164,1.44,'#ffffffaa')
  wisp(c,526,151,1.13,'#ffffffac')
  wisp(c,465,373,2.2,'#fff')
  pose(c,0,0)
  c.setLineDash([6,10])
  path(c,'M82 295Q116 215 209 237Q260 262 312 245T475 109',null,'#82a0bf',3)
  c.restore()
  pad(c,108,300,132,'cloud')
  pad(c,488,197,127,'cloud')
  pad(c,300,297,162,'boost')
  for(const [x,y,s] of [[412,100,1.45],[194,147,.94],[137,228,.48],[470,266,.68]])star(c,x,y,s,.22)
  for(const [x,y,s] of [[394,63,.65],[449,110,.76],[512,242,1.1],[151,133,1.1],[260,263,.8],[212,221,.7]])sparkle(c,x,y,s,'#665198')
  for(const [x,y] of [[214,240],[192,258],[375,236]]){pose(c,x,y,1,.4);path(c,'M0 0V22',null,'#82a0bf',3);c.restore()}
  rabbit(c,323,246,2.88,-.14,.25)
}
export function paintScene(c,r,t,fx){
  landscape(c,400,640,r.camera,t)
  const y=v=>640+r.camera-v
  for(const p of r.platforms){
    const top=y(p.y)
    if(top<-45||top>705)continue
    pad(c,p.x,top,p.w,p.kind,t)
    if(p.star)star(c,p.x,top-36+Math.sin(t*3.1+p.id)*2,.76,Math.sin(t*3+p.id)*.14)
  }
  for(const v of fx){
    c.save()
    const a=v.age/v.life
    c.globalAlpha=1-a*a
    const x=v.x+v.vx*v.age,sy=y(v.y+v.vy*v.age-230*v.age*v.age)
    if(v.shine)sparkle(c,x,sy,v.size*(1-.4*a),v.color)
    else oval(c,x,sy,v.size,v.size*.78,v.color)
    c.restore()
  }
  const face=r.vx<-1?-1:r.vx>1?1:r.facing||1
  for(const dx of [-400,0,400]){
    if(r.x+dx < -50 || r.x+dx>450) continue
    pose(c,r.x+dx,y(r.y))
    c.scale(face,1)
    const squish=Math.max(0,(r.bounce||0)-t)/.115
    c.scale(1+.12*squish,1-.21*squish)
    rabbit(c,0,0,.8,.11*Math.abs(r.vx)/330-.05,t,t%4>3.88)
    c.restore()
  }
}
