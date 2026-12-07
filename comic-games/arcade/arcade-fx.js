/* Flash-era interface paint. This module only changes presentation. */
(function(){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  function panel(c,x,y,w,h,r,fill,stroke,lineWidth=2){
    c.save();c.beginPath();c.roundRect(x,y,w,h,3);
    if(fill){const gradient=c.createLinearGradient(0,y,0,y+h),colors=fill==='#4b9f9b'?['#dce8f4','#b9cfe0','#9fbcd3','#c6d9e8']:['#456f97','#355c84','#294d74','#325b83'];gradient.addColorStop(0,colors[0]);gradient.addColorStop(.12,colors[1]);gradient.addColorStop(.55,colors[2]);gradient.addColorStop(1,colors[3]);c.fillStyle=gradient;c.fill();}
    if(stroke){c.strokeStyle='#c4d3e1';c.lineWidth=Math.max(1.5,lineWidth);c.stroke();c.strokeStyle='#edf4fa88';c.lineWidth=1;c.strokeRect(x+3,y+3,w-6,h-6);}
    if(false&&w>200&&h>36){c.strokeStyle='#ffe3a1';c.lineWidth=2;for(const a of [0,1]){const sx=a?x+w-8:x+8,dir=a?-1:1;c.beginPath();c.moveTo(sx,y+15);c.lineTo(sx,y+7);c.lineTo(sx+dir*10,y+7);c.stroke();}}
    c.restore();
  }
  function text(c,s,x,y,size,color,align,weight){
    c.save();c.font=`${weight} ${size}px "Microsoft YaHei",sans-serif`;c.textAlign=align;c.textBaseline='middle';
    c.fillStyle=['#21344f','#60728b','#6d7b72','#617f7e','#77736b','#526983'].includes(color)?(color==='#21344f'?'#edf4fc':'#d5deeb'):color;
    c.shadowColor='#07101d';c.shadowBlur=0;c.shadowOffsetY=0;
    if(size>=26){c.strokeStyle='#29496b';c.lineWidth=2;c.lineJoin='round';c.strokeText(s,x,y);}
    c.fillText(s,x,y);c.restore();
  }
  function burst(c,x,y,size,color){
    c.save();c.translate(x,y);c.shadowColor='#8fb9df';c.shadowBlur=reduced?0:17;c.beginPath();
    for(let i=0;i<24;i++){const a=Math.PI*i/12,r=i%2?size*.51:size;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
    c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#e3f1ff';c.lineWidth=3;c.stroke();c.shadowBlur=0;
    c.beginPath();c.arc(0,0,size*.88,0,Math.PI*2);c.strokeStyle='#b1d2efaa';c.lineWidth=2;c.stroke();
    for(let i=0;i<8;i++){const a=Math.PI*i/4;c.beginPath();c.moveTo(Math.cos(a)*size*1.13,Math.sin(a)*size*1.13);c.lineTo(Math.cos(a)*size*1.32,Math.sin(a)*size*1.32);c.stroke();}c.restore();
  }
  function reticle(c,g){
    const {x,y}=g.aim,locked=g.lock!==null,color=locked?'#8bffe1':'#b7d7f5';
    c.save();c.translate(x,y);c.strokeStyle='#102538';c.lineWidth=6;c.beginPath();c.arc(0,0,30,0,Math.PI*2);c.stroke();
    c.strokeStyle=color;c.lineWidth=2;c.shadowColor=color;c.shadowBlur=reduced?0:7;c.beginPath();c.arc(0,0,30,0,Math.PI*2);c.stroke();
    c.save();c.rotate(reduced?0:g.visualTime*.5);c.setLineDash([15,8]);c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(0,0,43,0,Math.PI*2);c.stroke();c.restore();
    c.lineWidth=4;c.beginPath();c.arc(0,0,37,-Math.PI/2,-Math.PI/2+Math.PI*2*g.lockRatio);c.stroke();
    c.shadowBlur=0;for(const [a,b]of [[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.moveTo(a*19,b*32);c.lineTo(a*32,b*32);c.lineTo(a*32,b*19);c.stroke();}
    c.fillStyle=color;c.fillRect(-2,-2,4,4);c.restore();
    if(locked)text(c,g.id==='naruto'?(g.mode==='camera'?'轻压手 · 投掷':'单击 · 投掷'):'已锁定',x,y+64,15,color,'center',700);
  }
  window.ArcadeFX={panel,text,burst,reticle};
})();
