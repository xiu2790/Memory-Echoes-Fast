(function(root){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mean=(a,k)=>a.reduce((s,v)=>s+v[k],0)/a.length;
  const distance=(a,b,aspect=1)=>Math.hypot(a.x-b.x,(a.y-b.y)/aspect);
  function visible(p,i,threshold=.3){const q=p?.[i];return !!q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&(q.visibility??1)>=threshold&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1;}

  class HoldGate{
    constructor(duration=550,grace=0){this.duration=duration;this.grace=grace;this.reset();}
    update(active,t){
      if(!active){
        if(this.missingAt===null)this.missingAt=t;
        if(t-this.missingAt>=this.grace)this.reset();
        this.lastActive=false;this.last=t;return false;
      }
      if(this.missingAt!==null&&t-this.missingAt>this.grace)this.reset();
      if(this.last!==null&&this.lastActive)this.elapsed+=Math.max(0,t-this.last);
      this.since??=t;this.last=t;this.lastActive=true;this.missingAt=null;
      if(!this.fired&&this.elapsed>=this.duration){this.fired=true;return true;}
      return false;
    }
    reset(){this.since=null;this.last=null;this.missingAt=null;this.lastActive=false;this.elapsed=0;this.fired=false;}
    progress(){return clamp(this.elapsed/this.duration,0,1);}
  }

  // Calibration requires a stable interval, not unrelated successful frames.
  class StableCalibration{
    constructor(duration=700){this.duration=duration;this.reset();}
    reset(){this.samples=[];this.ratio=0;}
    update(value,t,tolerances){
      this.samples.push({...value,t});
      const stable=()=>Object.entries(tolerances).every(([k,limit])=>{
        const values=this.samples.map(s=>s[k]);return Math.max(...values)-Math.min(...values)<=limit;
      });
      while(this.samples.length>1&&!stable())this.samples.shift();
      this.ratio=clamp((t-this.samples[0].t)/this.duration,0,1);
      if(this.ratio<1||this.samples.length<5)return null;
      return Object.fromEntries(Object.keys(value).map(k=>[k,mean(this.samples,k)]));
    }
  }

  function poseMetrics(p,aspect=4/3){
    if(!visible(p,0,.35)||!visible(p,11,.4)||!visible(p,12,.4))return {valid:false,message:'请让头部和双肩完整入镜，面向摄像头。'};
    const sw=distance(p[11],p[12],aspect);
    if(sw<.09)return {valid:false,message:'离摄像头近一点，让上半身占画面的一半左右。'};
    if(sw>.72)return {valid:false,message:'离摄像头远一点，留出抬手和头顶的空间。'};
    const sx=(p[11].x+p[12].x)/2,sy=(p[11].y+p[12].y)/2;
    const hasHips=visible(p,23,.4)&&visible(p,24,.4)&&(p[23].y+p[24].y)/2>sy+sw*aspect*.45;
    const hy=hasHips?(p[23].y+p[24].y)/2:sy+sw*aspect*.95;
    const roll=Math.atan2((p[12].y-p[11].y)/aspect,p[12].x-p[11].x);
    const shoulderLean=roll>Math.PI/2?roll-Math.PI:roll<-Math.PI/2?roll+Math.PI:roll;
    const torsoLean=hasHips?Math.atan2((sx-(p[23].x+p[24].x)/2)*aspect,hy-sy):shoulderLean;
    const eyeY=visible(p,2)&&visible(p,5)?(p[2].y+p[5].y)/2:p[0].y-sw*aspect*.085;
    const earWidth=visible(p,7)&&visible(p,8)?distance(p[7],p[8],aspect)*1.12:0;
    const eyeWidth=visible(p,2)&&visible(p,5)?distance(p[2],p[5],aspect)*2.25:0;
    const headWidth=clamp(Math.max(earWidth,eyeWidth,sw*.43),sw*.38,sw*.7);
    const crownY=eyeY-headWidth*aspect*.52;
    return {valid:true,aspect,sw,sx,sy,hy,cx:sx,nose:p[0].y,noseX:p[0].x,eyeY,headWidth,crownY,hasHips,tilt:torsoLean,shoulderLean};
  }

  function handPoint(p,index){
    if(!visible(p,index,.25))return null;
    const fingers=(index===15?[17,19,21]:[18,20,22]).filter(i=>visible(p,i,.2));
    // Fingers may disappear behind hair; a visible wrist is still usable.
    if(!fingers.length)return {...p[index],index};
    return {x:(p[index].x+fingers.reduce((s,i)=>s+p[i].x,0)/fingers.length)/2,y:(p[index].y+fingers.reduce((s,i)=>s+p[i].y,0)/fingers.length)/2,index};
  }

  function ritualPose(id,p,m){
    const hands=[15,16].map(i=>handPoint(p,i)).filter(Boolean),vertical=m.sw*m.aspect;
    const chest={x:m.sx,y:m.sy+vertical*.22,rx:m.sw*.85,ry:vertical*.4};
    const crown={x:m.noseX,y:m.crownY,rx:m.headWidth*.7,ry:m.headWidth*m.aspect*.4};
    const inChest=h=>h.y>m.nose+vertical*.03&&h.y>m.sy-vertical*.18&&h.y<m.sy+vertical*.62&&Math.abs(h.x-m.sx)<m.sw*.95;
    if(id==='naruto'){
      const crossed=hands.length===2&&(hands[0].x-hands[1].x)*Math.sign(p[12].x-p[11].x)>m.sw*.05;
      const active=crossed&&hands.every(inChest)&&Math.abs(hands[0].x-hands[1].x)<m.sw*1.3&&Math.abs(hands[0].y-hands[1].y)<vertical*.45;
      return {active,hand:hands[0]?.index,zone:chest,guide:'cross',message:active?'已识别胸前十字交叉，保持半秒。':hands.length<2?'请让两只手入镜，在胸口交叉成X形。':'双手放到对侧胸口，前臂交叉成X形，保持半秒。'};
    }
    if(id==='conan'){
      const hand=hands.find(inChest);
      return {active:!!hand,hand:hand?.index,zone:chest,message:hand?'单手抬腕位置正确，保持片刻。':hands.length?'任意一只手腕抬到胸前黄色区域，另一只手可放下。':'请让一只手腕进入画面，再抬到胸前。'};
    }
    const hand=hands.find(h=>Math.abs(h.x-crown.x)<crown.rx&&Math.abs(h.y-crown.y)<crown.ry&&h.y<m.eyeY-vertical*.025);
    return {active:!!hand,hand:hand?.index,zone:crown,message:hand?'已识别摸头顶，保持片刻。':m.crownY<.06?'请稍微后退，给头顶和手掌留出空间。':'手掌放在头顶黄色区域，避开脸颊和耳侧，保持半秒。'};
  }

  class ThrowGesture{
    constructor(){this.reset();}
    reset(){this.prev=null;this.stroke=null;this.cooldownUntil=0;this.retryAt=0;}
    update(y,t,allowed){
      const out={started:false,fire:false,holding:false};
      if(!this.prev||t-this.prev.t>650){this.prev={y,t};this.stroke=null;return out;}
      const dt=(t-this.prev.t)/1000,dy=y-this.prev.y,speed=dt>0?dy/dt:0;
      if(!allowed||dt<=0||Math.abs(speed)>12){this.stroke=null;this.prev={y,t};return out;}
      if(!this.stroke&&t>=Math.max(this.cooldownUntil,this.retryAt)&&speed>.07&&dy>.0025){this.stroke={y:this.prev.y,t:this.prev.t,peak:y,samples:0};out.started=true;}
      if(this.stroke){
        this.stroke.samples++;this.stroke.peak=Math.max(this.stroke.peak,y);
        const duration=t-this.stroke.t,travel=y-this.stroke.y;
        if(duration>1000||this.stroke.peak-y>.015){this.stroke=null;this.retryAt=t+180;}
        else if(travel>=.015&&duration>=60&&this.stroke.samples>=2){out.fire=true;this.cooldownUntil=t+750;this.stroke=null;}
        else out.holding=true;
      }
      this.prev={y,t};return out;
    }
  }

  class BlinkGesture{
    constructor(){this.reset();}
    update(left,right,t,allowed){
      const min=Math.min(left,right),max=Math.max(left,right),difference=max-min;
      const closed=max>.48&&min<.42&&difference>.18,open=left<.42&&right<.42;
      const potential=max>.28&&min<.42&&difference>.12;
      this.started=false;
      if(potential)this.preparingAt??=t;else this.preparingAt=null;
      this.preparing=potential&&t-this.preparingAt<=450;
      if(open&&this.closedAt===null)this.sawOpen=true;
      if(closed&&this.closedAt===null){this.closedAt=t;this.activeEye=left>right?'left':'right';this.started=true;this.armed=!!allowed&&this.sawOpen&&t>=this.cooldownUntil;}
      if(this.closedAt!==null){this.preparing=true;if(t-this.closedAt>1900)this.armed=false;}
      if(this.activeEye!==null&&(this.activeEye==='left'?right:left)>.5)this.armed=false;
      if(!allowed)this.armed=false;
      const duration=this.closedAt===null?0:t-this.closedAt;
      this.ready=this.armed&&this.closedAt!==null&&duration>=160&&duration<=1800;
      if(open&&this.closedAt!==null){
        const fire=this.ready;
        this.closedAt=null;this.activeEye=null;this.armed=false;this.ready=false;this.sawOpen=true;this.preparing=false;this.preparingAt=null;if(fire)this.cooldownUntil=t+1000;return fire;
      }
      return false;
    }
    reset(){this.closedAt=null;this.activeEye=null;this.cooldownUntil=0;this.armed=false;this.ready=false;this.sawOpen=false;this.started=false;this.preparing=false;this.preparingAt=null;}
  }

  function faceMetrics(p,matrix,aspect=4/3){
    // FaceLandmarker can return visibility=0; that field is only scored by PoseLandmarker.
    if(![1,33,133,159,145,362,263,386,374].every(i=>visible(p,i,0)))return null;
    const eye=(a,b,c,d)=>distance(p[c],p[d],aspect)/Math.max(.001,distance(p[a],p[b],aspect));
    const eyeSpan=distance(p[33],p[263],aspect);
    if(eyeSpan<.03)return null;
    // MediaPipe MatrixData is column major; use the transformed forward axis.
    const yaw=matrix?.length===16?Math.atan2(matrix[8],matrix[10]):(p[1].x-(p[33].x+p[263].x)/2)/eyeSpan;
    const pitch=matrix?.length===16?Math.atan2(-matrix[9],Math.hypot(matrix[8],matrix[10])):(p[1].y-(p[33].y+p[263].y)/2)/eyeSpan;
    // Match eyeBlinkLeft/Right to the subject's eyes, before preview mirroring.
    return {yaw,pitch,leftEAR:eye(362,263,386,374),rightEAR:eye(33,133,159,145)};
  }
  function eyeClosure(score,openScore,ear,openEAR){return clamp(Math.max((score-openScore)/Math.max(.25,1-openScore),openEAR>.03?(1-ear/openEAR)*.95:0),0,1);}
  function tiltFromPose(p,aspect=4/3){const s={x:(p[11].x+p[12].x)/2,y:(p[11].y+p[12].y)/2},h={x:(p[23].x+p[24].x)/2,y:(p[23].y+p[24].y)/2};return Math.atan2((s.x-h.x)*aspect,Math.max(.05,h.y-s.y));}
  function flightInput(angle,baseline=0){
    const a=angle-baseline,dead=1.5*Math.PI/180,full=8*Math.PI/180;
    if(Math.abs(a)<=dead)return 0;
    const amount=clamp((Math.abs(a)-dead)/(full-dead),0,1);
    return Math.pow(amount,.85)*Math.sign(a);
  }
  function advanceFlight(x,v,input,dt){const target=input*500,blend=1-Math.exp(-dt*(input?5:7));v+=(target-v)*blend;let nx=clamp(x+v*dt,95,1005);if(nx===95||nx===1005)v=0;return{x:nx,v};}
  // The pelvis settles into the seat; the upper body reclines and both hands rest on the lap.
  const KOGORO_SLEEP_DURATION=4.9;
  function smooth(v){v=clamp(v,0,1);return v*v*(3-2*v);}
  function kogoroSleepPose(time,origin){
    const t=clamp(time,0,KOGORO_SLEEP_DURATION),seated=smooth((t-.64)/1.3);
    const reaction=smooth((t-.35)/.16)*(1-smooth((t-.68)/.35));
    const landing=Math.max(0,t-1.94),sink=t<1.94?0:Math.sin(landing*12)*3.5*Math.exp(-landing*4.5);
    const breath=t>3.05?Math.sin((t-3.05)*2)*.65*smooth((t-3.05)/.5):0;
    const scale=365*1.13/720,startHip=origin.y+(335-360)*scale;
    const pose={x:origin.x,y:origin.y,seated,sink,
      hipDrop:(seated*(400-startHip)+sink+breath)/scale,
      hipShift:Math.sin(Math.max(0,t-.35)*7)*2*reaction,
      tilt:Math.sin(Math.max(0,t-.35)*8)*.025*reaction+Math.sin(seated*Math.PI)*.015-.08*seated,
      recline:seated,torsoPitch:seated*.26,headRoll:-.14*smooth((t-2.1)/.8),headNod:smooth((t-2.05)/.9)*.1,eyeClose:smooth((t-.55)/.65),zz:smooth((t-3.1)/.5),
      phase:t<.35?'impact':t<.75?'drowsy':t<1.94?'sit':t<2.45?'settle':t<3.1?'nod':'sleep'};
    const face=kogoroRigPoint(185,51,pose);pose.face={x:origin.x+(face.x-189)*scale,y:origin.y+(face.y-360)*scale};return pose;
  }
  function kogoroRigPoint(x,y,pose,cloth=true){
    const drop=pose.hipDrop||0,shift=pose.hipShift||0,tilt=pose.tilt||0,nod=pose.headNod||0;
    // The original head and jacket keep their own continuous transform.
    const headWeight=1-smooth((y-82)/28);
    // The body settles away from the camera; only the relaxed head tips gently to one side.
    const foldedY=cloth&&y>260?260+(y-260)*(1-.28*(pose.seated||0)):y;
    const roll=(pose.headRoll||0)*headWeight,hx=x-187,hy=foldedY-96;
    const rolledX=187+hx*Math.cos(roll)-hy*Math.sin(roll),rolledY=96+hx*Math.sin(roll)+hy*Math.cos(roll);
    const depth=1-.07*(pose.recline||0)*clamp((335-y)/225,0,1);
    const headX=189+(rolledX-189)*depth,headY=96+(rolledY-96)*(1-nod*.3*headWeight)+nod*25*headWeight;
    const pitch=pose.torsoPitch||0,dx=headX-171;
    // Keep head size while the neck follows the rounded shoulders.
    const dy=y<110?(110-335)*(1-pitch)+(headY-110):(headY-335)*(1-pitch);
    const spineAngle=tilt*(1-smooth((y-240)/95));
    return {x:171+shift+dx*Math.cos(spineAngle)-dy*Math.sin(spineAngle),y:335+drop+dx*Math.sin(spineAngle)+dy*Math.cos(spineAngle)};
  }
  const KOGORO_LEG_SOURCES=[
    {side:-1,hip:{x:150,y:330},knee:{x:154,y:510},ankle:{x:158,y:674}},
    {side:1,hip:{x:214,y:330},knee:{x:222,y:510},ankle:{x:235,y:683}}
  ];
  function kogoroLegBones(pose){
    const sit=pose.seated||0;
    return KOGORO_LEG_SOURCES.map(source=>{
      const hip=kogoroRigPoint(source.hip.x,source.hip.y,pose,false);
      const knee={x:source.knee.x+(source.side<0?-20:13)*sit,y:source.knee.y-30*sit};
      const shinLength=Math.hypot(source.ankle.x-source.knee.x,source.ankle.y-source.knee.y);
      const startAngle=Math.atan2(source.ankle.y-source.knee.y,source.ankle.x-source.knee.x);
      const endAngle=Math.PI/2;
      const angle=startAngle+(endAngle-startAngle)*sit;
      const ankle={x:knee.x+Math.cos(angle)*shinLength,y:knee.y+Math.sin(angle)*shinLength};
      const thighLength=Math.hypot(source.knee.x-source.hip.x,source.knee.y-source.hip.y),projectedThigh=Math.hypot(knee.x-hip.x,knee.y-hip.y);
      return {source,hip,knee,ankle,shinLength,thighLength,thighDepth:Math.sqrt(Math.max(0,thighLength*thighLength-projectedThigh*projectedThigh))};
    });
  }
  function kogoroRestArms(pose){
    const sit=pose.seated||0;
    return [-1,1].map(side=>{
      const shoulder=kogoroRigPoint(side<0?113:265,130,pose),upperLength=110,foreLength=98;
      const startUpper=side<0?Math.atan2(115,-18):Math.atan2(102,20),endUpper=side<0?Math.PI/2+.1:Math.PI/2-.1;
      const startFore=side<0?1.58:Math.atan2(72,-59),endFore=side<0?1.06:Math.PI-1.06;
      const upperAngle=startUpper+(endUpper-startUpper)*sit,foreAngle=startFore+(endFore-startFore)*sit;
      const projectedUpper=upperLength*(1-.18*sit),upperDepth=Math.sqrt(Math.max(0,upperLength*upperLength-projectedUpper*projectedUpper));
      const elbow={x:shoulder.x+Math.cos(upperAngle)*projectedUpper,y:shoulder.y+Math.sin(upperAngle)*projectedUpper};
      const projectedFore=foreLength*(1-.38*sit),foreDepth=Math.sqrt(Math.max(0,foreLength*foreLength-projectedFore*projectedFore));
      const wrist={x:elbow.x+Math.cos(foreAngle)*projectedFore,y:elbow.y+Math.sin(foreAngle)*projectedFore};
      return {side,shoulder,elbow,wrist,upperLength,upperDepth,foreLength,foreDepth,handAngle:foreAngle-Math.PI/2};
    });
  }
  function kogoroRestArm(pose){return kogoroRestArms(pose)[1];}
  function doraFallSpeed(elapsed,level=1){const progress=clamp(elapsed/45,0,1);return level===2?195+95*progress+140*progress*progress:150+70*progress+130*progress*progress;}
  const CONAN_PLAYER={x:145,y:485,size:300};
  function conanWatchPoint(){const scale=CONAN_PLAYER.size*1.06/800;return {x:CONAN_PLAYER.x+(367-338)*scale,y:CONAN_PLAYER.y+(217-400)*scale};}
  root.MotionLogic={clamp,HoldGate,StableCalibration,visible,poseMetrics,handPoint,ritualPose,ThrowGesture,BlinkGesture,faceMetrics,eyeClosure,tiltFromPose,flightInput,advanceFlight,kogoroSleepPose,kogoroRigPoint,kogoroLegBones,kogoroRestArm,kogoroRestArms,doraFallSpeed,KOGORO_SLEEP_DURATION,CONAN_PLAYER,conanWatchPoint};
})(typeof window==='undefined'?globalThis:window);
