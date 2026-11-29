export function workshopAudio() {
  let ac, master, motor, motorGain, muted=true, noise;
  async function activate() {
    if(!ac) {
      ac=new AudioContext();
      master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
      motor=ac.createOscillator();motor.type='triangle';motor.frequency.value=38;
      const filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=145;
      motorGain=ac.createGain();motorGain.gain.value=0;motor.connect(filter).connect(motorGain).connect(master);motor.start();
      noise=ac.createBuffer(1,ac.sampleRate*.19,ac.sampleRate);
      const samples=noise.getChannelData(0);
      let s=93;
      for(let i=0;i<samples.length;i++) {
        s=(Math.imul(s,1664525)+1013904223)>>>0;
        samples[i]=(s/4294967296-.5)*2*(1-i/samples.length);
      }
    }
    await ac.resume();
  }
  async function toggle() {
    muted=!muted;
    if(!muted)try{await activate();}catch{muted=true;}
    if(ac)master.gain.setTargetAtTime(muted?0:.4,ac.currentTime,.025);
    return !muted;
  }
  function ping(f=560) {
    if(!ac||muted)return;
    const now=ac.currentTime, o=ac.createOscillator(),g=ac.createGain();
    o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.17,now);g.gain.exponentialRampToValueAtTime(.001,now+.13);
    o.connect(g).connect(master);o.start(now);o.stop(now+.14);
  }
  function drive(speed) {
    if(!ac||muted)return;
    motor.frequency.setTargetAtTime(36+speed*11,ac.currentTime,.05);
    motorGain.gain.setTargetAtTime(speed>0.15?.034:0,ac.currentTime,.06);
  }
  function impact(event) {
    if(!ac||muted)return;
    const now=ac.currentTime, src=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    src.buffer=noise;
    f.type='lowpass';f.frequency.value=event.kind==='snap'?2700:290+Math.min(850,event.force*44);
    g.gain.setValueAtTime(Math.min(.43,event.force/25),now);g.gain.exponentialRampToValueAtTime(.001,now+.16);
    src.connect(f).connect(g).connect(master);src.start(now);
  }
  return { toggle, ping, drive, impact };
}
