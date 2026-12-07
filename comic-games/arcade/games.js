/* Comic Motion. Game rules are independent of the camera input adapter. */
(function(){
  'use strict';
  const W=1100,H=680,INK='#21344f',PAPER='#ffffff';
  const {clamp,advanceFlight,kogoroSleepPose,doraFallSpeed,KOGORO_SLEEP_DURATION,CONAN_PLAYER,conanWatchPoint}=window.MotionLogic;
  const META={
    naruto:{title:'影分身训练',kicker:'NARUTO / SHADOW CLONE',accent:'#df6540',duration:45,mission:'找出露出破绽的分身',description:'观察护额的图案，击破不同的分身。连续找出六个异常分身，完成训练。',note:'锁定只代表瞄准稳定，不会提前透露答案。看准以后，再出手。',camera:[['胸口十字交叉','双手放到对侧胸口，前臂交叉成X形，保持片刻。'],['抬手瞄准 · 下压投掷','准星锁定后，手轻轻向下一点即可投掷。'],['继续找不同','分身会增加并交换位置，继续寻找异常护额。']],keyboard:[['Enter 开始训练','先观察正常护额，再进入挑战。'],['鼠标瞄准 · 单击投掷','准星圆环完成后单击，也可按空格。'],['连续击破六个','分身会增加并交换位置，找出六个异常分身完成训练。']]},
    conan:{title:'沉睡的小五郎',kicker:'CONAN / DETECTIVE CASE',accent:'#367c83',duration:30,mission:'抓住一次发射的机会',description:'瞄准小五郎的上半身，等圆环锁定后发射。三针之内，让推理正式开始。',note:'体感时请小幅转头。锁定后闭左眼或右眼，另一只眼睁开，再睁开发射。',camera:[['单手抬腕','任一只手抬到胸前，停留片刻。'],['小幅转头瞄准','锁定后出现「单眼眨眼发射」提示。'],['单眼眨眼发射','闭左眼或右眼约0.3秒，再睁开。一次只发一针。']],keyboard:[['Enter 抬腕准备','进入手表麻醉枪瞄准状态。'],['鼠标移动准星','准星对准上半身，等锁定圆环完成。'],['单击 / 空格 发射','小五郎仍会移动，抓住发射窗口。']]},
    dora:{title:'竹蜻蜓飞行',kicker:'DORAEMON / SKY ADVENTURE',accent:'#368d9f',duration:45,mission:'沿着铜锣烧的方向飞',description:'飞过圆环，接住铜锣烧，绕开炸弹。在三次碰撞之前抵达终点。',note:'轻轻倾斜就够了。身体回正后会逐渐减速，先稳住，再选择路线。后半程物品下落会逐渐加快。',camera:[['用手摸头顶','手掌到达头顶附近，停留片刻。'],['身体左右倾斜','倾斜越多，横向飞行越快。'],['回正，稳住路线','穿环 +20，铜锣烧 +10，避开炸弹。']],keyboard:[['Enter 戴上竹蜻蜓','准备好后开始飞行。'],['A / D 或 ← / → 控制','按住向一侧飞，松开逐渐减速。'],['选择飞行路线','穿环 +20，铜锣烧 +10，避开炸弹。']]}
  };
  const LEVELS={
    naruto:[
      {title:'木叶训练',difficulty:'基础',duration:45,target:6,clones:[3,3,4,4,6,6],shuffleAfter:3,shuffleInterval:5,firstShuffle:4.5,moveRate:4,hitScore:100,missPenalty:3,mission:'找出露出破绽的分身',description:'45 秒内找出六个护额不同的分身。通过后可以挑战上忍试炼。'},
      {title:'上忍试炼',difficulty:'困难',duration:45,target:8,clones:[6,6,6,8,8,8,8,8],shuffleAfter:1,shuffleInterval:2.8,firstShuffle:2.8,moveRate:4.8,hitScore:140,missPenalty:4,mission:'追踪换位的异常分身',description:'6–8 个分身更快交换位置。45 秒内击破 8 个异常分身；误投扣除 4 秒。'}
    ],
    conan:[{title:'沉睡的小五郎',difficulty:'经典',duration:30}],
    dora:[
      {title:'晴空初航',difficulty:'基础',duration:45,ringTarget:0,mission:'沿着铜锣烧的方向飞',description:'穿过圆环、接住铜锣烧、避开炸弹。飞行 45 秒后可挑战风暴航线。'},
      {title:'风暴航线',difficulty:'困难',duration:45,ringTarget:8,mission:'收集 8 个圆环，穿越风暴航线',description:'圆环会横向摆动，炸弹按波次出现，后半程下落更快。集齐 8 个圆环，并在三次碰撞前飞到终点。'}
    ]
  };
  let game=null,scene=null,current=null,down=new Set();
  const art=()=>window.ComicArt;
  function text(c,s,x,y,size=18,color=INK,align='left',weight=500){if(window.ArcadeFX)return ArcadeFX.text(c,s,x,y,size,color,align,weight);c.fillStyle=color;c.font=`${weight} ${size}px "Microsoft YaHei",sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
  function roundRect(c,x,y,w,h,r=12,fill=PAPER,stroke=INK,line=2){if(window.ArcadeFX)return ArcadeFX.panel(c,x,y,w,h,r,fill,stroke,line);c.beginPath();c.roundRect(x,y,w,h,Math.min(Math.max(r,8),Math.max(0,w/2),Math.max(0,h/2)));if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}}
  function line(c,x,y,x2,y2,color=INK,width=2){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  function dots(c,color='#b8a88b',space=18){c.save();c.fillStyle=color;c.globalAlpha=.2;for(let x=0;x<W;x+=space)for(let y=0;y<H;y+=space){c.beginPath();c.arc(x,y,1.2,0,Math.PI*2);c.fill();}c.restore();}
  function burst(c,x,y,s,color){if(window.ArcadeFX)return ArcadeFX.burst(c,x,y,s,color);c.save();c.translate(x,y);c.beginPath();for(let i=0;i<20;i++){const r=i%2?s*.68:s,a=Math.PI*i/10;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=INK;c.lineWidth=2;c.stroke();c.restore();}
  class Session{
    constructor(id,mode,level=1){this.id=id;this.mode=mode;this.meta=META[id];this.level=Number.isInteger(Number(level))&&LEVELS[id][Number(level)-1]?Number(level):1;this.rules=LEVELS[id][this.level-1];this.state='ritual';this.elapsed=0;this.time=this.rules.duration;this.score=0;this.lives=3;this.combo=0;this.correct=0;this.round=0;this.paused=false;this.pauseReason='';this.aim={x:550,y:340};this.lock=null;this.lockTime=0;this.lockRatio=0;this.shotCooldown=0;this.lean=0;this.projectiles=[];this.effects=[];this.notice='';this.noticeT=0;this.eyesClosed=false;this.closedGrace=0;this.playerX=550;this.playerV=0;this.spawnIn=.9;this.objects=[];this.spawnCount=0;this.ringCount=0;this.lastRewardLane=2;this.invulnerable=0;this.killDelay=0;this.win=false;this.endDelay=0;this.visualTime=0;this.sleepTime=0;this.sleepOrigin=null;this.cameraReady=false;this.lastHud=-1;this.spawnRound();this.setRitualHint();}
    setHint(s){window.App?.hint(s);}
    setRitualHint(){if(this.mode==='camera')this.setHint('正在准备摄像头和动作识别…');else this.setHint(this.id==='naruto'?'按 Enter 完成胸前交叉，开始影分身训练。':this.id==='conan'?'按 Enter 单手抬腕，进入瞄准。':'按 Enter 戴上竹蜻蜓，准备起飞。');}
    start(){if(this.state!=='ritual')return;this.state='playing';this.shotCooldown=.2;this.setHint(this.id==='naruto'?'找出护额不同的分身。锁定后轻压手，或单击投掷。':this.id==='conan'?'对准小五郎上半身，等锁定圆环完成。':this.level===2?'第二关：集齐 8 个摆动圆环，并避开密集炸弹飞到终点。':'左右控制路线：穿圆环，收集铜锣烧，避开炸弹。');this.effect(550,280,LEVELS[this.id].length>1?'第 '+this.level+' 关开始！':'开始！','#edc452');window.App?.sound('start');window.App?.setPauseEnabled(true);}
    spawnRound(){
      this.round++;const counts=this.rules.clones||LEVELS.naruto[0].clones,n=counts[Math.min(this.round-1,counts.length-1)];
      const slots=n===3?[{x:250,y:375},{x:550,y:375},{x:850,y:375}]:n===4?[{x:265,y:260},{x:815,y:260},{x:265,y:480},{x:815,y:480}]:n===8?[260,480].flatMap(y=>[145,415,685,955].map(x=>({x,y}))):[260,480].flatMap(y=>[220,550,880].map(x=>({x,y})));
      const odd=Math.floor(Math.random()*n);this.nodes=slots.map((p,i)=>({id:i,x:p.x,y:p.y,tx:p.x,ty:p.y,odd:i===odd}));
      this.figureSize=n===3?245:n===4?200:n===8?160:185;this.shuffleIn=this.rules.firstShuffle||4.5;this.clearLock();
    }
    effect(x,y,label,color='#edc452'){this.effects.push({x,y,label,color,life:1.15,max:1.15});}
    flash(s,t=1.5){this.notice=s;this.noticeT=t;}
    pointer(x,y){if(this.mode==='keyboard'&&!this.paused){this.aim.x=clamp(x,0,W);this.aim.y=clamp(y,0,H);}}
    action(){if(this.paused||this.mode==='camera')return;if(this.state==='ritual'){this.start();return;}this.fire();}
    holdGesture(duration){if(this.lock===null||this.shotCooldown>0)return false;const k=this.id==='conan'?this.kogoro():null;this.gestureHold={target:this.lock,aim:{...this.aim},offset:k?{x:this.aim.x-k.x,y:this.aim.y-k.y}:null,remaining:duration};return true;}
    clearGesture(){this.gestureHold=null;}
    clearLock(){this.lock=null;this.lockTime=0;this.lockRatio=0;this.pending=null;this.clearGesture();}
    fire(){if(this.state!=='playing'||this.paused||this.shotCooldown>0||this.id==='dora'||(this.mode==='camera'&&this.inputAvailable===false))return;if(this.lock===null){this.flash('先停稳准星，等圆环完成',1);return;}if(this.id==='conan'&&this.gestureHold?.offset){const k=this.kogoro();this.aim={x:k.x+this.gestureHold.offset.x,y:k.y+this.gestureHold.offset.y};}this.clearGesture();if(this.id==='naruto'){
      const n=this.nodes.find(x=>x.id===this.lock);if(!n)return;this.shotCooldown=.7;this.projectiles.push({x:550,y:650,tx:n.x,ty:n.y-35,t:0,n:{...n}});this.lock=null;this.lockTime=0;window.App?.sound('throw');
    }else{
      this.lives--;this.shotCooldown=.95;const k=this.kogoro();const hit=this.inTarget(this.aim,k);this.projectiles.push({...conanWatchPoint(),tx:this.aim.x,ty:this.aim.y,t:0,needle:true});this.lock=null;this.lockTime=0;window.App?.sound('throw');if(hit){this.score=Math.round(200+this.time*10+this.lives*50);this.win=true;this.state='ending';this.sleepOrigin={...k};this.sleepTime=0;this.endDelay=KOGORO_SLEEP_DURATION;this.flash('麻醉针命中',.65);this.setHint('命中！小五郎膝盖一软，就近坐进沙发……');}else{this.effect(this.aim.x,this.aim.y,'落空','#e7a18b');this.flash('再等一个好时机');if(!this.lives){this.state='ending';this.endDelay=.8;}}
    }}
    kogoro(){return {x:825+Math.sin(this.elapsed*.95)*64,y:345};}
    inTarget(p,k){return Math.abs(p.x-k.x)<66&&Math.abs(p.y-(k.y-35))<85;}
    updateLock(dt){
      if(this.shotCooldown>0){this.clearLock();return;}
      if(this.mode==='camera'&&this.inputAvailable===false){this.clearLock();return;}
      if(this.gestureHold){
        this.gestureHold.remaining-=dt;
        if(this.gestureHold.remaining>0&&this.shotCooldown<=0){this.lock=this.gestureHold.target;const k=this.id==='conan'?this.kogoro():null;this.aim=k?{x:k.x+this.gestureHold.offset.x,y:k.y+this.gestureHold.offset.y}:{...this.gestureHold.aim};this.lockRatio=1;return;}
        this.clearGesture();
      }
      let candidate=null;
      if(this.id==='naruto'){const n=this.nodes.find(n=>Math.abs(this.aim.x-n.x)<this.figureSize*.33&&Math.abs(this.aim.y-(n.y-20))<this.figureSize*.46);if(n)candidate=n.id;}
      if(this.id==='conan'&&this.inTarget(this.aim,this.kogoro()))candidate=0;
      if(candidate===null){this.clearLock();return;}
      if(this.pending!==candidate){this.pending=candidate;this.lockTime=0;this.lock=null;}
      this.lockTime+=dt;this.lockRatio=clamp(this.lockTime/.36,0,1);if(this.lockRatio>=1)this.lock=candidate;
    }
    damage(){if(this.invulnerable>0)return;this.lives--;this.combo=0;this.invulnerable=1.3;this.effect(550,470,'哎呀！','#eda089');window.App?.sound('wrong');if(this.lives<=0)this.finish(false);}
    finish(win){if(this.state==='result')return;this.state='result';this.win=win;this.paused=false;window.App?.finish(this,win);}
    update(dt){this.visualTime+=dt;if(this.paused||this.state==='result'){this.hud();return;}for(const e of this.effects)e.life-=dt;this.effects=this.effects.filter(e=>e.life>0);this.noticeT-=dt;this.shotCooldown=Math.max(0,this.shotCooldown-dt);this.invulnerable=Math.max(0,this.invulnerable-dt);if(this.id==='conan'){for(const p of this.projectiles)p.t+=dt;this.projectiles=this.projectiles.filter(p=>p.t<.65);}if(this.state==='ending'){if(this.id==='conan'&&this.win)this.sleepTime=Math.min(KOGORO_SLEEP_DURATION,this.sleepTime+dt);this.endDelay-=dt;if(this.endDelay<=0)this.finish(this.win);this.hud();return;}if(this.state==='ritual'){this.hud();return;}const step=Math.min(dt,this.time);this.elapsed+=step;this.time=Math.max(0,this.time-step);if(this.time<=0&&this.id==='conan'){this.finish(false);return;}if(this.mode==='keyboard'&&this.id==='dora'){this.lean=down.has('ArrowLeft')||down.has('a')||down.has('A')?-1:down.has('ArrowRight')||down.has('d')||down.has('D')?1:0;}
      if(this.id==='naruto'){this.updateNaruto(step);if(this.state!=='result'&&this.time<=0)this.finish(this.correct>=this.rules.target);}else if(this.id==='dora'){this.updateDora(step);if(this.state==='playing'&&this.time<=0)this.finish(this.ringCount>=this.rules.ringTarget);}if(this.state==='playing'&&this.id!=='dora')this.updateLock(step);this.hud();}
    updateNaruto(dt){for(const n of this.nodes){n.x+=(n.tx-n.x)*(1-Math.exp(-dt*this.rules.moveRate));n.y+=(n.ty-n.y)*(1-Math.exp(-dt*this.rules.moveRate));}if(this.round>=this.rules.shuffleAfter&&this.state==='playing'){this.shuffleIn-=dt;if(this.shuffleIn<=0){const positions=this.nodes.map(n=>({x:n.tx,y:n.ty}));const shift=this.level===2?1+Math.floor(Math.random()*(positions.length-1)):1;positions.push(...positions.splice(0,shift));this.nodes.forEach((n,i)=>{n.tx=positions[i].x;n.ty=positions[i].y;});this.shuffleIn=this.rules.shuffleInterval;}}this.killDelay-=dt;if(this.killDelay<=0&&this.state==='transition'){if(this.correct>=this.rules.target){this.finish(true);return;}this.spawnRound();this.state='playing';}
      for(const p of this.projectiles){p.t+=dt;if(!p.done&&p.t>=.3){p.done=true;if(p.n.odd){this.correct++;this.combo++;this.score+=this.rules.hitScore+Math.min(5,this.combo-1)*20;this.effect(p.tx,p.ty,'砰！','#f2d48b');this.state='transition';this.killDelay=.65;window.App?.sound('good');}else{this.combo=0;this.time=Math.max(0,this.time-this.rules.missPenalty);this.effect(p.tx,p.ty,'看走眼啦','#e9a78b');window.App?.sound('wrong');}}}this.projectiles=this.projectiles.filter(p=>p.t<.65);
    }
    spawnDoraWave(){
      const lanes=[170,360,550,740,930];
      if(this.level===1){
        const slot=Math.floor(Math.random()*5),kind=this.spawnCount%5===4?'bomb':this.spawnCount%3===0?'ring':'cake';
        this.objects.push({x:lanes[slot],y:40,kind,done:false});this.spawnCount++;this.spawnIn=Math.max(.72,1.25-this.elapsed*.007);
        if(this.spawnCount%4===0)this.objects.push({x:lanes[(slot+2)%5],y:10,kind:'cake',done:false});return;
      }
      // Adjacent reward lanes stay reachable; at most two bombs leave three lanes open.
      const choices=[this.lastRewardLane-1,this.lastRewardLane,this.lastRewardLane+1].filter(i=>i>=0&&i<5);
      const lane=choices[Math.floor(Math.random()*choices.length)],kind=this.spawnCount%3===2?'cake':'ring',phase=Math.random()*Math.PI*2,drift=kind==='ring'?32:0;
      this.objects.push({x:lanes[lane]+Math.sin(phase)*drift,baseX:lanes[lane],y:40,kind,done:false,age:0,phase,drift});this.lastRewardLane=lane;
      const candidates=[0,1,2,3,4].filter(i=>i!==lane),bombs=this.spawnCount%3===1?2:1;
      for(let i=0;i<bombs;i++){const index=Math.floor(Math.random()*candidates.length),bombLane=candidates.splice(index,1)[0];this.objects.push({x:lanes[bombLane],y:40,kind:'bomb',done:false});}
      this.spawnCount++;this.spawnIn=Math.max(.88,1.14-this.elapsed*.006);
    }
    updateDora(dt){
      const next=advanceFlight(this.playerX,this.playerV,this.lean,dt);this.playerX=next.x;this.playerV=next.v;this.spawnIn-=dt;if(this.spawnIn<=0)this.spawnDoraWave();
      for(const o of this.objects){
        o.age=(o.age||0)+dt;if(o.drift)o.x=o.baseX+Math.sin(o.age*2.2+o.phase)*o.drift;
        o.y+=dt*doraFallSpeed(this.elapsed,this.level);
        if(!o.done&&o.y>=495){
          o.done=true;const dist=Math.abs(o.x-this.playerX);
          if(o.kind==='bomb'){if(dist<62&&this.invulnerable<=0){this.effect(o.x,495,'砰！','#ffbf78');this.damage();if(this.state==='result')break;}}
          else if(dist<(o.kind==='ring'?68:65)){this.score+=o.kind==='ring'?20:10;this.combo++;if(o.kind==='ring'){this.ringCount++;if(this.rules.ringTarget&&this.ringCount===this.rules.ringTarget)this.setHint('圆环已集齐！继续避开炸弹，飞到终点。');}this.effect(o.x,470,o.kind==='ring'?'+20':'+10',o.kind==='ring'?'#f1d472':'#d7ab71');window.App?.sound('pick');}
          else if(o.kind==='ring')this.combo=0;
        }
      }
      this.objects=this.objects.filter(o=>o.y<770);
    }
    hud(){const phase=Math.floor(this.visualTime*10);if(phase===this.lastHud)return;this.lastHud=phase;window.App?.hud(this);}
    draw(c){c.clearRect(0,0,W,H);if(this.id==='naruto')this.drawNaruto(c);else if(this.id==='conan')this.drawConan(c);else this.drawDora(c);if(this.state==='ritual')this.drawRitual(c);for(const e of this.effects){const t=1-e.life/e.max;c.save();c.globalAlpha=Math.min(1,e.life*2);burst(c,e.x,e.y-t*60,75+Math.sin(t*5)*10,e.color);text(c,e.label,e.x,e.y-t*60,27,INK,'center',900);c.restore();}if(this.noticeT>0){roundRect(c,330,100,440,48,2,INK,null);text(c,this.notice,550,125,19,'#ffffff','center',700);}if(this.paused&&this.state!=='result'){c.fillStyle='#0c1729e8';c.fillRect(0,0,W,H);text(c,this.pauseReason==='tracking'?'请回到画面中':'稍作休息',550,300,42,INK,'center',900);text(c,this.pauseReason==='tracking'?'保持需要的身体部位入镜，识别稳定后继续':'点击下方继续，或按 P',550,360,19,'#77736b','center');} }
    drawNaruto(c){art().background(c,'naruto',W,H,this.visualTime);roundRect(c,30,24,445,72,10,'#fffffff0',INK,1);text(c,'找出护额图案不同的分身',49,49,18,INK,'left',700);text(c,'第 '+this.level+' 关 · '+this.rules.title+' / 叶形正常，× 为异常',49,77,13,'#60728b');text(c,`第 ${this.round} / ${this.rules.target} 轮`,W-40,45,17,'#fff','right',700);if(this.combo>1)text(c,`${this.combo} 连击`,W-40,77,18,'#ffd778','right',900);
      const sorted=[...this.nodes].sort((a,b)=>a.y-b.y);for(const n of sorted){if(this.state==='transition'&&n.odd)continue;art().naruto(c,n.x,n.y,this.figureSize,{odd:n.odd,headband:true,pose:'idle',t:this.visualTime});text(c,String(n.id+1).padStart(2,'0'),n.x,n.y+this.figureSize*.57,12,'#ffffff','center');}
      for(const p of this.projectiles){const t=clamp(p.t/.3,0,1);if(t<1){const x=p.x+(p.tx-p.x)*t,y=p.y+(p.ty-p.y)*t;line(c,x,y,x-40*(p.tx-p.x)/700,y+38,'#faf5df',9);art().shuriken(c,x,y,22,p.t*25);}else if(p.n.odd){for(let j=0;j<7;j++){c.fillStyle='#fffdf5c7';c.beginPath();c.arc(p.tx+Math.cos(j)*p.t*85,p.ty+Math.sin(j)*p.t*65,28,0,Math.PI*2);c.fill();}}}
      if(this.state==='playing')this.reticle(c);text(c,'观察 · 瞄准 · 投掷',550,635,15,'#ffffff','center');}
    drawConan(c){
      const sleeping=(this.state==='ending'||this.state==='result')&&this.win;
      const pose=sleeping?kogoroSleepPose(this.sleepTime,this.sleepOrigin):null;
      c.save();
      art().background(c,'conan',W,H,this.visualTime);art().sofa(c,825,291,380,{sink:pose?.sink||0});
      const k=this.kogoro();
      if(pose){
        art().kogoroRig(c,pose.x,pose.y,365,pose);art().sofa(c,825,291,380,{front:true});
        if(pose.zz>0){c.save();c.globalAlpha=pose.zz;const drift=Math.sin(this.sleepTime*1.8)*4;text(c,'Z',pose.face.x+67,pose.face.y-39+drift,29,'#396e92','center',700);text(c,'z',pose.face.x+98,pose.face.y-59+drift,23,'#396e92','center',700);text(c,'z',pose.face.x+122,pose.face.y-76+drift,17,'#396e92','center',700);c.restore();}
      }else{
        art().sofa(c,825,291,380,{front:true});art().kogoroRig(c,k.x,k.y,365,{});
        if(this.state==='playing'){roundRect(c,k.x-90,k.y-255,180,47,16,'#ffffff',INK,2);text(c,['这件案子嘛…','听我的准没错！','我已经明白了！'][Math.floor(this.elapsed/5)%3],k.x,k.y-231,15,INK,'center',700);}
      }
      art().conan(c,CONAN_PLAYER.x,CONAN_PLAYER.y,CONAN_PLAYER.size,{pose:'aim',t:this.visualTime,ready:this.lock!==null&&this.state==='playing',shot:this.projectiles.some(p=>p.needle&&p.t<.2)});
      for(const p of this.projectiles){const t=clamp(p.t/.35,0,1);if(t<1)line(c,p.x+(p.tx-p.x)*t,p.y+(p.ty-p.y)*t,p.x+(p.tx-p.x)*Math.max(0,t-.15),p.y+(p.ty-p.y)*Math.max(0,t-.15),'#fffcdd',5);}
      c.restore();
      roundRect(c,802,26,265,45,10,'#17375ee8',null);text(c,'毛利侦探事务所',934,49,18,'#fff','center',700);
      roundRect(c,30,24,480,65,2,'#fffffff2',INK,1.5);text(c,sleeping?'小五郎困了，慢慢靠进沙发':'小幅移动准星，瞄准小五郎上半身',48,48,18,INK,'left',700);text(c,sleeping?'肩背放松靠住沙发，安静地睡着了。':this.mode==='camera'?'锁定后闭左眼或右眼约0.3秒，再睁开发射':'锁定后单击，或按空格发射',48,73,13,'#6d7b72');
      if(this.state==='playing')this.reticle(c);
      if(pose){const captions={impact:'麻醉针命中……',drowsy:'咦……突然有点困……',sit:'慢慢坐下，肩背靠进沙发……',settle:'靠住沙发，慢慢放松下来……',nod:'头轻轻偏垂，安静地睡着了。',sleep:'沉睡的小五郎 · 推理时间开始'};roundRect(c,315,635,645,34,10,'#17375ee8',null);text(c,captions[pose.phase],637,653,17,'#fff','center',700);}
      if(this.lock!==null&&this.state==='playing'){roundRect(c,380,572,340,53,2,'#2d6265',null);text(c,this.mode==='camera'?'已锁定 · 单眼眨眼发射':'已锁定 · 单击 / 空格发射',550,599,19,'#fff8e5','center',700);}
    }
    drawDora(c){art().background(c,'dora',W,H,this.visualTime);roundRect(c,30,25,460,67,2,'#fffffff2',INK,1.5);text(c,'第 '+this.level+' 关 · '+this.rules.title,48,49,17,INK,'left',700);text(c,this.rules.ringTarget?'集齐 '+this.rules.ringTarget+' 个摆动圆环，并飞到终点':'圆环 +20  /  铜锣烧 +10  /  绕开炸弹',48,76,13,'#617f7e');roundRect(c,840,35,225,32,16,'#ffffff8c',null);roundRect(c,844,39,Math.max(0,217*this.elapsed/this.rules.duration),24,12,'#4b9f9b',null);text(c,this.rules.ringTarget?this.ringCount>=this.rules.ringTarget?'圆环已集齐，继续飞行':'圆环 '+this.ringCount+' / '+this.rules.ringTarget:'目的地',1055,84,14,'#ffffff','right');for(const o of this.objects){
        if(o.kind==='ring'){c.save();c.strokeStyle=o.done?'#f6edc2':'#d2a140';c.lineWidth=11;c.beginPath();c.ellipse(o.x,o.y,52,32.24,0,0,Math.PI*2);c.stroke();c.strokeStyle='#fff1a8';c.lineWidth=3;c.stroke();c.restore();}
        else if(o.kind==='cake')art().dorayaki(c,o.x,o.y,28);
        else if(o.kind==='bomb')art().bomb(c,o.x,o.y,28,this.visualTime);
      }
      if(this.invulnerable<=0||Math.floor(this.visualTime*10)%2){art().dora(c,this.playerX,510,155,{copter:true,t:this.visualTime,tilt:this.playerV/2000});}text(c,this.mode==='camera'?'身体回正，飞行会逐渐减速':'按住 A / D 或 ← / →，松开逐渐减速',550,636,16,'#ffffff','center');if(this.combo>2)text(c,`${this.combo} 连续收集`,1040,124,18,'#3e8580','right',700);}
    reticle(c){if(window.ArcadeFX)return ArcadeFX.reticle(c,this);const {x,y}=this.aim,color=this.lock!==null?'#2d8980':'#c25b42';c.save();c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(x,y,31,0,Math.PI*2);c.stroke();for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){line(c,x+Math.cos(a)*23,y+Math.sin(a)*23,x+Math.cos(a)*42,y+Math.sin(a)*42,color,2);}c.fillStyle=color;c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();c.strokeStyle=color;c.lineWidth=5;c.beginPath();c.arc(x,y,37,-Math.PI/2,-Math.PI/2+Math.PI*2*this.lockRatio);c.stroke();if(this.lock!==null)text(c,this.id==='naruto'?(this.mode==='camera'?'轻压手 · 投掷':'单击 · 投掷'):'已锁定',x,y+61,13,color,'center',700);c.restore();}
    drawRitual(c){c.fillStyle='#091326ec';c.fillRect(0,0,W,H);if(this.id==='naruto'){art().naruto(c,550,290,305,{pose:'cross'});}else if(this.id==='conan'){art().conan(c,550,290,305,{pose:'ready'});}else art().dora(c,550,290,305,{copter:true,t:this.visualTime});const title=this.id==='naruto'?'双手胸前交叉，召唤分身':this.id==='conan'?'单手抬腕，准备好了吗？':'手摸头顶，准备起飞';text(c,title,550,490,34,INK,'center',900);text(c,this.mode==='keyboard'?'按 Enter 或点下方「开始」，进入故事':this.cameraReady?'跟随右侧提示完成动作':'请稍候，正在准备动作识别…',550,548,19,'#526983','center');roundRect(c,420,585,260,47,2,this.meta.accent,null);text(c,this.mode==='keyboard'?'ENTER  /  开始':'摄像头体感 · 动作启动',550,609,16,'#fffdf2','center',700);}
  }
  class ComicScene extends Phaser.Scene{constructor(){super('ComicScene');}create(){scene=this;this.texture=this.textures.createCanvas('comic-stage',W,H);this.add.image(0,0,'comic-stage').setOrigin(0);document.getElementById('stageLoading').hidden=true;}update(_,delta){if(!current||!this.texture)return;current.update(Math.min(delta/1000,.05));current.draw(this.texture.context);this.texture.refresh();}}
  function init(){if(game)return;game=new Phaser.Game({type:Phaser.CANVAS,width:W,height:H,parent:'gameMount',backgroundColor:'#f5f1e8',banner:false,audio:{noAudio:true},disableVisibilityChange:true,autoFocus:false,fps:{target:60,forceSetTimeOut:true},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[ComicScene]});const mount=document.getElementById('gameMount');mount.addEventListener('pointermove',e=>{const r=mount.getBoundingClientRect();current?.pointer((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H);});mount.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=mount.getBoundingClientRect();current?.pointer((e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H);current?.action();});document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||!current||document.getElementById('gameView').hidden)return;if(['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))e.preventDefault();down.add(e.key);if(e.repeat)return;if(e.key==='Enter'&&current.state==='ritual')current.action();else if(e.key===' ')current.action();else if(e.key.toLowerCase()==='p')window.App?.pause();else if(e.key==='Escape')window.App?.pause();});document.addEventListener('keyup',e=>down.delete(e.key));window.addEventListener('blur',()=>down.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden){down.clear();if(current?.state==='playing')window.App?.pause(true);}});}
  window.Arcade={meta:META,levels:LEVELS,init,enter(id,mode,level=1){init();down.clear();current=new Session(id,mode,level);return current;},get session(){return current;},leave(){current=null;down.clear();},key(k,v){v?down.add(k):down.delete(k);},action(){current?.action();},resize(){game?.scale.refresh();}};
})();
