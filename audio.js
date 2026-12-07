// Procedural audio (no sample files). Same synth code runs live (WebAudio) and offline (for preview video audio).
var Audio_=(function(){
  var ctx=null,master=null,verb=null,noiseBuf=null,live=false,log=[];
  function mkNoise(c,secs){var b=c.createBuffer(1,Math.floor(c.sampleRate*secs),c.sampleRate),d=b.getChannelData(0);var s=12345;for(var i=0;i<d.length;i++){s=(s*1103515245+12345)&0x7fffffff;d[i]=(s/0x3fffffff)-1}return b}
  function mkVerb(c){var len=Math.floor(c.sampleRate*1.4),b=c.createBuffer(2,len,c.sampleRate);for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch),s=777+ch*31;for(var i=0;i<len;i++){s=(s*1103515245+12345)&0x7fffffff;d[i]=((s/0x3fffffff)-1)*Math.pow(1-i/len,3.2)}}var cv=c.createConvolver();cv.buffer=b;return cv}
  function setup(c){var m=c.createGain();m.gain.value=.9;var comp=c.createDynamicsCompressor();m.connect(comp);comp.connect(c.destination);var v=mkVerb(c);var vg=c.createGain();vg.gain.value=.35;v.connect(vg);vg.connect(m);return {c:c,master:m,verb:v,noise:mkNoise(c,2)}}
  function env(g,t,a,d,peak){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
  function noiseSrc(E,t,dur,off){var s=E.c.createBufferSource();s.buffer=E.noise;s.loop=true;s.start(t,off||0);s.stop(t+dur);return s}
  function route(E,node,pan,wet){var out=node;if(E.c.createStereoPanner){var p=E.c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan||0));node.connect(p);out=p}out.connect(E.master);if(wet){var w=E.c.createGain();w.gain.value=wet;out.connect(w);w.connect(E.verb)}}
  var synth={
    buy:function(E,t,p){var c=E.c;[0,.07].forEach(function(d,i){var o=c.createOscillator();o.type='triangle';o.frequency.value=i?1568:1175;var g=c.createGain();env(g,t+d,.004,.18,.35);o.connect(g);route(E,g,0,.2);o.start(t+d);o.stop(t+d+.25)})},
    heal:function(E,t,p){var c=E.c;[0,.12,.24].forEach(function(d,i){var o=c.createOscillator();o.type='sine';o.frequency.value=[523,659,784][i];var g=c.createGain();env(g,t+d,.01,.35,.3);o.connect(g);route(E,g,0,.4);o.start(t+d);o.stop(t+d+.45)})},
    pin:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.12,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=3000;var g=c.createGain();env(g,t,.001,.07,.5);n.connect(hp);hp.connect(g);route(E,g,.2,.2);var o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(900,t+.05);o.frequency.exponentialRampToValueAtTime(400,t+.1);var g2=c.createGain();env(g2,t+.05,.002,.06,.15);o.connect(g2);route(E,g2,.2,0);o.start(t+.05);o.stop(t+.14)},
    boom:function(E,t,p){var c=E.c,v=p.vol||1;
      var n=noiseSrc(E,t,1.6,Math.random()*1.2),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(2400,t);lp.frequency.exponentialRampToValueAtTime(110,t+1.3);var g=c.createGain();env(g,t,.004,1.3,1.5*v);n.connect(lp);lp.connect(g);route(E,g,p.pan||0,1.1);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(96,t);o.frequency.exponentialRampToValueAtTime(22,t+.9);var g2=c.createGain();env(g2,t,.006,1.0,1.6*v);o.connect(g2);route(E,g2,0,.4);o.start(t);o.stop(t+1.1);
      var n2=noiseSrc(E,t,.25,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;var g3=c.createGain();env(g3,t,.001,.12,.9*v);n2.connect(hp);hp.connect(g3);route(E,g3,p.pan||0,.3)},
    shot:function(E,t,p){var c=E.c;
      var n=noiseSrc(E,t,.5,Math.random()*1.5),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(2600,t);bp.frequency.exponentialRampToValueAtTime(500,t+.25);bp.Q.value=.7;var g=c.createGain();env(g,t,.002,.28,1.1);n.connect(bp);bp.connect(g);route(E,g,0,.9);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(38,t+.22);var g2=c.createGain();env(g2,t,.002,.3,1.0);o.connect(g2);route(E,g2,0,.2);o.start(t);o.stop(t+.4);
      var n2=noiseSrc(E,t,.12,.3),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=3500;var g3=c.createGain();env(g3,t,.001,.06,.5);n2.connect(hp);hp.connect(g3);route(E,g3,0,.5);
      var tc=t+.3,nc=noiseSrc(E,tc,.05,Math.random()*2),cb=c.createBiquadFilter();cb.type='bandpass';cb.frequency.value=5200;cb.Q.value=9;var cg=c.createGain();env(cg,tc,.001,.05,.2);nc.connect(cb);cb.connect(cg);route(E,cg,.25,.4)},
    reload:function(E,t,p){var c=E.c;[0.25,0.75,1.45,1.85].forEach(function(dt,i){var n=noiseSrc(E,t+dt,.12,i*.3),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=i%2?2400:1500;bp.Q.value=6;var g=c.createGain();env(g,t+dt,.002,.07,.6);n.connect(bp);bp.connect(g);route(E,g,0.1,.15);
      var o=c.createOscillator();o.type='square';o.frequency.value=i%2?820:520;var g2=c.createGain();env(g2,t+dt,.001,.03,.12);o.connect(g2);route(E,g2,.1,.1);o.start(t+dt);o.stop(t+dt+.06)})},
    hit:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.25,Math.random()),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=p.head?1800:700;var g=c.createGain();env(g,t,.002,.14,p.head?.9:.7);n.connect(lp);lp.connect(g);route(E,g,p.pan||0,.3);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(p.head?220:110,t);o.frequency.exponentialRampToValueAtTime(50,t+.12);var g2=c.createGain();env(g2,t,.002,.15,.6);o.connect(g2);route(E,g2,p.pan||0,.1);o.start(t);o.stop(t+.25);
      if(p.head){var n3=noiseSrc(E,t,.09,Math.random()*2),hp2=c.createBiquadFilter();hp2.type='highpass';hp2.frequency.value=2200;var g4=c.createGain();env(g4,t,.001,.05,.85);n3.connect(hp2);hp2.connect(g4);route(E,g4,p.pan||0,.15)}},
    groan:function(E,t,p){var c=E.c,dur=p.dead?1.4:.9,f0=(p.f||85);var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0*1.25,t);o.frequency.linearRampToValueAtTime(f0*(p.dead?.6:.85),t+dur);
      var lfo=c.createOscillator();lfo.frequency.value=6;var lg=c.createGain();lg.gain.value=f0*.05;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t);lfo.stop(t+dur);
      var f1=c.createBiquadFilter();f1.type='bandpass';f1.frequency.setValueAtTime(450,t);f1.frequency.linearRampToValueAtTime(700,t+dur*.5);f1.Q.value=4;
      var f2=c.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1100;f2.Q.value=5;
      var g=c.createGain();var vol=(p.vol||.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+dur*.25);g.gain.linearRampToValueAtTime(vol*.6,t+dur*.7);g.gain.linearRampToValueAtTime(0,t+dur);
      var n=noiseSrc(E,t,dur,Math.random()),ng=c.createGain();ng.gain.value=.5;n.connect(ng);ng.connect(f1);o.connect(f1);o.connect(f2);f1.connect(g);var f2g=c.createGain();f2g.gain.value=.4;f2.connect(f2g);f2g.connect(g);route(E,g,p.pan||0,.35);o.start(t);o.stop(t+dur)},
    imp:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.1,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(1900,t);bp.frequency.exponentialRampToValueAtTime(700,t+.09);bp.Q.value=1.6;var g=c.createGain();env(g,t,.001,.08,(p.vol||.5)*.8);n.connect(bp);bp.connect(g);route(E,g,p.pan||0,.25);var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(60,t+.1);var g2=c.createGain();env(g2,t,.002,.1,(p.vol||.5)*.5);o.connect(g2);route(E,g2,p.pan||0,.1);o.start(t);o.stop(t+.2)},
    snarl:function(E,t,p){var c=E.c,f0=p.big?70:120,dur=p.big?.3:.18;var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0*1.35,t);o.frequency.exponentialRampToValueAtTime(f0*.8,t+dur);var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=p.big?420:820;bp.Q.value=3;var g=c.createGain();env(g,t,.012,dur,(p.big?.75:.5)*(p.vol||.6));o.connect(bp);bp.connect(g);route(E,g,p.pan||0,.18);o.start(t);o.stop(t+dur+.06);var n=noiseSrc(E,t,dur,Math.random()),hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=1400;var g2=c.createGain();env(g2,t,.008,dur*.7,.18);n.connect(hp);hp.connect(g2);route(E,g2,p.pan||0,.1)},
    pulse:function(E,t,p){var c=E.c,v=(p.vol||.5);
      var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(760,t+.44);var g=c.createGain();env(g,t,.04,.5,v*.5);o.connect(g);route(E,g,p.pan||0,.55);o.start(t);o.stop(t+.62);
      var n=noiseSrc(E,t,.5,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(850,t);bp.frequency.exponentialRampToValueAtTime(2700,t+.42);bp.Q.value=2.2;var g2=c.createGain();env(g2,t,.02,.45,v*.26);n.connect(bp);bp.connect(g2);route(E,g2,p.pan||0,.65)},
    hb:function(E,t,p){var c=E.c;[0,.19].forEach(function(d,i){var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(i?44:52,t+d);o.frequency.exponentialRampToValueAtTime(i?30:34,t+d+.17);var g=c.createGain();env(g,t+d,.008,.17,i?.55:.85);o.connect(g);route(E,g,0,.08);o.start(t+d);o.stop(t+d+.3)})},
    whiff:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,.3,Math.random()),bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=2.2;bp.frequency.setValueAtTime(1500,t);bp.frequency.exponentialRampToValueAtTime(300,t+.27);var g=c.createGain();env(g,t,.02,.22,(p.vol||.4)*.8);n.connect(bp);bp.connect(g);route(E,g,p.pan||0,.2)},
    sting:function(E,t,p){var c=E.c;[0,.055].forEach(function(d,i){var o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(i?84:56,t+d);o.frequency.exponentialRampToValueAtTime(i?60:40,t+d+.85);var g=c.createGain();env(g,t+d,.05,1.4,.2);var lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=560;o.connect(lp);lp.connect(g);route(E,g,0,.55);o.start(t+d);o.stop(t+d+1.7)})},
    hurt:function(E,t,p){var c=E.c;var o=c.createOscillator();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);var g=c.createGain();env(g,t,.005,.35,.9);o.connect(g);route(E,g,0,.1);o.start(t);o.stop(t+.5);
      var n=noiseSrc(E,t,.2,1),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;var g2=c.createGain();env(g2,t,.002,.15,.6);n.connect(lp);lp.connect(g2);route(E,g2,0,.1)},
    ambience:function(E,t,p){var c=E.c;var n=noiseSrc(E,t,p.dur,0.5),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;var g=c.createGain();g.gain.value=.12;n.connect(lp);lp.connect(g);
      var lfo=c.createOscillator();lfo.frequency.value=.13;var lg=c.createGain();lg.gain.value=.07;lfo.connect(lg);lg.connect(g.gain);lfo.start(t);lfo.stop(t+p.dur);g.connect(E.master);
      var n2=noiseSrc(E,t,p.dur,1.1),bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800;bp.Q.value=.5;var g2=c.createGain();g2.gain.value=.012;n2.connect(bp);bp.connect(g2);g2.connect(E.master);
      var fl=c.createOscillator();fl.type='sawtooth';fl.frequency.value=50;var fg=c.createGain();fg.gain.value=.012;fl.connect(fg);fg.connect(E.master);fl.start(t);fl.stop(t+p.dur);
      var rn3=noiseSrc(E,t,p.dur,0.2),hp3=c.createBiquadFilter();hp3.type='bandpass';hp3.frequency.value=4200;hp3.Q.value=.35;var rg3=c.createGain();rg3.gain.value=.02;rn3.connect(hp3);hp3.connect(rg3);rg3.connect(E.master);
      var rlfo=c.createOscillator();rlfo.frequency.value=.21;var rlg=c.createGain();rlg.gain.value=.008;rlfo.connect(rlg);rlg.connect(rg3.gain);rlfo.start(t);rlfo.stop(t+p.dur);
      for(var mt=t+4+Math.random()*3;mt<t+p.dur;mt+=7+Math.random()*6){try{synth.groan(E,mt,{pan:Math.random()*1.6-.8,vol:.1+Math.random()*.12,f:55+Math.random()*45})}catch(e){}}}
  };
  var E=null;
  function now(){return (typeof T!=='undefined')?T:0}
  function panOf(pos){return pos?Math.max(-1,Math.min(1,pos.x/8)):0}
  function volOf(pos){if(!pos)return .5;var d=Math.hypot(pos.x,pos.z);return Math.max(.08,Math.min(.9,1.8/(1+d*.35)))}
  function emit(type,p){
    if(typeof CAP!=='undefined'&&CAP){log.push({t:now(),type:type,p:p||{}});return}
    if(!E)return;try{if(!sample(type,p||{}))synth[type](E,E.c.currentTime+.005,p||{})}catch(e){}}
  var SB={},SN={shot:['shot_sks'],shotsg:['shot_sg'],reload:['reload1'],reload2:['reload2'],step:[1,2,3,4,5,6].map(function(i){return 'step'+i}),breath:['breath'],hit:[1,2,3,4,5,6].map(function(i){return 'hit'+i}),street:['street'],hurt:['hurt1','hurt2','hurt3','hurt4'],groan:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16].map(function(i){return 'growl'+i})};
  function sload(){if(!E||sload.d)return;sload.d=1;[].concat(SN.shot,SN.shotsg,SN.groan,SN.reload,SN.reload2,SN.hurt,SN.step,SN.breath,SN.hit,SN.street).forEach(function(n){fetch('snd/'+n+'.ogg').then(function(r){return r.arrayBuffer()}).then(function(b){return E.c.decodeAudioData(b)}).then(function(d){SB[n]=d;if(n=='street')startStreet()}).catch(function(){})});setTimeout(function(){if(!SB.street)synth.ambience(E,E.c.currentTime,{dur:3600})},8000)}
  function startStreet(){var s=E.c.createBufferSource();s.buffer=SB.street;s.loop=true;var g=E.c.createGain();g.gain.value=.4;s.connect(g);g.connect(E.master||E.c.destination);s.start()}
  function breathe(){}
  function sample(type,p){var key=type=='shot'&&p.sg?'shotsg':type;if(type=='reload'&&SB.reload1&&SB.reload2){setTimeout(function(){sample('reload2x',{})},1300)}if(type=='reload2x')key='reload2';var L=SN[key];if(!L)return false;var n=L[Math.floor(Math.random()*L.length)],buf=SB[n];if(!buf)return false;
    var c=E.c,src=c.createBufferSource();src.buffer=buf;src.playbackRate.value=key=='step'?.85+Math.random()*.3:key=='hit'?(p.head?.8:1)*(.92+Math.random()*.16):key=='hurt'?.95+Math.random()*.1:key=='groan'?(p.dead?.85:.9+Math.random()*.25):(p.k=='smg'?1.28:p.k=='awp'?.68:.97)+Math.random()*.06;
    var g=c.createGain();g.gain.value=key=='groan'?Math.min(1,(p.vol||.5)*1.6):key=='step'?(p.vol||.3):key=='hit'?(p.head?.95:.7):.9;var out=g;if(c.createStereoPanner){var pn=c.createStereoPanner();pn.pan.value=p.pan||0;g.connect(pn);out=pn}
    src.connect(g);out.connect(E.master||c.destination);src.start(c.currentTime+.003);return true}
  return {
    unlock:function(){if(typeof CAP!=='undefined'&&CAP)return;if(E){if(E.c.state=='suspended')E.c.resume();return}
      try{var AC=window.AudioContext||window.webkitAudioContext;var c=new AC();E=setup(c);if(c.state=='suspended')c.resume();sload()}catch(e){}},
    shot:function(sg,k){emit('shot',{sg:sg,k:k});if(k=='awp')emit('boom',{pan:0,vol:.3})},buy:function(){emit('buy')},heal:function(){emit('heal')},pin:function(){emit('pin')},reload:function(){emit('reload')},
    hit:function(head){emit('hit',{head:head})},
    boom:function(pos,v){emit('boom',{pan:panOf(pos),vol:v||Math.max(.55,Math.min(1,volOf(pos)*2))})},
    groan:function(pos,dead){emit('groan',{pan:panOf(pos),vol:volOf(pos),dead:dead,f:70+Math.random()*40})},
    hurt:function(){emit('hurt')},whiff:function(pos){emit('whiff',{pan:panOf(pos),vol:volOf(pos)})},hb:function(){emit('hb')},pulse:function(pos){emit('pulse',{pan:panOf(pos),vol:volOf(pos)})},snarl:function(pos,big){emit('snarl',{pan:panOf(pos),vol:volOf(pos),big:!!big})},imp:function(pos){emit('imp',{pan:panOf(pos),vol:volOf(pos)*.7})},sting:function(){emit('sting')},
    step:function(pos,run){if(typeof CAP!=='undefined'&&CAP){log.push({t:now(),type:'step',p:{pan:panOf(pos),vol:Math.min(.5,volOf(pos)*(run?.55:.4))}});return}if(!E)return;emit('step',{pan:panOf(pos),vol:Math.min(.5,volOf(pos)*(run?.55:.4))})},
    breathe:function(on){if(!E||!SB.breath)return;if(on&&!breathe.s){var s=E.c.createBufferSource();s.buffer=SB.breath;s.loop=true;var g=E.c.createGain();g.gain.value=.0;g.gain.linearRampToValueAtTime(.8,E.c.currentTime+1);s.connect(g);g.connect(E.master||E.c.destination);s.start();breathe.s=s;breathe.g=g}else if(!on&&breathe.s){var s2=breathe.s;breathe.g.gain.linearRampToValueAtTime(0,E.c.currentTime+.8);setTimeout(function(){try{s2.stop()}catch(e){}},900);breathe.s=null}},
    log:log,synth:synth,setup:setup,bufs:SB
  };
})();
