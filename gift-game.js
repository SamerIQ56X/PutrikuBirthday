/* Two direct manipulation steps. Pointer Events work for touch, pen and mouse. */
(() => {
  class GiftGame {
    constructor(root, options) {
      this.root=root;
      this.options=options;
      this.ribbon=root.querySelector('#gift-ribbon-handle');
      this.lid=root.querySelector('#gift-lid-handle');
      this.progress=root.querySelector('.gift-drag-progress');
      this.hint=root.querySelector('[data-game-instruction]');
      this.drag=null;
      this.phase='ribbon';
      this.timers=[];
      [this.ribbon,this.lid].forEach(handle=>{
        handle.addEventListener('pointerdown',event=>this.start(event,handle));
        handle.addEventListener('pointermove',event=>this.move(event));
        handle.addEventListener('pointerup',event=>this.end(event));
        handle.addEventListener('pointercancel',()=>this.cancel());
        handle.addEventListener('click',event=>{
          event.stopPropagation();
          // Native keyboard/assistive activation is the alternative to dragging.
          if(event.detail===0)this.complete(handle.dataset.giftInteraction);
          else this.nudge();
        });
        handle.addEventListener('keydown',event=>{
          if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))event.stopPropagation();
        });
      });
      this.reset();
    }
    start(event,handle) {
      if(handle.dataset.giftInteraction!==this.phase||event.button>0)return;
      event.preventDefault();event.stopPropagation();
      this.options.onInteract?.();
      handle.setPointerCapture(event.pointerId);
      this.drag={id:event.pointerId,handle,x:event.clientX,y:event.clientY,value:0};
      this.root.classList.add('is-dragging');
    }
    move(event) {
      if(!this.drag||event.pointerId!==this.drag.id)return;
      event.preventDefault();event.stopPropagation();
      const distance=this.phase==='ribbon'?event.clientX-this.drag.x:this.drag.y-event.clientY;
      const threshold=this.phase==='ribbon'?Math.max(62,Math.min(100,this.root.clientWidth*.3)):76;
      const value=Math.max(0,Math.min(1,distance/threshold));
      this.drag.value=value;
      this.root.style.setProperty('--gift-drag',String(value));
      this.progress.setAttribute('aria-valuenow',String(Math.round(value*100)));
      this.progress.style.setProperty('--progress',`${value*100}%`);
    }
    end(event) {
      if(!this.drag||event.pointerId!==this.drag.id)return;
      event.preventDefault();event.stopPropagation();
      const {value,handle,id}=this.drag;
      this.drag=null;
      if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
      this.root.classList.remove('is-dragging');
      if(value>=.78)this.complete(this.phase);else this.cancel();
    }
    cancel() {
      this.drag=null;this.root.classList.remove('is-dragging');
      this.root.style.setProperty('--gift-drag','0');
      this.progress.setAttribute('aria-valuenow','0');
      this.progress.style.setProperty('--progress','0%');
    }
    complete(phase) {
      if(phase!==this.phase)return;
      this.cancel();
      if(phase==='ribbon') {
        this.phase='lid';this.root.dataset.gamePhase='lid';
        this.ribbon.disabled=true;this.lid.disabled=false;
        if(document.activeElement===this.ribbon)this.lid.focus({preventScroll:true});
        this.ribbon.setAttribute('aria-hidden','true');
        this.root.querySelector('[data-game-step="ribbon"]').className='game-step is-done';
        this.root.querySelector('[data-game-step="lid"]').className='game-step is-current';
        this.hint.textContent='Pita terbuka';
        this.options.onStep?.('lid');
      } else if(phase==='lid') {
        this.phase='opening';this.root.dataset.gamePhase='opening';this.lid.disabled=true;
        this.progress.setAttribute('aria-hidden','true');
        this.root.querySelector('[data-game-step="lid"]').className='game-step is-done';
        this.hint.textContent='Terbuka! Ini hadiahmu ♡';
        this.options.onComplete?.();
      }
    }
    nudge() {
      if(!['ribbon','lid'].includes(this.phase))return;
      const handle=this.phase==='ribbon'?this.ribbon:this.lid;
      this.hint.textContent=this.phase==='ribbon'?'Pita':'Tutup';
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        handle.animate(this.phase==='ribbon'?[{translate:'0 0'},{translate:'16px 0'},{translate:'0 0'}]:[{translate:'0 0'},{translate:'0 -16px'},{translate:'0 0'}],{duration:650,easing:'ease-in-out'});
      }
      this.options.onHint?.(this.phase);
    }
    opened() {
      this.phase='opened';this.root.dataset.gamePhase='opened';
      this.hint.textContent='Pilih sesuatu yang membuatmu tersenyum';
    }
    reset() {
      this.timers.forEach(clearTimeout);this.timers=[];
      this.phase='ribbon';this.root.dataset.gamePhase='ribbon';
      this.ribbon.disabled=false;this.lid.disabled=true;
      this.ribbon.removeAttribute('aria-hidden');
      this.progress.removeAttribute('aria-hidden');
      this.root.querySelector('[data-game-step="ribbon"]').className='game-step is-current';
      this.root.querySelector('[data-game-step="lid"]').className='game-step';
      this.hint.textContent='Hadiahmu ♡';
      this.cancel();
    }
  }
  window.GiftGame=GiftGame;
})();
