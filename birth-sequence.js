/* Count to 2026, hold it, then reveal the portrait on a separate tap. */
(() => {
  'use strict';
  class BirthSequence {
    constructor(stage, preference) {
      this.scene=stage.querySelector('.scene-birth');this.preference=preference;
      this.animations=[];this.timers=[];this.frame=0;this.running=false;
      const overlay=document.createElement('div');overlay.className='birth-journey';
      overlay.setAttribute('aria-hidden','true');
      const years=Array.from({length:24},(_,i)=>`<span>${2003+i}</span>`).join('');
      const marks=Array.from({length:23},(_,i)=>`<i style="--ray:${i};--angle:${i*360/23}deg"></i>`).join('');
      overlay.innerHTML=`<div class="time-curtain time-curtain-left"></div><div class="time-curtain time-curtain-right"></div><div class="time-rays">${marks}</div><div class="year-stage"><span class="journey-caption">Tahun demi tahun…</span><div class="year-window" dir="ltr"><div class="year-reel">${years}</div></div><div class="journey-age"><strong data-journey-age>0</strong><span>tahun</span></div><div class="journey-birthday" dir="ltr">2026 / 12 / 12</div><span class="journey-heart"><svg class="ui-icon"><use href="#i-heart"/></svg></span><span class="journey-prompt">Ketuk sekali lagi untuk melihat Putri hari ini ♡</span></div><div class="arrival-glow"></div>`;
      this.scene.append(overlay);this.overlay=overlay;
      this.reel=overlay.querySelector('.year-reel');this.age=overlay.querySelector('[data-journey-age]');
      this.reset();
    }
    animate(node,frames,duration,delay=0) {
      // Keep each final pose until reset removes the overlay. Reverting the
      // curtains at 1.3s used to cover the portrait with purple again.
      const animation=node.animate(frames,{duration,delay,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
      this.animations.push(animation);return animation;
    }
    later(callback,delay) {this.timers.push(setTimeout(()=>{if(this.running)callback();},delay));}
    hold() {
      this.scene.classList.add('is-year-journey');this.scene.dataset.birthPhase='landed';
      this.reel.style.transform='translateY(-23em)';this.age.textContent='23';
      this.overlay.dataset.year='2026';
    }
    ready() {
      this.hold();this.scene.dataset.birthPhase='ready';
    }
    reset() {
      this.running=false;cancelAnimationFrame(this.frame);
      this.timers.forEach(clearTimeout);this.timers=[];
      this.animations.forEach(animation=>animation.cancel());this.animations=[];
      this.scene.classList.remove('is-year-journey');this.scene.dataset.birthPhase='complete';
      this.reel.style.transform='translateY(-23em)';this.age.textContent='23';
      this.overlay.dataset.year='2026';
      if(this.scene.dataset.currentBeat==='2')this.hold();
    }
    play() {
      this.reset();if(this.preference.matches)return 0;
      this.running=true;this.scene.dataset.birthPhase='counting';this.scene.classList.add('is-year-journey');
      this.reel.style.transform='translateY(0)';this.age.textContent='0';this.overlay.dataset.year='2003';
      this.animate(this.overlay,[{opacity:0},{opacity:1}],350);
      this.animate(this.scene.querySelector('.young-putri'),[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'perspective(800px) translateZ(-280px) rotateY(20deg)'}],800);
      this.animate(this.overlay.querySelector('.year-stage'),[{opacity:0,transform:'translateY(50px) scale(.65)'},{opacity:1,transform:'translateY(0) scale(1)'}],1000);
      this.overlay.querySelectorAll('.time-rays i').forEach((ray,i)=>this.animate(ray,[{opacity:0,scale:'.7 .1'},{opacity:.55,scale:'1 1',offset:.35},{opacity:0,scale:'1 1.8'}],2200,i*24));
      const start=performance.now()+180;
      const tick=now=>{
        if(!this.running)return;
        const p=Math.max(0,Math.min(1,(now-start)/2400)),value=23*(1-Math.pow(1-p,3));
        this.reel.style.transform=`translateY(${-value}em)`;
        const age=Math.round(value);this.age.textContent=String(age);this.overlay.dataset.year=String(2003+age);
        if(p<1)this.frame=requestAnimationFrame(tick);
      };
      this.frame=requestAnimationFrame(tick);
      this.later(()=>{
        this.reel.style.transform='translateY(-23em)';this.age.textContent='23';this.overlay.dataset.year='2026';
        this.scene.dataset.birthPhase='landed';
        this.animate(this.age,[{scale:.7},{scale:1.2,offset:.65},{scale:1}],650);
        this.scene.dispatchEvent(new CustomEvent('birthday-arrival',{bubbles:true}));
      },2700);
      // Keep the final year on screen long enough to read before accepting the next tap.
      return 5200;
    }
    reveal() {
      this.reset();
      if(this.preference.matches)return 0;
      this.hold();this.running=true;this.scene.dataset.birthPhase='reveal';
      this.animate(this.overlay.querySelector('.time-curtain-left'),[{transform:'translateX(0)'},{transform:'translateX(-105%)'}],1300);
      this.animate(this.overlay.querySelector('.time-curtain-right'),[{transform:'translateX(0)'},{transform:'translateX(105%)'}],1300);
      this.animate(this.overlay.querySelector('.year-stage'),[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(-65px) scale(.72)'}],2200,250);
      this.animate(this.scene.querySelector('.grown-putri'),[{opacity:0,transform:'perspective(900px) translateY(30px) rotateY(-8deg) scale(.88)'},{opacity:1,transform:'none'}],1800,150);
      this.animate(this.overlay.querySelector('.arrival-glow'),[{opacity:0,scale:.7},{opacity:.38,scale:1,offset:.4},{opacity:0,scale:1.15}],1800);
      this.animate(this.scene.querySelector('.chapter-heading'),[{opacity:0},{opacity:1}],800,450);
      this.animate(this.scene.querySelector('.narrative-slot'),[{opacity:0},{opacity:1}],800,550);
      this.animate(this.scene.querySelector('.birth-years'),[{opacity:0,transform:'translateY(30px) scale(.7)'},{opacity:1,transform:'none'}],1000,350);
      return 2450;
    }
  }
  window.BirthSequence=BirthSequence;
})();
