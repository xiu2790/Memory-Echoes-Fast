(function(){
  'use strict';
  const $=id=>document.getElementById(id);let selected=null,selectedLevel=1,mode=null,soundOn=true,audio=null,toastTimer=0,dialogPaused=false,choosing=false;let best={};try{best=JSON.parse(localStorage.getItem('comic-motion-best')||'{}');soundOn=localStorage.getItem('comic-motion-sound')!=='off';}catch{}
  const App={
    hint(s){$('liveHint').textContent=s;},
    toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5000);},
    sound(kind){if(!soundOn)return;try{if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const tunes={start:[440,660,880],good:[600,800,1000],wrong:[240,150],pick:[650,920],throw:[850,320],warning:[390,390]};(tunes[kind]||[600]).forEach((f,i)=>{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.075;o.type=kind==='wrong'?'triangle':'square';o.frequency.setValueAtTime(f,t);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.032,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.14);});}catch{}},
    hud(g){
      $('timeStat').innerHTML=Math.ceil(g.time)+'<small>s</small>';$('scoreStat').textContent=String(g.score).padStart(3,'0');
      $('progressLabel').textContent=g.id==='naruto'?'第 '+g.level+' 关 · 识破':g.id==='conan'?'案件状态':g.rules.ringTarget?(g.ringCount>=g.rules.ringTarget?'圆环已齐 · 继续飞行':'第 2 关 · 圆环目标'):'第 1 关 · 飞行进度';
      $('progressStat').textContent=g.id==='naruto'?g.correct+' / '+g.rules.target:g.id==='conan'?(g.win?'已命中':'待命中'):g.rules.ringTarget?Math.min(g.ringCount,g.rules.ringTarget)+' / '+g.rules.ringTarget+' 环':Math.min(100,Math.floor(g.elapsed/g.rules.duration*100))+'%';
      $('livesLabel').textContent=g.id==='conan'?'剩余麻醉针':'剩余机会';$('livesStat').textContent=Array.from({length:3},(_,i)=>i<g.lives?'●':'○').join(' ');
    },
    setPauseEnabled(v){$('pauseButton').disabled=!v;},
    setPausedUI(v){$('pauseButton').textContent=v?'继续 ▷':'暂停 Ⅱ';},
    pause(force=false){const g=Arcade.session;if(!g||g.state==='ritual'||g.state==='result')return;if(g.pauseReason==='tracking'){this.toast('正在等待动作识别恢复，请保持身体入镜。');return;}g.paused=force||!g.paused;g.pauseReason=g.paused?'manual':'';this.setPausedUI(g.paused);},
    finish(g,win){
      this.setPauseEnabled(false);$('resultOverlay').hidden=false;$('resultOverlay').classList.toggle('is-win',win);
      const hasNext=win&&g.level<Arcade.levels[g.id].length,allClear=win&&g.level===2;
      $('nextLevelButton').hidden=!hasNext;$('replayButton').textContent=Arcade.levels[g.id].length>1?'重玩本关':'再来一局';
      $('resultTitle').textContent=win?(g.id==='naruto'?(g.level===2?'上忍试炼，完成！':'影分身，识破！'):g.id==='dora'?(g.level===2?'风暴航线，穿越！':'晴空初航，完成！'):'名侦探，登场。'):{naruto:'再练一招？',conan:'再等一个好时机。',dora:'下一次，飞得更远。'}[g.id];
      $('resultKicker').textContent=hasNext?'第一关过关 · 第二关等你挑战':allClear?'两关全通 · CHALLENGE CLEAR':win?'恭喜过关 · CHALLENGE CLEAR':'挑战结束 · TRY AGAIN';
      $('resultText').textContent=g.id==='naruto'?(win?'你识破了 '+g.correct+' 个异常分身。'+(hasNext?'准备好挑战更快换位的上忍试炼了吗？':'两个关卡全部完成！'):'本关识破 '+g.correct+' / '+g.rules.target+' 个异常分身。看准护额，再出手。'):g.id==='conan'?(win?'小五郎已经睡着，接下来就是推理时间。':'目标还在走动。锁定以后，抓住那个短暂的窗口。'):win?(hasNext?'初航完成！下一关有摆动圆环和更密集的炸弹。':'收集 '+g.ringCount+' 个圆环，成功穿越风暴航线！'):g.rules.ringTarget?(g.time<=0?'已抵达终点，但只收集了 '+g.ringCount+' / '+g.rules.ringTarget+' 个圆环。':'本关收集 '+g.ringCount+' / '+g.rules.ringTarget+' 个圆环。留意炸弹之间的路线。'):'先稳住方向，再去接铜锣烧。慢慢来，天空一直都在。';
      $('resultScore').innerHTML=g.score+'<small>本关得分</small>';this.sound(win?'good':'wrong');
      if(g.score>(best[g.id]||0)){best[g.id]=g.score;try{localStorage.setItem('comic-motion-best',JSON.stringify(best));}catch{}updateBest();}
      if(mode==='camera'){CameraController.stop();$('cameraState').textContent='本关结束';$('cameraMessage').textContent='摄像头已关闭。进入下一关或重玩时会重新启动。';}
    },
    async choose(next){if(choosing)return;choosing=true;mode=next;$('modeDialog').close();$('dialogError').textContent='';CameraController.stop();const g=Arcade.enter(selected,mode,selectedLevel);$('resultOverlay').hidden=true;$('cameraPanel').hidden=mode!=='camera';$('modeCaption').textContent=mode==='camera'?'◎ 摄像头体感模式 · 画面只在本机处理':'⌨ 键鼠试玩模式 · 可随时切换摄像头体感';renderLevelInfo();renderSteps();this.setPausedUI(false);this.setPauseEnabled(false);requestAnimationFrame(()=>Arcade.resize());this.sound('start');if(mode==='camera'){try{await CameraController.start(g);}catch(e){CameraController.stop();this.hint('摄像头尚未启动，可重试或选择键鼠试玩。');$('dialogError').textContent=cameraError(e);$('modeDialog').showModal();}}choosing=false;},
    openMode(){if(!selected)return;const g=Arcade.session;dialogPaused=!!g&&!g.paused&&g.state==='playing';if(dialogPaused){g.paused=true;g.pauseReason='manual';this.setPausedUI(true);}renderLevelPicker();$('modeDescription').textContent='选择摄像头体感，或用键鼠立即开玩。切换方式将重新开始本局。';$('dialogError').textContent='';$('modeDialog').showModal();},
    home(){document.body.classList.remove('in-game');CameraController.stop();Arcade.leave();selected=null;selectedLevel=1;mode=null;choosing=false;if($('modeDialog').open)$('modeDialog').close();$('gameView').hidden=true;$('shelfView').hidden=false;$('resultOverlay').hidden=true;document.title='漫画游乐场 · COMIC MOTION';window.scrollTo({top:0,behavior:'instant'});},
    nextLevel(){const g=Arcade.session;if(!g||g.state!=='result'||!g.win||g.level>=Arcade.levels[g.id].length)return;selectedLevel=g.level+1;renderLevelInfo();this.choose(mode||'keyboard');},
    select(id){
      document.body.classList.add('in-game');CameraController.stop();selected=id;selectedLevel=1;mode=null;renderLevelInfo();
      $('shelfView').hidden=true;$('gameView').hidden=false;$('resultOverlay').hidden=true;$('cameraPanel').hidden=true;$('modeCaption').textContent='选择关卡与操作方式，准备开局！';
      Arcade.enter(id,'keyboard',selectedLevel);renderSteps();window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>Arcade.resize());App.openMode();
    }
  };
  function cameraError(e){if(e.name==='NotAllowedError'||e.name==='SecurityError')return '未获得摄像头权限。请在浏览器地址栏允许摄像头，或选择键鼠试玩。';if(e.name==='NotFoundError')return '没有找到摄像头。连接设备后重试，或选择键鼠试玩。';if(e.name==='NotReadableError')return '摄像头可能正在被其他应用使用。请关闭占用后重试。';return e.message||'摄像头启动失败，可以选择键鼠试玩。';}
  function renderLevelInfo(){
    if(!selected)return;const m=Arcade.meta[selected],r=Arcade.levels[selected][selectedLevel-1],multi=Arcade.levels[selected].length>1;
    $('gameTitle').textContent=m.title+(multi?' · 第 '+selectedLevel+' 关':'');$('gameKicker').textContent=m.kicker+(multi?' / '+r.title:'');
    $('missionTitle').textContent=r.mission||m.mission;$('missionText').textContent=r.description||m.description;$('gameNote').textContent=m.note;$('gameView').style.setProperty('--accent',m.accent);document.title=$('gameTitle').textContent+' · 漫画游乐场';
  }
  function renderLevelPicker(){
    if(!selected)return;const levels=Arcade.levels[selected];$('levelPicker').hidden=levels.length<2;
    $('levelChoices').innerHTML=levels.map((r,i)=>'<button type="button" class="level-choice" data-level="'+(i+1)+'" aria-pressed="'+(selectedLevel===i+1)+'"><b>第 '+(i+1)+' 关 · '+r.title+'</b><small>'+r.difficulty+' / '+r.duration+' 秒'+(r.target?' / 识破 '+r.target+' 个':r.ringTarget?' / 收集 '+r.ringTarget+' 环':' / 飞到终点')+'</small></button>').join('');
  }
  function renderSteps(){
    if(!selected)return;const r=Arcade.levels[selected][selectedLevel-1],steps=Arcade.meta[selected][mode==='camera'?'camera':'keyboard'].map(pair=>[...pair]);
    if(selected==='naruto')steps[2]=['连续击破 '+r.target+' 个',selectedLevel===2?'6–8 个分身更快换位，误投扣 4 秒。':'分身会增加并交换位置，找出六个异常分身。'];
    if(selected==='dora'&&selectedLevel===2)steps[2]=['收集 8 个圆环','圆环会横向摆动，集齐后仍需避开炸弹飞到终点。'];
    $('controlSteps').innerHTML=steps.map(([title,description],i)=>'<div class="control-step"><b>0'+(i+1)+'</b><div><strong>'+title+'</strong><small>'+description+'</small></div></div>').join('');
    $('touchControls').hidden=mode==='camera';$('touchAction').textContent=selected==='dora'?'开始飞行':'开始 / 发射';document.querySelectorAll('#touchControls [data-key]').forEach(b=>b.hidden=selected!=='dora');
  }
  function updateBest(){
    document.querySelectorAll('[data-best]').forEach(e=>{const v=Number(best[e.dataset.best]);if(v>0)e.textContent='最高纪录 '+v+' 分';});
    document.querySelectorAll('[data-score]').forEach(e=>{const v=Number(best[e.dataset.score]);e.textContent=v>0?String(v):'未挑战';e.classList.toggle('is-empty',!(v>0));});
  }
  function drawHome(){
    document.querySelectorAll('[data-cover]').forEach(c=>ComicArt.cover(c.getContext('2d'),c.dataset.cover,c.width,c.height));
    const canvas=$('heroArt'),c=canvas.getContext('2d');c.clearRect(0,0,1000,500);
    const bg=c.createRadialGradient(540,260,20,540,260,600);bg.addColorStop(0,'#7bb1cb');bg.addColorStop(.6,'#426c8d');bg.addColorStop(1,'#253d5a');c.fillStyle=bg;c.fillRect(0,0,1000,500);
    c.save();c.translate(530,270);for(let i=0;i<18;i++){c.rotate(Math.PI/9);c.fillStyle=i%2?'#fff1ba16':'#9de6ff0c';c.beginPath();c.moveTo(0,0);c.lineTo(-65,-650);c.lineTo(65,-650);c.closePath();c.fill();}c.restore();
    c.save();c.shadowColor='#071225';c.shadowBlur=18;c.shadowOffsetY=8;
    ComicArt.conan(c,255,307,320,{shadow:false,pose:'aim'});ComicArt.dora(c,715,315,265,{shadow:false,copter:true,t:0});ComicArt.naruto(c,500,263,435,{shadow:false,pose:'cross'});c.restore();
    const shade=c.createLinearGradient(0,390,0,500);shade.addColorStop(0,'#14233a00');shade.addColorStop(1,'#14233a');c.fillStyle=shade;c.fillRect(0,390,1000,110);
  }
  window.App=App;
  document.querySelectorAll('[data-game]').forEach(b=>b.addEventListener('click',()=>App.select(b.dataset.game)));
  $('levelChoices').addEventListener('click',e=>{const b=e.target.closest('[data-level]');if(!b||!selected)return;selectedLevel=Number(b.dataset.level);renderLevelPicker();renderLevelInfo();renderSteps();});$('keyboardChoice').addEventListener('click',()=>App.choose('keyboard'));$('cameraChoice').addEventListener('click',()=>App.choose('camera'));
  $('backButton').addEventListener('click',()=>App.home());$('resultBack').addEventListener('click',()=>App.home());$('brand').addEventListener('click',e=>{e.preventDefault();App.home();});$('navShelf').addEventListener('click',()=>{App.home();$('books').scrollIntoView({behavior:'smooth'});});$('howButton').addEventListener('click',()=>{App.home();$('how').scrollIntoView({behavior:'smooth'});});$('changeMode').addEventListener('click',()=>App.openMode());$('pauseButton').addEventListener('click',()=>App.pause());$('replayButton').addEventListener('click',()=>App.choose(mode||'keyboard'));$('nextLevelButton').addEventListener('click',()=>App.nextLevel());$('recalibrateButton').addEventListener('click',()=>CameraController.recalibrate());$('touchAction').addEventListener('click',()=>Arcade.action());
  document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;for(const e of ['pointerdown'])b.addEventListener(e,ev=>{ev.preventDefault();b.setPointerCapture(ev.pointerId);Arcade.key(k,true);});for(const e of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(e,()=>Arcade.key(k,false));});
  $('closeMode').addEventListener('click',()=>{if(!mode){App.home();return;}$('modeDialog').close();const g=Arcade.session;selectedLevel=g?.level||1;renderLevelInfo();renderSteps();if(dialogPaused&&g){g.paused=false;g.pauseReason='';App.setPausedUI(false);}});$('modeDialog').addEventListener('cancel',e=>{e.preventDefault();$('closeMode').click();});
  $('soundButton').addEventListener('click',()=>{soundOn=!soundOn;$('soundButton').setAttribute('aria-pressed',String(soundOn));$('soundLabel').textContent='声音 '+(soundOn?'开':'关');try{localStorage.setItem('comic-motion-sound',soundOn?'on':'off');}catch{}if(soundOn)App.sound('pick');});$('soundButton').setAttribute('aria-pressed',String(soundOn));$('soundLabel').textContent='声音 '+(soundOn?'开':'关');
  if(window.location.protocol==='file:'){$('fileNotice').hidden=false;$('cameraChoice').disabled=true;$('cameraChoice').querySelector('small').textContent='请先双击项目目录中的“启动小游戏.cmd”';}
  window.addEventListener('resize',()=>Arcade.resize());updateBest();ComicArt.ready.then(drawHome).catch(error=>App.toast(error.message));
})();
