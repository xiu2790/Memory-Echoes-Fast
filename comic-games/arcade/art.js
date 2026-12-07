/* Downloaded character images with local canvas scenery and game effects. */
(function () {
  'use strict';
  const ink = '#282321';
  function path(c, draw, fill, stroke = ink, width = 2.2) {
    c.beginPath(); draw(c);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
  }
  function poly(c, a, fill, stroke = ink, width = 2.2) {
    path(c, q => { q.moveTo(a[0][0], a[0][1]); for (let i=1;i<a.length;i++) q.lineTo(a[i][0],a[i][1]); q.closePath(); },fill,stroke,width);
  }
  function ellipse(c,x,y,rx,ry,fill,stroke=ink,width=2.2) {
    path(c,q=>q.ellipse(x,y,rx,ry,0,0,Math.PI*2),fill,stroke,width);
  }
  function line(c,a,color=ink,width=2.2) {
    path(c,q=>{q.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)q.lineTo(a[i][0],a[i][1]);},null,color,width);
  }
  function round(c,x,y,w,h,r,fill,stroke=ink,width=2.2) {
    path(c,q=>q.roundRect(x,y,w,h,r),fill,stroke,width);
  }
  function setup(c,x,y,size,opts) {
    c.save();c.translate(x,y);c.rotate(opts.tilt||0);c.scale(size/100,size/100);
    c.lineCap='round';c.lineJoin='round';
    if(opts.shadow!==false) ellipse(c,0,49,27,4,'rgba(40,35,33,.12)',null);
  }
  function hand(c,x,y,r=5){ellipse(c,x,y,r,r*.9,'#f5c9a0');}
  function leaf(c,x,y,odd) {
    c.save();c.translate(x,y);
    if(odd){
      line(c,[[-5,-3],[5,3]],ink,1.8);line(c,[[5,-3],[-5,3]],ink,1.8);
      line(c,[[0,-4.5],[0,4.5]],ink,1.5);
    } else {
      path(c,q=>{q.moveTo(4,1);q.bezierCurveTo(4,-5,-5,-5,-5,0);q.bezierCurveTo(-5,5,2,5,2,1);q.bezierCurveTo(2,-1,-1,-1,-1,1);},null,ink,1.5);
      line(c,[[-5,0],[-9,3],[-5,4]],ink,1.5);
      line(c,[[4,0],[7,-3]],ink,1.5);
    }
    c.restore();
  }
  const characterSources={
    naruto:{src:'assets/characters/naruto.png',crop:[195,164,210,523],height:1.04},
    conan:{src:'assets/characters/conan.png',crop:[31,0,315,720],height:1.06},
    conanAim:{src:'assets/characters/conan-aim.png',crop:[156,0,364,800],height:1.06},
    kogoro:{src:'assets/characters/kogoro.png',crop:[77,0,224,720],height:1.13},
    dora:{src:'assets/characters/dora.png',crop:[1,1,1270,1462],height:1.08}
  };
  const characterImages={};
  const ready=Promise.all(Object.entries(characterSources).map(([name,source])=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>{characterImages[name]=image;resolve();};
    image.onerror=()=>reject(new Error('角色素材加载失败：'+name));
    image.src=source.src;
  })));
  function oddHeadband(c){
    c.fillStyle='#a6aeb2';c.fillRect(291,204,17,14);
    c.strokeStyle='#2a3037';c.lineWidth=1.8;c.lineCap='round';
    c.beginPath();c.moveTo(295,207);c.lineTo(304,215);c.moveTo(304,207);c.lineTo(295,215);c.stroke();
  }
  function character(c,name,x,y,size,opts={}){
    const image=characterImages[name];if(!image)return;
    const source=characterSources[name],[sx,sy,sw,sh]=source.crop;
    const height=size*source.height,width=height*sw/sh;
    const bob=name==='dora'?Math.sin((opts.t||0)*3)*size*.018:0;
    c.save();c.translate(x,y+bob);c.rotate(opts.tilt||0);c.scale(opts.scaleX??1,1);
    if(opts.shadow!==false&&name!=='dora')ellipse(c,0,height*.5,width*.48,Math.max(3,size*.016),'rgba(40,35,33,.13)',null);
    c.save();c.scale(height/sh,height/sh);c.translate(-(sx+sw/2),-(sy+sh/2));
    c.drawImage(image,sx,sy,sw,sh,sx,sy,sw,sh);
    if(name==='naruto'&&opts.odd)oddHeadband(c);
    c.restore();c.restore();
    if(name==='naruto'&&opts.headband){
      const cx=x+size*.35,cy=y-size*.42,w=Math.min(86,Math.max(66,size*.36)),h=w*20/43;
      line(c,[[x+size*.025,y-size*.43],[cx-w/2,cy]],'#8b8068',1);
      round(c,cx-w/2-3,cy-h/2-3,w+6,h+6,3,'#fffaf0','#8b8068',1.2);
      c.save();c.translate(cx-w/2,cy-h/2);c.scale(w/43,h/20);c.translate(-277,-201);
      c.drawImage(image,277,201,43,20,277,201,43,20);if(opts.odd)oddHeadband(c);c.restore();
    }
  }
  function naruto(c,x,y,size,opts={}){character(c,'naruto',x,y,size,opts);}
  function conan(c,x,y,size,opts={}){
    if(opts.pose!=='aim'){character(c,'conan',x,y,size,opts);return;}
    character(c,'conanAim',x,y,size,opts);
    const scale=size*1.06/800,wx=x+(367-338)*scale,wy=y+(217-400)*scale;
    c.save();
    if(opts.ready){const pulse=.35+Math.sin((opts.t||0)*5)*.12;ellipse(c,wx,wy,13,13,'rgba(119,211,255,'+pulse+')','#d7f5ff',1.2);}
    if(opts.shot){ellipse(c,wx,wy,18,18,'#e9fbff9c','#bcefff',2);line(c,[[wx-23,wy],[wx+23,wy]],'#e8fbff',2.5);}
    c.restore();
  }
  function dora(c,x,y,size,opts={}){character(c,'dora',x,y,size,opts);}
  function kogoro(c,x,y,size,opts={}){character(c,'kogoro',x,y,size,opts);}
  function torsoPath(c){
    c.moveTo(77,0);for(const p of [[301,0],[301,108],[265,108],[253,190],[237,242],[218,275],[216,313],[198,368],[159,323],[146,299],[123,374],[106,359],[116,270],[120,180],[116,110],[77,108]])c.lineTo(...p);c.closePath();
    c.rect(115,290,100,55);
  }
  function imageTriangle(c,image,p,q,sourceClip){
    const dx1=p[1].x-p[0].x,dy1=p[1].y-p[0].y,dx2=p[2].x-p[0].x,dy2=p[2].y-p[0].y,det=dx1*dy2-dy1*dx2;
    const ux=q[1].x-q[0].x,uy=q[1].y-q[0].y,vx=q[2].x-q[0].x,vy=q[2].y-q[0].y;
    const a=(ux*dy2-vx*dy1)/det,b=(uy*dy2-vy*dy1)/det,cc=(vx*dx1-ux*dx2)/det,d=(vy*dx1-uy*dx2)/det;
    const cx=(q[0].x+q[1].x+q[2].x)/3,cy=(q[0].y+q[1].y+q[2].y)/3;
    c.save();c.beginPath();q.forEach((point,i)=>{const len=Math.hypot(point.x-cx,point.y-cy)||1,px=point.x+(point.x-cx)*2.4/len,py=point.y+(point.y-cy)*2.4/len;i?c.lineTo(px,py):c.moveTo(px,py);});c.closePath();c.clip();
    c.transform(a,b,cc,d,q[0].x-a*p[0].x-cc*p[0].y,q[0].y-b*p[0].x-d*p[0].y);
    if(sourceClip){c.beginPath();sourceClip(c);c.clip();}
    c.drawImage(image,77,0,224,720,77,0,224,720);c.restore();
  }
  function mesh(c,image,columns,rows,map,clip){
    const vertices=rows.map(y=>columns.map(x=>({source:{x,y},dest:map(x,y)})));
    for(let row=0;row<rows.length-1;row++)for(let col=0;col<columns.length-1;col++){
      const a=vertices[row][col],b=vertices[row][col+1],cc=vertices[row+1][col],d=vertices[row+1][col+1];
      for(const triangle of [[a,b,cc],[b,d,cc]])imageTriangle(c,image,triangle.map(v=>v.source),triangle.map(v=>v.dest),clip);
    }
  }
  function legPath(c,side,top,bottom){
    const divider=y=>169.5+(y-330)*.09;
    if(side<0){c.moveTo(106,top);c.lineTo(divider(top),top);c.lineTo(divider(bottom),bottom);c.lineTo(98,bottom);}
    else{c.moveTo(divider(top),top);c.lineTo(270,top);c.lineTo(270,bottom);c.lineTo(divider(bottom),bottom);}c.closePath();
  }
  function rigidLegPart(c,image,leg,clip){
    const source=leg.source,angle=Math.atan2(leg.ankle.y-leg.knee.y,leg.ankle.x-leg.knee.x)-Math.atan2(source.ankle.y-source.knee.y,source.ankle.x-source.knee.x);
    c.save();c.translate(leg.knee.x,leg.knee.y);c.rotate(angle);c.translate(-source.knee.x,-source.knee.y);
    c.beginPath();clip(c);c.clip();c.drawImage(image,77,0,224,720,77,0,224,720);c.restore();
  }
  function trouserCapsule(c,a,b,r,endRadius=r){
    const angle=Math.atan2(b.y-a.y,b.x-a.x),nx=-Math.sin(angle),ny=Math.cos(angle);
    c.moveTo(a.x+nx*r,a.y+ny*r);c.lineTo(b.x+nx*endRadius,b.y+ny*endRadius);
    c.arc(b.x,b.y,endRadius,angle+Math.PI/2,angle-Math.PI/2,true);c.lineTo(a.x-nx*r,a.y-ny*r);
    c.arc(a.x,a.y,r,angle-Math.PI/2,angle+Math.PI/2,true);c.closePath();
  }
  function trousers(c,image,leg,pose){
    const sit=pose.seated||0,parts=[{a:leg.hip,b:leg.knee,r:27-sit*2.5,end:25.5+sit*2},{a:leg.knee,b:leg.ankle,r:25.5+sit*2,end:20.5}];
    // Draw the connected silhouette first so no seam crosses the knee.
    c.strokeStyle='#2c2938';c.lineWidth=3.2;c.lineJoin='round';
    for(const p of parts){c.beginPath();trouserCapsule(c,p.a,p.b,p.r,p.end);c.stroke();}
    for(const p of parts){c.beginPath();trouserCapsule(c,p.a,p.b,p.r,p.end);c.fillStyle='#57516d';c.fill();}
    // Sample only the interior cloth from the original image, excluding the standing leg outlines.
    for(const p of parts){c.save();c.beginPath();trouserCapsule(c,p.a,p.b,p.r-.6,p.end-.6);c.clip();
      const length=Math.hypot(p.b.x-p.a.x,p.b.y-p.a.y),angle=Math.atan2(p.b.y-p.a.y,p.b.x-p.a.x);
      c.translate(p.a.x,p.a.y);c.rotate(angle-Math.PI/2);
      c.drawImage(image,leg.source.side<0?145:216,400,12,110,-p.r,-p.r,p.r*2,length+p.r*2);
      c.strokeStyle='#3e384e';c.globalAlpha=.18;c.lineWidth=5;c.beginPath();c.moveTo(p.r*.55,0);c.lineTo(p.end*.5,length);c.stroke();c.restore();}
    if(sit>0){c.save();c.globalAlpha=sit;c.strokeStyle='#403a52';c.lineWidth=1.8;c.lineCap='round';
      c.beginPath();c.moveTo(leg.knee.x-15,leg.knee.y-12);c.quadraticCurveTo(leg.knee.x,leg.knee.y-3,leg.knee.x+13,leg.knee.y-8);c.stroke();
      c.globalAlpha=sit*.65;c.beginPath();c.moveTo(leg.ankle.x-17,leg.ankle.y-15);c.quadraticCurveTo(leg.ankle.x+2,leg.ankle.y-7,leg.ankle.x+16,leg.ankle.y-12);c.stroke();c.restore();}
  }
  function jacketBacking(c,map){
    const coords=[[116,110],[265,110],[252,191],[235,240],[238,298],[222,337],[198,368],[159,323],[146,299],[123,374],[108,366]];
    const points=coords.map(p=>{const q=map(...p);return[q.x,q.y];});
    c.save();path(c,q=>{q.moveTo(...points[0]);for(const p of points.slice(1))q.lineTo(...p);q.closePath();},'#57516c','#2c2938',2.5);c.restore();
  }
  function jacketArm(c,image,arm){
    const parts=[{a:arm.shoulder,b:arm.elbow,r:20,end:17},{a:arm.elbow,b:arm.wrist,r:17,end:13}];
    c.save();c.strokeStyle='#2c2938';c.lineWidth=2.7;
    for(const p of parts){c.beginPath();trouserCapsule(c,p.a,p.b,p.r,p.end);c.stroke();}
    for(const p of parts){c.beginPath();trouserCapsule(c,p.a,p.b,p.r,p.end);c.fillStyle='#57516c';c.fill();}
    for(const p of parts){c.save();c.beginPath();trouserCapsule(c,p.a,p.b,p.r-.5,p.end-.5);c.clip();
      const length=Math.hypot(p.b.x-p.a.x,p.b.y-p.a.y),angle=Math.atan2(p.b.y-p.a.y,p.b.x-p.a.x);c.translate(p.a.x,p.a.y);c.rotate(angle-Math.PI/2);
      c.drawImage(image,205,195,12,30,-p.r,-p.r,p.r*2,length+p.r+p.end);c.restore();}
    line(c,[[arm.elbow.x+10,arm.elbow.y-10],[arm.elbow.x+4,arm.elbow.y-4],[arm.elbow.x+11,arm.elbow.y-2]],'#403a52',1.7);c.restore();
  }
  function restingHand(c,image,arm){
    c.save();c.translate(arm.wrist.x,arm.wrist.y);c.rotate(arm.handAngle);c.scale(arm.side<0?1:-1,1);c.translate(-95,-349);
    c.drawImage(image,77,340,34,58,77,340,34,58);c.restore();
  }
  function kogoroRig(c,x,y,size,pose={}){
    const image=characterImages.kogoro;if(!image)return;
    const height=size*1.13,map=(px,py)=>window.MotionLogic.kogoroRigPoint(px,py,pose),legs=window.MotionLogic.kogoroLegBones(pose);
    const scale=height/720,footY=Math.max(...legs.map(leg=>leg.ankle.y+(720-leg.source.ankle.y))),footX=legs.reduce((sum,leg)=>sum+leg.ankle.x,0)/legs.length;
    ellipse(c,x+(footX-189)*scale,y+(footY-360)*scale,45,5,'#1d2b3c28',null);
    if(pose.seated){const hipX=legs.reduce((sum,leg)=>sum+leg.hip.x,0)/legs.length;ellipse(c,x+(hipX-189)*scale,y+(legs.reduce((sum,leg)=>sum+leg.hip.y,0)/legs.length+27-360)*scale,45,5,'rgba(71,45,36,'+(.22*pose.seated)+')',null);}
    if(pose.recline){
      ellipse(c,x,343,44,63,'rgba(65,43,35,'+(.10*pose.recline)+')',null);
    }
    c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-189,-360);
      for(const leg of legs){
        const side=leg.source.side;
        trousers(c,image,leg,pose);
        // The original shoes follow the shin joint without stretching.
        rigidLegPart(c,image,leg,q=>legPath(q,side,side<0?670:679,720));
      }
      const arms=window.MotionLogic.kogoroRestArms(pose);
      jacketBacking(c,map);
      mesh(c,image,[77,109,143,171,195,223,250,277,301],[0,45,90,130,210,260,285,335,375,400],map,torsoPath);
      for(const arm of arms){jacketArm(c,image,arm);restingHand(c,image,arm);}
    if(pose.eyeClose>0){c.save();c.globalAlpha=pose.eyeClose;
      const points=coords=>coords.map(p=>{const d=map(...p);return[d.x,d.y];});
      poly(c,points([[160,43],[180,42],[183,51],[177,60],[165,60],[159,53]]),'#ddb98c',null);poly(c,points([[189,43],[207,42],[212,49],[210,58],[197,62],[189,55]]),'#ddb98c',null);
      line(c,points([[161,51],[171,54],[181,50]]),'#3b302a',1.8);line(c,points([[190,51],[201,54],[211,49]]),'#3b302a',1.8);c.restore();}
    c.restore();
  }
  function sofa(c,x,y,width,opts={}){
    c.save();c.translate(x,y);c.scale(width/380,width/380);
    const stroke='#473f42',sink=opts.sink||0;
    if(!opts.front){
      ellipse(c,0,205,206,17,'#1d2b3c35',null);
      round(c,-165,168,18,35,4,'#5b4240',stroke,2);round(c,148,168,18,35,4,'#5b4240',stroke,2);
      round(c,-180,-21,360,188,20,'#a47c65',stroke,3);
      round(c,-165,-5,158,132,13,'#bb9479',stroke,2);round(c,7,-5,158,132,13,'#bb9479',stroke,2);
      line(c,[[-161,-8],[161,-8]],'#d2ad8a',2);
      round(c,-177,144,354,38,8,'#987059',stroke,3);
      round(c,-177,151,354,26+sink,8,'#c49e7b',stroke,2.5);
      path(c,q=>{q.moveTo(-160,120);q.lineTo(160,120);q.lineTo(177,155);q.quadraticCurveTo(0,155+sink*1.5,-177,155);q.closePath();},'#d9b590',stroke,2.5);
      line(c,[[-169,157+sink],[169,157+sink]],'#b88d6e',1.5);
    }else{
      round(c,-195,91,41,91,12,'#ac846b',stroke,3);round(c,154,91,41,91,12,'#ac846b',stroke,3);
      round(c,-199,87,49,29,10,'#d3af8d',stroke,2.5);round(c,150,87,49,29,10,'#d3af8d',stroke,2.5);
    }
    c.restore();
  }
  function bomb(c,x,y,r,t=0){
    c.save();c.translate(x,y);c.scale(r/28,r/28);
    line(c,[[12,-23],[17,-33],[27,-35],[30,-43]],'#8a6746',4);
    round(c,5,-28,15,10,3,'#586376','#263348',2);
    ellipse(c,0,0,27,28,'#303b50','#1b293f',2.5);
    path(c,q=>{q.moveTo(-19,-4);q.bezierCurveTo(-22,-16,-10,-23,-3,-20);},null,'#697991',4);
    const spark=4+Math.sin(t*14)*1.2;
    line(c,[[30-spark,-43],[30+spark,-43]],'#ffc960',2.5);
    line(c,[[30,-43-spark],[30,-43+spark]],'#ff9859',2.5);
    line(c,[[26,-47],[34,-39]],'#ffe9a5',2);
    c.restore();
  }
  function shuriken(c,x,y,r,angle=0) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r/20,r/20);
    poly(c,[[0,-20],[5,-6],[20,0],[6,5],[0,20],[-5,6],[-20,0],[-6,-5]],'#52646b',ink,1.7);
    poly(c,[[0,-20],[0,-3],[20,0],[6,5],[0,0],[-20,0],[-6,-5]],'#9daaae',null);
    ellipse(c,0,0,3.5,3.5,'#f5eddf',ink,1.3);c.restore();
  }
  function dorayaki(c,x,y,r) {
    c.save();c.translate(x,y);c.scale(r/20,r/20);
    ellipse(c,0,4,20,11,'#744631');ellipse(c,0,0,20,11,'#e2a14c');
    path(c,q=>{q.moveTo(-15,-3);q.bezierCurveTo(-10,-11,10,-11,16,-3);},null,'#f4c97e',2);
    ellipse(c,-4,-2,3,1.4,'#ce8840',null);c.restore();
  }
  function cloud(c,x,y,scale=1) {
    c.save();c.translate(x,y);c.scale(scale,scale);
    path(c,q=>{q.moveTo(-42,13);q.bezierCurveTo(-59,11,-56,-10,-38,-11);q.bezierCurveTo(-37,-31,-13,-36,-1,-19);q.bezierCurveTo(11,-37,39,-24,36,-7);q.bezierCurveTo(57,-10,64,16,43,20);q.lineTo(-39,20);q.closePath();},'#fffdf2',null);
    c.restore();
  }
  function copter(c,x,y,r,t=0) {
    c.save();c.translate(x,y);c.scale(r/20,r/20);
    line(c,[[0,0],[0,14]],'#9a7038',3.4);ellipse(c,0,0,3.5,3.5,'#f2c265',ink,1.4);
    const stretch=.48+.52*Math.abs(Math.cos(t*16));
    c.save();c.scale(stretch,1);
    path(c,q=>{q.moveTo(-2,-2);q.bezierCurveTo(-12,-6,-28,-5,-29,-1);q.bezierCurveTo(-29,3,-9,3,-2,1);q.closePath();},'#e9b65c',ink,1.3);
    path(c,q=>{q.moveTo(2,0);q.bezierCurveTo(12,-3,28,-3,29,1);q.bezierCurveTo(29,5,9,6,2,2);q.closePath();},'#e9b65c',ink,1.3);
    c.restore();ellipse(c,0,0,3,3,'#f8d788',ink,1.3);c.restore();
  }
  function cover(c,type,w,h) {
    c.save();c.clearRect(0,0,w,h);
    const colors={naruto:'#efb84c',conan:'#447d8a',dora:'#a5d4d1'};
    c.fillStyle=colors[type]||colors.naruto;c.fillRect(0,0,w,h);
    c.save();c.globalAlpha=.13;c.fillStyle=ink;
    for(let iy=7;iy<h;iy+=13)for(let ix=7;ix<w;ix+=13){c.beginPath();c.arc(ix+(Math.round(iy/13)%2)*6,iy,1.1,0,Math.PI*2);c.fill();}c.restore();
    if(type==='naruto'){
      c.save();c.translate(w*.52,h*.45);c.strokeStyle='#fff0c7';c.lineWidth=w*.025;
      for(let i=0;i<15;i++){let a=i*Math.PI*2/15;c.beginPath();c.moveTo(Math.cos(a)*w*.25,Math.sin(a)*h*.18);c.lineTo(Math.cos(a)*w,Math.sin(a)*h);c.stroke();}c.restore();
      poly(c,[[w*.04,h*.09],[w*.92,h*.04],[w*.97,h*.72],[w*.06,h*.76]],'#fff0c7',ink,w*.01);
      c.save();c.globalAlpha=.12;c.fillStyle='#c68432';for(let i=0;i<7;i++)c.fillRect(w*.1,h*(.13+i*.08),w*.8,h*.004);c.restore();
      naruto(c,w*.51,h*.43,h*.67,{pose:'seal',shadow:false});
      shuriken(c,w*.13,h*.61,w*.09,-.3);shuriken(c,w*.88,h*.2,w*.075,.4);
    }else if(type==='conan'){
      poly(c,[[w*.08,h*.07],[w*.95,h*.12],[w*.89,h*.78],[w*.03,h*.7]],'#dbe5dc',ink,w*.01);
      c.save();c.strokeStyle='rgba(40,35,33,.12)';c.lineWidth=1.5;
      for(let i=0;i<6;i++){c.beginPath();c.moveTo(w*.08,h*(.15+i*.09));c.lineTo(w*.93,h*(.2+i*.09));c.stroke();}c.restore();
      c.save();c.translate(w*.76,h*.25);c.rotate(.2);round(c,-w*.12,-w*.1,w*.24,w*.2,w*.01,'#f8f0d9',ink,w*.007);c.font=`700 ${w*.07}px Georgia,serif`;c.textAlign='center';c.fillStyle='#b9483c';c.fillText('CASE',0,-w*.01);c.font=`${w*.045}px monospace`;c.fillText('0002',0,w*.055);c.restore();
      conan(c,w*.47,h*.45,h*.67,{pose:'aim',shadow:false});
    }else{
      cloud(c,w*.15,h*.25,w*.006);cloud(c,w*.87,h*.46,w*.005);
      poly(c,[[w*.08,h*.1],[w*.94,h*.06],[w*.96,h*.76],[w*.05,h*.72]],'#e8f1dc',ink,w*.01);
      cloud(c,w*.24,h*.22,w*.0045);cloud(c,w*.8,h*.38,w*.005);
      dora(c,w*.5,h*.46,h*.6,{shadow:false,copter:true,t:.4});
      dorayaki(c,w*.16,h*.62,w*.07);dorayaki(c,w*.86,h*.23,w*.06);
    }
    // Paper title strip sits across the original illustration like a book jacket.
    poly(c,[[-w*.02,h*.74],[w*1.03,h*.7],[w*1.02,h*.98],[-w*.02,h*1.02]],'#fbf4e6',ink,w*.012);
    c.textAlign='left';c.fillStyle=ink;
    const titles={naruto:['火影忍者','影分身训练','NINJA TRAINING'],conan:['名侦探柯南','沉睡的小五郎','THE PERFECT SHOT'],dora:['哆啦A梦','竹蜻蜓飞行','A LITTLE SKY ADVENTURE']};
    const tt=titles[type]||titles.naruto;
    c.font=`900 ${w*.115}px "Microsoft YaHei",sans-serif`;c.fillText(tt[0],w*.075,h*.815);
    c.font=`700 ${w*.072}px "Microsoft YaHei",sans-serif`;c.fillText(tt[1],w*.075,h*.89);
    c.font=`700 ${w*.032}px "Segoe UI",sans-serif`;c.fillStyle='#766b5d';c.fillText(tt[2],w*.08,h*.947);
    c.strokeStyle=ink;c.lineWidth=w*.018;c.strokeRect(w*.009,w*.009,w-w*.018,h-w*.018);
    c.restore();
  }
  window.ComicArt={naruto,conan,dora,kogoro,kogoroRig,sofa,bomb,shuriken,dorayaki,cloud,copter,cover,ready,characterSources};
})();
