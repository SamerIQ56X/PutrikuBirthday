/* The supplied song starts after a gesture and continues between chapters. */
(() => {
  'use strict';
  class RewindMusic {
    constructor() {
      this.audio=document.createElement('audio');
      this.audio.id='background-music';this.audio.src='assets/MUSIC.mp3';
      this.audio.preload='metadata';this.audio.loop=true;this.audio.hidden=true;
      this.audio.volume=0;this.audio.setAttribute('aria-label','Musik untuk Putri');
      this.audio.dataset.state='paused';document.body.append(this.audio);
      this.playing=false;this.frame=0;this.pauseTimer=0;this.token=0;
      this.audio.addEventListener('loadedmetadata',()=>{this.audio.dataset.duration=String(Math.round(this.audio.duration));});
      this.audio.addEventListener('error',()=>{this.playing=false;this.audio.dataset.state='error';});
    }
    fadeTo(target,duration) {
      cancelAnimationFrame(this.frame);
      const from=this.audio.volume,start=performance.now();
      const tick=now=>{
        const p=Math.min(1,(now-start)/duration),eased=p*p*(3-2*p);
        this.audio.volume=Math.max(0,Math.min(1,from+(target-from)*eased));
        if(p<1)this.frame=requestAnimationFrame(tick);
      };
      this.frame=requestAnimationFrame(tick);
    }
    async start() {
      if(this.playing)return;
      const token=++this.token;clearTimeout(this.pauseTimer);cancelAnimationFrame(this.frame);
      await this.audio.play();
      if(token!==this.token){if(!this.playing)this.audio.pause();return;}
      this.playing=true;this.audio.dataset.state='playing';this.fadeTo(.5,850);
    }
    pause(immediate=false) {
      ++this.token;clearTimeout(this.pauseTimer);cancelAnimationFrame(this.frame);
      this.playing=false;this.audio.dataset.state='paused';
      if(immediate){this.audio.pause();this.audio.volume=0;return;}
      this.fadeTo(0,220);
      this.pauseTimer=setTimeout(()=>{if(!this.playing){this.audio.pause();this.audio.volume=0;}},230);
    }
    accent() {}
  }
  window.RewindMusic=RewindMusic;
})();
