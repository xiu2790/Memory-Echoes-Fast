(function(){
  'use strict';
  const {clamp,HoldGate,StableCalibration,poseMetrics,handPoint,ritualPose,ThrowGesture,BlinkGesture,faceMetrics,eyeClosure,flightInput}=MotionLogic;
  class CameraInput{
    constructor(){
      this.token=0;this.requestId=0;this.worker=null;this.stream=null;this.frameId=0;
      this.ready=false;this.busy=false;this.kind='pose';this.g=null;
      this.calibration=new StableCalibration(700);
      this.ritual=new HoldGate(550,160);
      this.blink=new BlinkGesture();this.throwGesture=new ThrowGesture();
      this.resetMeasurements();
    }
    resetMeasurements(){
      this.base=null;this.faceBase=null;this.hand=null;this.handCandidate=null;
      this.faceStarting=false;this.lost=false;this.validSince=null;
      this.lastSeen=0;this.lastDispatch=0;this.lastInputTime=null;
      this.calibration.reset();this.ritual.reset();this.blink.reset();this.throwGesture.reset();
    }
    status(state,message){
      document.getElementById('cameraState').textContent=state;
      if(message)document.getElementById('cameraMessage').textContent=message;
    }
    async start(g){
      this.stop();
      if(window.location.protocol==='file:')throw new Error('体感模式需要通过本机网址打开。请双击项目目录中的“启动小游戏.cmd”，再从自动打开的网页进入游戏。');
      const token=this.token;this.g=g;g.inputAvailable=false;
      this.video=document.getElementById('cameraVideo');this.overlay=document.getElementById('cameraOverlay');
      this.status('准备中','请允许摄像头访问，让头部、双肩和抬起的手进入画面。');
      if(document.permissionsPolicy?.allowsFeature('camera')===false||document.featurePolicy?.allowsFeature('camera')===false)throw new Error('此窗口不允许使用摄像头，请用「独立打开」进入游戏，或选择键鼠试玩。');
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('当前环境无法访问摄像头。请通过 HTTPS 或本机 localhost 打开，也可选择键鼠试玩。');
      const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user',frameRate:{ideal:30,max:30}},audio:false});
      if(token!==this.token){stream.getTracks().forEach(t=>t.stop());return;}
      this.stream=stream;this.video.srcObject=stream;await this.video.play();
      if(token!==this.token)return;
      this.overlay.width=this.video.videoWidth||640;this.overlay.height=this.video.videoHeight||480;
      this.video.parentElement.style.aspectRatio=this.overlay.width+'/'+this.overlay.height;
      const worker=this.worker=new Worker(new URL('vision-worker-v7.js',document.baseURI));
      worker.onmessage=e=>{if(worker===this.worker)this.receive(e.data);};
      worker.onerror=e=>{if(worker===this.worker)this.fail('动作识别启动失败，请点击重新校准重试。'+(e.message||''));};
      this.lastSeen=performance.now();this.status('加载模型','正在加载本地身体识别模型，请稍候…');
      this.load('pose');this.loop();
    }
    load(kind){
      this.kind=kind;this.ready=false;this.busy=false;this.base=null;this.faceBase=null;
      this.calibration.reset();this.resetGestures();this.requestId++;
      clearTimeout(this.modelTimer);
      const requestId=this.requestId;
      this.modelTimer=setTimeout(()=>{
        if(requestId===this.requestId&&!this.ready)this.fail('动作模型加载超时。可以点击重新校准重试，或切换键鼠试玩。');
      },35000);
      this.worker?.postMessage({type:'load',kind,requestId:this.requestId});
    }
    resetGestures(){
      this.ritual.reset();this.blink.reset();this.throwGesture.reset();
      this.lastInputTime=null;this.g?.clearGesture();if(this.g)this.g.eyesClosed=false;
    }
    fail(message){
      clearTimeout(this.modelTimer);
      this.ready=false;this.resetGestures();this.status('识别异常',message);
      if(this.g){this.g.inputAvailable=false;this.g.paused=true;this.g.pauseReason='tracking';App.hint(message);App.setPausedUI(true);}
      App.toast(message);
    }
    tracking(ok,t,message){
      const g=this.g;if(!g)return false;
      if(!ok){
        g.inputAvailable=false;g.lean=0;g.clearLock();this.validSince=null;this.resetGestures();
        this.status('调整动作',message);
        if(g.state==='playing'&&t-this.lastSeen>800&&g.pauseReason!=='manual'){
          g.paused=true;g.pauseReason='tracking';this.lost=true;App.setPausedUI(true);
        }
        return false;
      }
      this.lastSeen=t;this.validSince??=t;
      if(this.lost){
        if(t-this.validSince<550){this.status('恢复识别','位置已识别，请稳定半秒后继续。');return false;}
        this.lost=false;g.paused=false;g.pauseReason='';App.setPausedUI(false);this.resetGestures();
      }
      g.inputAvailable=true;return true;
    }
    receive(d){
      if(!this.g||this.g!==Arcade.session||d.requestId!==this.requestId)return;
      if(d.type==='ready'){
        clearTimeout(this.modelTimer);
        this.ready=true;this.busy=false;this.lastSeen=performance.now();
        this.status('校准中',this.kind==='face'?'看屏幕中央，自然睁眼，保持一秒。':'看屏幕中央，头部和双肩入镜，身体回正，保持一秒。');
        App.hint(this.kind==='face'?'抬腕成功，可以放下手。先看向屏幕中央，校准瞄准方向。':'先保持自然姿势，头部和双肩入镜即可。');return;
      }
      if(d.type==='error'){this.busy=false;this.fail('动作识别暂时不可用：'+d.message);return;}
      if(d.type!=='result'||d.kind!==this.kind)return;
      this.busy=false;const now=performance.now(),t=d.time??now;
      if(now-t>800){this.tracking(false,now,'识别画面延迟较大，请关闭其他占用摄像头或处理器的程序。');return;}
      if(!d.points){
        this.calibration.reset();this.tracking(false,now,this.kind==='face'?'没有看清面部，请面向屏幕并保持眼睛入镜。':'没有看清身体，请让头部和双肩入镜。');
        this.overlay.getContext('2d').clearRect(0,0,this.overlay.width,this.overlay.height);return;
      }
      if(this.g.paused&&this.g.pauseReason==='manual'){this.resetGestures();return;}
      if(this.kind==='pose')this.pose(d.points,t);else this.face(d,t);
    }
    finishCalibration(message){
      const g=this.g;g.cameraReady=true;g.inputAvailable=true;this.lost=false;this.validSince=null;
      this.resetGestures();document.getElementById('recalibrateButton').textContent='重新校准 ↻';
      if(g.state==='playing'&&g.pauseReason==='tracking'){g.paused=false;g.pauseReason='';App.setPausedUI(false);}
      this.status(g.state==='ritual'?'准备动作':'识别正常',message);App.hint(message);
    }
    pose(raw,t){
      const p=raw.map(q=>({...q,x:1-q.x})),g=this.g,aspect=this.overlay.width/this.overlay.height,m=poseMetrics(p,aspect);
      if(!m.valid){this.calibration.reset();this.tracking(false,t,m.message);this.drawPose(p,null);return;}
      this.lastBody=m;
      if(!this.base){
        this.lastSeen=t;this.drawPose(p,m);
        const value={sw:m.sw,sx:m.sx,sy:m.sy,hy:m.hy,nose:m.nose,tilt:m.tilt,shoulderLean:m.shoulderLean};
        const base=this.calibration.update(value,t,{sw:m.sw*.2,sx:m.sw*.18,sy:m.sw*aspect*.18,shoulderLean:.16});
        this.status('校准中','身体回正，保持稳定… '+Math.round(this.calibration.ratio*100)+'%');
        if(!base)return;
        this.base={...base,hasHips:m.hasHips};this.hand=null;
        this.finishCalibration(g.state==='playing'?'校准完成，继续挑战。':g.id==='naruto'?'双手在胸口交叉成X形，保持半秒。':g.id==='conan'?'任意一只手抬腕到胸前黄色区域，保持半秒。':'手掌放到头顶黄色区域，保持半秒。');
        return;
      }
      if(g.state==='ritual'&&!this.faceStarting){
        this.tracking(true,t);const pose=ritualPose(g.id,p,m);
        const fired=this.ritual.update(pose.active,t);
        this.drawPose(p,m,pose);
        this.status(pose.active?'动作确认中':'准备动作',pose.message+(pose.active?' '+Math.round(this.ritual.progress()*100)+'%':''));
        if(fired){
          this.hand=null;
          if(g.id==='conan'){
            this.faceStarting=true;this.status('切换瞄准','单手抬腕已确认。可以放下手，准备人脸识别…');this.load('face');
          }else{
            g.start();this.resetGestures();
            this.status('识别正常',g.id==='naruto'?'放下一只手，另一只手瞄准；圆环锁定后轻轻向下压手。':'轻轻左右倾斜身体。回正后逐渐减速。');
          }
        }
        return;
      }
      this.drawPose(p,m);
      if(g.state!=='playing')return;
      let hand=null;
      if(g.id==='naruto'){
        hand=this.chooseHand(p,m,t);
        if(!hand){this.tracking(false,t,'把用于瞄准的一只手抬到胸前，另一只手放下；保持手腕入镜。');return;}
      }
      if(!this.tracking(true,t)||g.paused)return;
      const dt=this.lastInputTime===null?.04:clamp((t-this.lastInputTime)/1000,.01,.2);
      this.lastInputTime=t;const blend=1-Math.exp(-dt*12);
      const lean=m.hasHips&&this.base.hasHips?m.tilt-this.base.tilt:m.shoulderLean-this.base.shoulderLean;
      if(g.id==='dora'){
        const target=flightInput(lean);
        g.lean=target===0?0:g.lean+(target-g.lean)*blend;
        this.status('识别正常',Math.abs(g.lean)<.06?'身体已回正，正在减速。':g.lean<0?'正在向左飞行，回正可减速。':'正在向右飞行，回正可减速。');return;
      }
      const gesture=this.throwGesture.update((hand.y-m.sy)/(this.base.sw*aspect),t,g.lock!==null&&g.shotCooldown<=0);
      if(gesture.started)g.holdGesture(1.1);
      if(gesture.fire){g.fire();this.status('投掷成功','已向出手前锁定的分身投掷。');return;}
      if(!gesture.holding){g.clearGesture();const x=clamp(550+(hand.x-m.sx)/this.base.sw*1050,30,1070),top=m.sy-this.base.sw*aspect*.5;
        const y=clamp((hand.y-top)/(this.base.sw*aspect*1.15)*600+40,30,650);
        g.aim.x+=(x-g.aim.x)*blend;g.aim.y+=(y-g.aim.y)*blend;
      }
      this.status(gesture.holding?'正在出招':'识别正常',gesture.holding?'已保留目标，手稍微向下一点即可投掷。':g.lock!==null?'已锁定，手轻轻向下一点即可投掷，不必快速甩手。':'移动当前抬起的手瞄准，圆环填满后再轻轻下压。');
    }
    chooseHand(p,m,t){
      const hands=[15,16].map(i=>handPoint(p,i)).filter(Boolean);
      if(!hands.length)return null;
      const upper=[...hands].sort((a,b)=>a.y-b.y)[0];
      let current=hands.find(h=>h.index===this.hand);
      if(this.hand===null){this.hand=upper.index;this.throwGesture.reset();return upper;}
      const switchHand=!current||(upper.index!==this.hand&&upper.y<current.y-m.sw*m.aspect*.3&&current.y>m.sy+m.sw*m.aspect*.35);
      if(switchHand){
        if(this.handCandidate?.id!==upper.index)this.handCandidate={id:upper.index,t};
        if(t-this.handCandidate.t>=280){this.hand=upper.index;current=upper;this.resetGestures();this.handCandidate=null;}
      }else this.handCandidate=null;
      return current||null;
    }
    face(d,t){
      const g=this.g,metrics=faceMetrics(d.points,d.matrix,this.overlay.width/this.overlay.height);
      if(!metrics){this.calibration.reset();this.tracking(false,t,'请靠近一点，让面部和双眼清晰入镜。');return;}
      const shapes=Object.fromEntries((d.shapes||[]).map(s=>[s.categoryName,s.score]));
      const leftScore=shapes.eyeBlinkLeft||0,rightScore=shapes.eyeBlinkRight||0;
      if(!this.faceBase){
        this.lastSeen=t;this.drawFace(d.points,0,0);
        if(leftScore>.7||rightScore>.7||metrics.leftEAR<.08||metrics.rightEAR<.08){this.calibration.reset();this.status('校准中','请先自然睁开双眼，看屏幕中央。');return;}
        const value={...metrics,leftScore,rightScore};
        this.faceBase=this.calibration.update(value,t,{yaw:.1,pitch:.1,leftEAR:.12,rightEAR:.12});
        this.status('校准中','自然睁眼，看向中央… '+Math.round(this.calibration.ratio*100)+'%');
        if(this.faceBase){this.finishCalibration('小幅转头瞄准；锁定后闭左眼或右眼约0.3秒，另一只眼睁开，再睁开发射。');if(g.state==='ritual')g.start();}
        return;
      }
      if(!this.tracking(true,t)||g.state!=='playing'||g.paused)return;
      const left=eyeClosure(leftScore,this.faceBase.leftScore,metrics.leftEAR,this.faceBase.leftEAR);
      const right=eyeClosure(rightScore,this.faceBase.rightScore,metrics.rightEAR,this.faceBase.rightEAR);
      const wasClosing=this.blink.closedAt!==null,wasPreparing=this.blink.preparing;
      const fire=this.blink.update(left,right,t,g.lock!==null&&g.shotCooldown<=0);
      if(this.blink.preparing&&!wasPreparing)g.holdGesture(.65);
      if(this.blink.started&&this.blink.armed)g.holdGesture(2.0);
      const closing=this.blink.closedAt!==null;
      g.eyesClosed=closing;this.drawFace(d.points,left,right);
      if(fire){g.fire();this.status('发射成功','已发射一针。');return;}
      if((wasClosing||wasPreparing)&&!closing&&!this.blink.preparing)g.clearGesture();
      if(!closing&&!wasClosing&&!this.blink.preparing&&!wasPreparing){
        const dt=this.lastInputTime===null?.04:clamp((t-this.lastInputTime)/1000,.01,.2),blend=1-Math.exp(-dt*12);
        const x=clamp(550-(metrics.yaw-this.faceBase.yaw)*1800,25,1075),y=clamp(340+(metrics.pitch-this.faceBase.pitch)*1600,25,655);
        g.aim.x+=(x-g.aim.x)*blend;g.aim.y+=(y-g.aim.y)*blend;
      }
      this.lastInputTime=t;
      const closedTip=this.blink.ready?'可以睁开这只眼，完成发射。':this.blink.armed?'保持单眼闭合片刻，另一只眼睁开，再睁开发射。':'先自然睁眼并锁定目标，再只闭左眼或右眼。';
      const eyeLabel=this.blink.activeEye==='left'?'左眼':'右眼';
      this.status(closing?eyeLabel+'动作已识别':this.blink.preparing?'正在眨单眼':'识别正常',closing?closedTip:this.blink.preparing?'目标已保留，闭一只眼约0.3秒，另一只眼睁开。':g.lock!==null?'目标已锁定，闭左眼或右眼约0.3秒，再睁开发射。':'小幅转头瞄准，等准星圆环填满。');
    }
    drawPose(p,m,pose){
      const c=this.overlay.getContext('2d'),w=this.overlay.width,h=this.overlay.height;
      c.clearRect(0,0,w,h);c.strokeStyle='#7ee4bb';c.lineWidth=2;c.fillStyle='#e9fff0';
      const seen=i=>MotionLogic.visible(p,i,.25);
      for(const [a,b]of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24]]){
        if(!seen(a)||!seen(b))continue;c.beginPath();c.moveTo(p[a].x*w,p[a].y*h);c.lineTo(p[b].x*w,p[b].y*h);c.stroke();
      }
      for(const i of [0,11,12,15,16]){if(!seen(i))continue;c.beginPath();c.arc(p[i].x*w,p[i].y*h,i===this.hand?7:4,0,Math.PI*2);c.fill();}
      if(pose&&m){
        const z=pose.zone;c.strokeStyle=pose.active?'#7ee4bb':'#f6d570';c.lineWidth=3;c.setLineDash([7,5]);
        c.beginPath();c.ellipse(z.x*w,z.y*h,z.rx*w,z.ry*h,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
        if(pose.guide==='cross'){
          c.beginPath();c.moveTo((z.x-z.rx*.65)*w,(z.y-z.ry*.8)*h);c.lineTo((z.x+z.rx*.65)*w,(z.y+z.ry*.8)*h);
          c.moveTo((z.x+z.rx*.65)*w,(z.y-z.ry*.8)*h);c.lineTo((z.x-z.rx*.65)*w,(z.y+z.ry*.8)*h);c.stroke();
        }
        c.fillStyle='#173d36aa';c.fillRect(12,h-23,w-24,10);c.fillStyle='#7ee4bb';c.fillRect(12,h-23,(w-24)*this.ritual.progress(),10);
      }
    }
    drawFace(p,left,right){
      const c=this.overlay.getContext('2d'),w=this.overlay.width,h=this.overlay.height;c.clearRect(0,0,w,h);
      for(const i of [1,33,263]){c.fillStyle='#c7fff0';c.beginPath();c.arc((1-p[i].x)*w,p[i].y*h,3,0,Math.PI*2);c.fill();}
      c.fillStyle='#183f3a99';c.fillRect(0,h-37,w,37);c.fillStyle='#d1fff2';c.font='16px sans-serif';
      c.fillText(this.blink.closedAt!==null?(this.blink.ready?'睁开这只眼 · 完成发射':'单眼已闭 · 保持片刻'):this.blink.preparing?'正在眨单眼 · 已保留目标':'锁定后闭一只眼，再睁开发射',12,h-13);
    }
    loop(){
      const tick=async t=>{
        if(!this.worker)return;this.frameId=requestAnimationFrame(tick);
        if(!this.ready||this.busy||t-this.lastDispatch<40||this.video.readyState<2||document.hidden)return;
        if(this.g?.paused&&this.g.pauseReason!=='tracking'){this.resetGestures();this.g.clearLock();this.g.inputAvailable=false;return;}
        this.busy=true;this.lastDispatch=t;const worker=this.worker,kind=this.kind,requestId=this.requestId;
        try{
          const image=await createImageBitmap(this.video);
          if(worker!==this.worker||!this.ready||requestId!==this.requestId){image.close();return;}
          worker.postMessage({type:'frame',kind,requestId,time:performance.now(),image},[image]);
        }catch(e){if(worker===this.worker){this.busy=false;this.fail(e.message);}}
      };
      this.frameId=requestAnimationFrame(tick);
    }
    recalibrate(){
      if(!this.g)return;const g=this.g;
      g.paused=g.state==='playing';g.pauseReason=g.paused?'tracking':'';g.inputAvailable=false;g.cameraReady=false;g.lean=0;
      App.setPausedUI(g.paused);this.base=null;this.faceBase=null;this.hand=null;this.lost=false;this.validSince=null;
      this.calibration.reset();this.resetGestures();
      this.status('重新校准',this.kind==='face'?'自然睁眼，看屏幕中央，保持一秒。':'身体回正，让头部和双肩入镜，保持一秒。');
      if(!this.ready&&this.worker)this.load(this.kind);
    }
    stop(){
      clearTimeout(this.modelTimer);
      this.token++;if(this.frameId)cancelAnimationFrame(this.frameId);
      this.worker?.terminate();this.stream?.getTracks().forEach(t=>t.stop());this.resetGestures();
      this.worker=null;this.stream=null;this.g=null;this.ready=false;this.busy=false;
      this.resetMeasurements();if(this.video)this.video.srcObject=null;
    }
  }
  window.CameraController=new CameraInput();
})();
