/* Shared anime scenery, covers and readable in-scene framing. */
(function(){
  const sources={naruto:'assets/scenes/training.png',conan:'assets/scenes/office.jpg',dora:'assets/scenes/sky.jpg'},images={};
  const priorReady=ComicArt.ready;
  const loaded=Object.entries(sources).map(([id,src])=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{images[id]=image;resolve();};image.onerror=()=>reject(Error('场景素材加载失败：'+id));image.src=src;}));
  ComicArt.ready=Promise.all([priorReady,...loaded]);
  function background(c,id,w,h,t=0,cover=false){
    const image=images[id];c.fillStyle='#d9e9f5';c.fillRect(0,0,w,h);if(!image)return;
    c.save();
    if(id==='naruto'||id==='conan'){
      const split=Math.round(image.height*(id==='naruto'?.695:.59)),horizon=Math.round(h*(id==='naruto'?.46:.48));
      c.drawImage(image,0,0,image.width,split,0,0,w,horizon);
      c.drawImage(image,0,split-1,image.width,image.height-split+1,0,horizon-1,w,h-horizon+1);
    }else{
      const scale=Math.max(w/image.width,h/image.height)*1.025,iw=image.width*scale,ih=image.height*scale;
      c.drawImage(image,(w-iw)/2+Math.sin(t*.12)*w*.007,(h-ih)/2,iw,ih);
    }
    const shade=c.createLinearGradient(0,h*.7,0,h);shade.addColorStop(0,'#132d4b00');shade.addColorStop(1,cover?'#132d4b88':'#132d4b66');c.fillStyle=shade;c.fillRect(0,h*.7,w,h*.3);
    c.restore();
  }
  function cover(c,id,w,h){
    c.save();c.clearRect(0,0,w,h);background(c,id,w,h,0,true);
    c.fillStyle='#132d4b15';c.fillRect(0,0,w,h);
    const draw={naruto:ComicArt.naruto,conan:ComicArt.conan,dora:ComicArt.dora}[id];
    draw(c,w*.5,h*.43,h*(id==='dora'?.59:.68),{shadow:false,t:0});
    const band=c.createLinearGradient(0,h*.62,0,h);band.addColorStop(0,'#10294c00');band.addColorStop(.38,'#10294ce8');band.addColorStop(1,'#10294c');c.fillStyle=band;c.fillRect(0,h*.62,w,h*.38);
    const titles={naruto:['火影忍者','影分身训练','NINJA TRAINING'],conan:['名侦探柯南','沉睡的小五郎','DETECTIVE MOMENT'],dora:['哆啦A梦','竹蜻蜓飞行','SKY ADVENTURE']}[id];
    c.textAlign='left';c.fillStyle='#f0f6ff';c.shadowColor='#1d1421';c.shadowOffsetY=1;c.shadowBlur=0;c.font='700 '+w*.075+'px Tahoma,Microsoft YaHei,sans-serif';c.fillText(titles[0],w*.075,h*.80);
    c.font='700 '+w*.048+'px Microsoft YaHei,sans-serif';c.fillStyle='#d5e6f6';c.fillText(titles[1],w*.075,h*.92);
    c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#c6d2df';c.lineWidth=w*.008;c.strokeRect(w*.006,w*.006,w-w*.012,h-w*.012);c.restore();
  }
  ComicArt.background=background;ComicArt.cover=cover;ComicArt.sceneSources=sources;
})();
