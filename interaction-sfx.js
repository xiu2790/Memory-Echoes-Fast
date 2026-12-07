// Shared by the bundled desktop and the two standalone street games.
(() => {
  const cues = {
    click: [['square', 0, .055, 520, 330, .025]],
    open: [['sine', 0, .22, 330, 490, .085], ['sine', .11, .28, 660, 760, .05]],
    close: [['sine', 0, .18, 480, 300, .065]],
    boot: [['triangle', 0, .28, 230, 490, .07], ['sine', .18, .42, 620, 830, .06]],
    impact: [['sine', 0, .18, 120, 49, .15], ['noise', 0, .075, 1100, 420, .11]],
    chairFall: [['triangle',0,.09,455,610,.09], ['square',.053,.07,720,510,.046]],
    chairLand: [['noise',0,.060,1250,610,.29], ['sine',0,.16,138,90,.25], ['triangle',.009,.10,325,280,.13], ['noise',.049,.057,980,490,.16], ['triangle',.055,.09,240,173,.10]],
    textSplit: [['square',0,.036,850,1120,.068], ['triangle',.026,.046,1240,920,.093]],
    zipper: [['noise',0,.12,2600,1450,.20], ['square', .014,.035,680,520,.038], ['square',.059,.036,590,460,.04]],
    zipperClose: [['noise',0,.19,1550,3200,.22], ['triangle',.14,.09,810,475,.11]],
    sleeve: [['noise',0,.28,4700,1640,.19], ['noise',.23,.095,2100,920,.13]],
    lift: [['noise',0,.19,740,1680,.17], ['sine',.02,.17,180,296,.047]],
    land: [['noise',0,.115,850,340,.15], ['sine',0,.12,130,68,.079]],
    page: [['noise', 0,.24,3400,1700,.19], ['noise',.24,.13,2100,800,.12]],
    code: [['square',0,.043,930,690,.043], ['triangle',.028,.055,1380,1210,.08], ['square',.088,.032,1700,1500,.032]],
    rail: [['noise',0,.28,630,480,.19], ['triangle',.22,.13,190,105,.078]],
    key: [['noise',0,.031,2700,1300,.20], ['triangle',.024,.064,410,175,.09]],
    metal: [['triangle',0,.095,1150,690,.11], ['sine',.019,.20,2050,1740,.09]],
    rubber: [['triangle',0,.13,210,90,.13], ['noise',.027,.055,710,390,.09]],
    rubberSqueak: [['triangle',0,.11,680,380,.17], ['sine',.064,.12,490,210,.16], ['noise',.02,.12,1330,530,.075]],
    wood: [['triangle',0,.13,320,104,.15], ['noise',0,.071,1200,620,.12]],
    leaves: [['noise',0,.095,3650,1800,.17], ['noise',.065,.17,3000,850,.13]],
    crockery: [['triangle',0,.14,870,440,.095], ['sine',.045,.20,2030,1720,.11], ['noise',0,.085,1800,780,.09]],
    paper: [['noise', 0, .12, 1700, 700, .15], ['noise', .085, .16, 2900, 1250, .095]],
    glass: [['sine', 0, .19, 1900, 1860, .08], ['sine', .044, .11, 2400, 2300, .038]],
    coin: [['triangle', 0, .09, 920, 1090, .075], ['sine', .045, .19, 1670, 1710, .085]],
    water: [['noise', 0, .85, 2800, 950, .15], ['sine', .23, .09, 430, 760, .038], ['sine', .49, .12, 360, 560, .04]],
    wipe: [['noise', 0, .23, 960, 560, .12]],
    turn: [['noise', 0, .24, 530, 210, .13], ['sine', .13, .09, 225, 155, .06]],
    wrapper: [['noise', 0, .09, 3600, 1900, .18], ['noise', .08, .13, 4200, 1700, .16]],
    crunch: [['noise', 0, .06, 2400, 900, .19], ['noise', .058, .08, 1500, 540, .12]],
    power: [['triangle', 0, .15, 520, 620, .07], ['triangle', .08, .16, 660, 870, .07], ['sine', .17, .25, 970, 1120, .07]],
    collect: [['noise', 0, .12, 1700, 620, .1], ['sine', .04, .17, 625, 880, .075]],
    engine: [['triangle', 0, .34, 58, 143, .08], ['noise', .05, .28, 350, 720, .08]],
    motor: [['noise',0,.15,1750,950,.22], ['triangle',0,1.48,128,248,.26], ['noise',.04,1.42,630,1420,.26], ['triangle',.12,1.31,257,493,.105]],
    arcadeWarp: [['square',0,.11,480,650,.08], ['triangle',.09,.21,670,1450,.14], ['noise',.20,.43,900,2800,.16], ['triangle',.38,.28,1290,620,.105]],
    charge: [['triangle',0,.22,180,245,.135], ['square',.03,.15,365,465,.045]],
    separate: [['noise',0,.065,1300,710,.18], ['triangle',.008,.07,540,285,.095], ['noise',.088,.052,1800,950,.12]],
    assemble: [['noise',0,.061,920,525,.19], ['triangle',.012,.10,370,220,.135]],
    looseMetal: [['noise',0,.039,2100,830,.13], ['triangle',.011,.115,1820,1310,.095]],
    looseWood: [['noise',0,.054,1130,610,.13], ['sine',.006,.11,245,165,.125]],
    archiveLoad: [['square',0,.08,510,515,.055], ['triangle',.075,.18,670,880,.105]],
    archiveReady: [['triangle',0,.13,690,780,.08], ['sine',.09,.28,980,1100,.11]],
    type: [['noise',0,.026,2350,1200,.085], ['triangle',.006,.024,430,240,.038]],
  };
  let audio;
  let noise;
  let master;
  let music;
  let mapMusic;
  let archiveMusic;
  let archiveActive=false;
  let archiveTrack,archiveBuffer,archiveDecode,archiveStopTimer;
  let archiveVolume=.68;
  let streetActive=false;
  let streetTrack,streetDecode,streetMusic;
  let mapActive=false;
  let musicStarted = false;
  let discPlaying = false;

  function unlock() {
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!audio) {
        audio = new Context();
        audio.addEventListener('statechange',announceMusic);
        master = audio.createDynamicsCompressor();
        master.connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      if (musicRequested) startMusic();
      if (archiveActive) startArchive();
      if (streetActive) startStreet();
    } catch {}
  }

  function play(cue, strength=1, pitchScale=1) {
    if (!audio || !cues[cue]) return;
    const archiveMix=archiveActive||cue==='archiveLoad'||cue==='archiveReady' ? .54 : 1;
    const now = audio.currentTime;
    for (const [type, delay, duration, from, to, volume] of cues[cue]) {
      const start = now + delay;
      const end = start + duration;
      const envelope = audio.createGain();
      const source = type === 'noise' ? audio.createBufferSource() : audio.createOscillator();
      let filter;
      if (type === 'noise') {
        source.buffer = noise;
        filter = audio.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = .8;
        source.connect(filter);
      } else {
        source.type = type;
      }
      const pitch = (filter || source).frequency;
      pitch.setValueAtTime(from*pitchScale, start);
      pitch.exponentialRampToValueAtTime(to*pitchScale, end);
      (filter || source).connect(envelope);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.linearRampToValueAtTime(Math.max(.001,volume * 1.55 * strength * archiveMix), start + Math.min(.014, duration / 4));
      envelope.gain.exponentialRampToValueAtTime(.001, end);
      envelope.connect(master);
      source.start(start);
      source.stop(end);
      source.onended = () => {source.disconnect();filter?.disconnect();envelope.disconnect();};
    }
  }

  function fadeMusic() {
    const archiveAudible=archiveActive&&!!archiveMusic;
    music?.gain.setTargetAtTime(discPlaying||mapActive||archiveAudible||(streetActive&&streetMusic) ? 0 : .58,audio.currentTime,discPlaying||mapActive ? .17 : .53);
    mapMusic?.gain.setTargetAtTime(discPlaying||!mapActive ? 0 : .67,audio.currentTime,.19);
    archiveMusic?.gain.gain.setTargetAtTime(discPlaying||mapActive||!archiveActive ? 0 : archiveVolume,audio.currentTime,archiveAudible&&!discPlaying&&!mapActive?.70:.53);
    streetMusic?.gain.setTargetAtTime(streetActive ? .74 : 0,audio.currentTime,.43);
  }

  async function startStreet() {
    if(!audio||streetMusic||!streetTrack)return;
    try {
      streetDecode??=audio.decodeAudioData(Uint8Array.from(atob(streetTrack.split(',')[1]),c=>c.charCodeAt(0)).buffer);
      const buffer=await streetDecode;
      if(!streetActive||streetMusic)return;
      const source=audio.createBufferSource();
      streetMusic=audio.createGain();
      streetMusic.gain.value=0;
      source.buffer=buffer;
      source.loop=true;
      source.connect(streetMusic);
      streetMusic.connect(master);
      source.start();
      fadeMusic();
    } catch(error) {
      console.warn('Old street ambience could not be decoded.',error);
    }
  }

  async function startArchive() {
    if (!audio||!archiveTrack||archiveMusic) return;
    try {
      if(!archiveBuffer){
        archiveDecode??=audio.decodeAudioData(Uint8Array.from(atob(archiveTrack.split(',')[1]),c=>c.charCodeAt(0)).buffer);
        archiveBuffer=await archiveDecode;
        const data=archiveBuffer.getChannelData(0);
        let power=0,count=0;
        for(let i=0;i<data.length;i+=64){power+=data[i]*data[i];count++;}
        archiveVolume=Math.min(1.35,.22/Math.max(.10,Math.sqrt(power/count)));
      }
      if(!archiveActive||archiveMusic)return;
      const source=audio.createBufferSource();
      const gain=audio.createGain();
      source.buffer=archiveBuffer;
      source.loop=true;
      gain.gain.value=0;
      source.connect(gain);
      gain.connect(master);
      source.start();
      archiveMusic={source,gain};
      fadeMusic();
    } catch (error) {
      console.warn('Memory archive audio could not be decoded.',error);
    }
  }

  function createDriveSound() {
    let oscillators, gain, lastLevel=-1;
    return {
      update(speed) {
        if(!audio||audio.state!=='running')return;
        const level=Math.round(Math.min(1,Math.max(0,(speed-.12)/14))*32)/32;
        if(level===lastLevel||(!oscillators&&!level))return;
        lastLevel=level;
        const now=audio.currentTime;
        if(!oscillators){
          gain=audio.createGain();
          gain.gain.value=0;
          gain.connect(master);
          oscillators=[['sine',1],['triangle',.28]].map(([type,volume])=>{
            const voice=audio.createOscillator();
            const mix=audio.createGain();
            voice.type=type;
            mix.gain.value=volume;
            voice.connect(mix);
            mix.connect(gain);
            voice.onended=()=>{voice.disconnect();mix.disconnect();};
            voice.start();
            return voice;
          });
        }
        const rpm=104+level*92;
        oscillators[0].frequency.setTargetAtTime(rpm,now,.065);
        oscillators[1].frequency.setTargetAtTime(rpm*1.99,now,.065);
        gain.gain.setTargetAtTime(level ? .037+level*.070 : 0,now,.085);
      },
      dispose() {
        if(!oscillators)return;
        const now=audio.currentTime;
        gain.gain.setTargetAtTime(0,now,.025);
        oscillators.forEach(voice=>voice.stop(now+.12));
        oscillators[0].addEventListener('ended',()=>gain.disconnect(),{once:true});
      },
    };
  }

  function createAssemblySound() {
    let previous=0, source, filter, gain, lastLevel=0;
    return {
      update(position,dt) {
        const delta=position-previous;
        previous=position;
        if(!audio||audio.state!=='running')return;
        const speed=dt>0?Math.abs(delta)/dt:0;
        const level=speed>.045?Math.round(Math.min(1,speed/1.7)*24)/24:0;
        if(level===lastLevel)return;
        lastLevel=level;
        const now=audio.currentTime;
        if(!source){
          source=audio.createBufferSource();
          filter=audio.createBiquadFilter();
          gain=audio.createGain();
          source.buffer=noise;
          source.loop=true;
          filter.type='bandpass';
          filter.frequency.value=620;
          filter.Q.value=.63;
          gain.gain.value=0;
          source.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          source.start();
        }
        gain.gain.setTargetAtTime(level*.16,now,level ? .07 : .11);
      },
      dispose() {
        if(!source)return;
        const now=audio.currentTime;
        gain.gain.setTargetAtTime(0,now,.02);
        source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
        source.stop(now+.12);
      },
    };
  }

  let musicRequested = false;
  function announceMusic() {
    window.dispatchEvent(new Event('desk-background-audio-change'));
  }
  function startMusic() {
    if (musicStarted || !audio) return;
    music=makeLoop(false);
    musicStarted = true;
    fadeMusic();
    announceMusic();
  }

  function makeLoop(arcade) {
    const beat = arcade ? .34 : .62;
    const loopDuration = beat * 32;
    const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * loopDuration), audio.sampleRate);
    const samples = buffer.getChannelData(0);
    const chords = [[48,55,59,62,64],[45,52,55,60,64],[41,48,52,57,60],[43,50,55,57,62]];
    function note(pitch, at, length, level, bright=false) {
      const radians = Math.PI * 2 * 440 * 2 ** ((pitch - 69) / 12);
      const offset = Math.round(at * audio.sampleRate);
      for (let i=0;i<Math.round(length * audio.sampleRate);i++) {
        const t = i / audio.sampleRate;
        const shape = Math.min(1,t/.035) * Math.min(1,(length-t)/.18) * Math.exp(-2*t/length);
        const wave=Math.sin(radians*t)+(bright?.32:.21)*Math.sin((bright?3:2)*radians*t)+(bright?.16:.06)*Math.sin((bright?5:3.01)*radians*t);
        samples[(offset+i)%samples.length] += level * shape * wave;
      }
    }
    if(arcade){
      const leads=[[72,76,79,76,74,72],[69,72,76,79,76,72],[77,76,72,69,72,74],[71,74,79,77,74,71]];
      chords.forEach(([bass,...tones],i)=>{
        const at=i*8*beat;
        leads[i].forEach((pitch,j)=>note(pitch,at+[0,1,2,3.5,5,6][j]*beat,.68*beat,.145,true));
        for(let j=0;j<8;j++){
          note(j%2?bass+12:bass,at+j*beat,.50*beat,.14);
          note(tones[j%4],at+(j+.5)*beat,.37*beat,.07,true);
        }
      });
    }else chords.forEach(([bass,...tones],i)=>{
      const at=i*8*beat;
      note(bass,at,3.8*beat,.14);
      note(bass+12,at+4*beat,2.7*beat,.062);
      [0,2,1,3,1,2].forEach((tone,j)=>note(tones[tone]+(j===3?12:0),at+[0,1.5,2.5,4,5.5,6.5][j]*beat,2.6*beat,.085));
    });
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(master);
    source.start();
    return gain;
  }

  for (const event of ['pointerdown', 'keydown', 'click']) {
    window.addEventListener(event, unlock, {capture: true, passive: true});
  }
  window.interactionSfx = play;
  window.createDeskDriveSound = createDriveSound;
  window.createDeskAssemblySound = createAssemblySound;
  window.deskBackgroundMusic = {
    start() {
      musicRequested = true;
      unlock();
    },
    get audible() {return audio?.state==='running'&&musicStarted;},
    setMapActive(active) {
      mapActive=active;
      if(active&&audio&&!mapMusic)mapMusic=makeLoop(true);
      fadeMusic();
    },
    setArchiveTrack(track) {archiveTrack=track;},
    setStreetTrack(track) {streetTrack=track;},
    setStreetActive(active) {
      if(streetActive===active)return;
      streetActive=active;
      if(active)startStreet();
      fadeMusic();
    },
    setArchiveActive(active) {
      if(active===archiveActive)return;
      archiveActive=active;
      clearTimeout(archiveStopTimer);
      if(active)startArchive();
      else if(archiveMusic)archiveStopTimer=setTimeout(()=>{
        if(archiveActive||!archiveMusic)return;
        archiveMusic.source.stop();
        archiveMusic.source.disconnect();
        archiveMusic.gain.disconnect();
        archiveMusic=null;
      },2800);
      fadeMusic();
    },
    setDiscPlaying(playing) {
      if (discPlaying===playing) return;
      discPlaying=playing;
      fadeMusic();
    },
  };
})();
