/* Three direct taps, also available with Enter/Space. No microphone needed. */
(() => {
  class CakeGame {
    constructor(root,options={}) {
      this.root=root;this.options=options;
      this.candles=[...root.querySelectorAll('.cake-candle')];
      this.status=root.querySelector('.cake-status');
      this.hint=root.querySelector('.cake-instruction');
      this.slice=root.querySelector('.cake-slice');
      this.fork=root.querySelector('.cake-fork');
      this.crumbs=root.querySelector('.cake-crumbs');
      this.samer=root.querySelector('.cake-person-samer');
      this.quip=root.querySelector('.cake-samer-quip');
      this.animations=[];
      this.timers=[];
      this.slice.addEventListener('click',event=>{event.stopPropagation();this.eat();});
      this.candles.forEach((button,index)=>button.addEventListener('click',event=>{
        event.stopPropagation();this.extinguish(index);
      }));
      this.reset();
    }
    extinguish(index) {
      const candle=this.candles[index];
      if(candle.classList.contains('is-out'))return;
      this.options.onInteract?.();
      candle.classList.add('is-out');candle.setAttribute('aria-pressed','true');
      const count=this.candles.filter(node=>node.classList.contains('is-out')).length;
      this.status.textContent=`${count} / 3 lilin padam`;
      if(count===3) {
        this.phase='slice';this.root.classList.add('is-complete','has-slice');
        this.slice.hidden=false;
        this.hint.textContent='Sekarang, ketuk potongan kuenya untuk mencicipinya, Baboo.';
        this.status.textContent='Satu potong untukmu ♡';
        this.options.onReady?.();
      }
    }
    eat() {
      if(this.phase!=='slice')return;
      this.phase='eating';this.slice.disabled=true;
      this.samer.hidden=false;this.samer.removeAttribute('aria-hidden');
      this.quip.hidden=false;
      this.root.classList.add('has-samer');
      this.options.onInteract?.();
      this.status.textContent='Aku juga mau makan kue bareng kamu, hehe.';
      this.hint.textContent='Setelah kuenya, ada hadiah kecil untukmu…';
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const takeBite=(name)=>{
        this.slice.classList.add(name);
        if(!reduced)this.liftBite();
      };
      takeBite('bite-one');
      this.timers.push(setTimeout(()=>takeBite('bite-two'),reduced?0:950));
      this.timers.push(setTimeout(()=>takeBite('bite-three'),reduced?0:1900));
      this.timers.push(setTimeout(()=>this.slice.classList.add('is-eaten'),reduced?0:2750));
      this.timers.push(setTimeout(()=>{
        this.completed=true;this.phase='done';
        this.options.onComplete?.();
      },4100));
    }
    liftBite() {
      const bounds=this.root.getBoundingClientRect(),piece=this.slice.getBoundingClientRect();
      const photo=this.root.querySelector('.cake-person-putri img').getBoundingClientRect();
      const sx=bounds.width/this.root.offsetWidth,sy=bounds.height/this.root.offsetHeight;
      const x=(piece.left+piece.width*.64-bounds.left)/sx,y=(piece.top+piece.height*.3-bounds.top)/sy;
      const dx=(photo.left+photo.width*.5-bounds.left)/sx-x,dy=(photo.top+photo.height*.6-bounds.top)/sy-y;
      this.fork.style.left=`${x-14}px`;this.fork.style.top=`${y-8}px`;
      const animation=this.fork.animate([
        {opacity:0,transform:'translate(0,8px) rotate(12deg)'},
        {opacity:1,transform:'translate(0,0) rotate(0)',offset:.16},
        {opacity:1,transform:`translate(${dx}px,${dy}px) rotate(-18deg)`,offset:.8},
        {opacity:0,transform:`translate(${dx}px,${dy-5}px) rotate(-18deg)`}
      ],{duration:850,easing:'cubic-bezier(.3,.1,.2,1)',fill:'none'});
      this.animations.push(animation);
      this.crumbs.style.left=`${x-4}px`;this.crumbs.style.top=`${y+15}px`;
      this.crumbs.classList.remove('is-falling');void this.crumbs.offsetWidth;this.crumbs.classList.add('is-falling');
    }
    nudge() {
      if(this.phase==='eating'||this.phase==='done')return;
      if(this.phase==='slice'){
        this.status.textContent='Ketuk potongan kue di sebelah kanan, ya.';
        return;
      }
      this.status.textContent='Ketuk apinya satu per satu, ya.';
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      this.candles.filter(node=>!node.classList.contains('is-out')).forEach(node=>node.animate([{scale:1},{scale:1.12,offset:.5},{scale:1}],{duration:500}));
    }
    reset() {
      this.timers.forEach(clearTimeout);this.timers=[];
      this.animations.forEach(animation=>animation.cancel());this.animations=[];
      this.completed=false;this.phase='candles';this.root.classList.remove('is-complete','has-slice','has-samer');
      this.samer.hidden=true;this.samer.setAttribute('aria-hidden','true');this.quip.hidden=true;
      this.slice.hidden=true;this.slice.disabled=false;this.slice.classList.remove('bite-one','bite-two','bite-three','is-eaten');
      this.crumbs.classList.remove('is-falling');
      this.candles.forEach(node=>{node.classList.remove('is-out');node.setAttribute('aria-pressed','false');});
      this.status.textContent='0 / 3 lilin padam';
      this.hint.textContent='Buat satu harapan, lalu ketuk api di setiap lilin untuk memadamkannya.';
    }
  }
  window.CakeGame=CakeGame;
})();
