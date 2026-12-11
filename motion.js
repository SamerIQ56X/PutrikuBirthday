/* Scene-specific actions: photos, room entry, phone notifications and keepsakes. */
(() => {
  class RewindMotion {
    constructor(stage, preference) {
      this.stage=stage; this.preference=preference; this.animations=new Set(); this.transitions=new Map(); this.count=0; this.lastDuration=0;
      this.layer=document.createElement('div'); this.layer.className='motion-fx-layer';
      this.layer.setAttribute('aria-hidden','true'); stage.append(this.layer);
      this.birthSequence=new window.BirthSequence(stage,preference);
      this.sequences={cover:['dedication','samer-note'],voice:['date','room','join-room','mutual-follow'],beginning:['first-account','remove-follow','correct-account'],together:['date','distance','reconnect'],work:['date','notifications','care'],keepsake:['photos','approach','merge'],birth:['date','little-princess','year-journey','portrait-reveal'],birthday:['date','candle','wish'],gift:['gift-game'],letter:['card','promise'],wishes:['care','listen','health'],finale:['portraits','forever','song-dedication','lyrics']};
    }
    svg(name) { return `<svg class="ui-icon" aria-hidden="true"><use href="#i-${name}"/></svg>`; }
    reset() {
      this.birthSequence.reset();
      this.animations.forEach(a=>a.cancel()); this.animations.clear();
      this.transitions.forEach((entry,node)=>{node.style.transition=entry.original;});this.transitions.clear();
      this.lastDuration=0;this.layer.replaceChildren();
    }
    animate(node,frames,duration=850,delay=0) {
      if(!node||this.preference.matches)return;
      const persistent=!this.layer.contains(node);
      let transition;
      if(persistent) {
        // Only one animation system owns a property at a time. Resolve the new
        // CSS pose first, then finish at that exact pose instead of snapping to it.
        transition=this.transitions.get(node)||{original:node.style.transition};
        this.transitions.set(node,transition);node.style.transition='none';
        const pose=getComputedStyle(node),settled={...frames[frames.length-1]};
        for(const property of ['transform','translate','rotate','scale','opacity','filter']) {
          if(frames.some(frame=>property in frame))settled[property]=pose[property];
        }
        frames=[...frames.slice(0,-1),settled];
      }
      const a=node.animate(frames,{duration,delay,easing:'cubic-bezier(.2,1,.3,1)',fill:'backwards'});
      if(transition)transition.owner=a;
      this.lastDuration=Math.max(this.lastDuration,duration+delay);
      this.animations.add(a);
      const finish=()=>{
        this.animations.delete(a);
        if(transition&&this.transitions.get(node)===transition&&transition.owner===a){node.style.transition=transition.original;this.transitions.delete(node);}
      };
      a.finished.then(finish).catch(finish);return a;
    }
    incoming(node,variant) {
      node.classList.remove('reveal-in','type-animate');if(this.preference.matches)return;
      const chapter=node.closest('.scene');
      if(chapter?.classList.contains('scene-letter')) {
        this.animate(node,[{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0)'}],750,260);return;
      }
      if(chapter?.classList.contains('scene-wishes')) {
        this.animate(node,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],500,220);return;
      }
      if(chapter?.classList.contains('scene-finale')) {
        this.animate(node,[{opacity:0},{opacity:1}],850,220);return;
      }
      void node.offsetWidth;node.classList.add('type-animate');
      const frames=[
        [{opacity:0,translate:'0 24px'},{opacity:1,translate:'0 0'}],
        [{opacity:0,translate:'22px 0',clipPath:'inset(0 0 100% 0)'},{opacity:1,translate:'0 0',clipPath:'inset(0 0 0 0)'}],
        [{opacity:0,translate:'-22px 12px'},{opacity:1,translate:'0 0'}]
      ];this.animate(node,frames[variant%3],650,160);
      const slot=node.parentElement;slot.classList.remove('copy-changed');void slot.offsetWidth;slot.classList.add('copy-changed');
    }
    actor(scene,name,options={}) {
      if(this.preference.matches)return;
      const art=scene.querySelector('.visual-stage').getBoundingClientRect(),bounds=this.stage.getBoundingClientRect();
      const node=document.createElement('span');node.className=`story-actor actor-${name}`;node.innerHTML=this.svg(name);
      node.style.left=`${art.left-bounds.left+art.width*(options.x??.18)}px`;node.style.top=`${art.top-bounds.top+art.height*(options.y??.2)}px`;
      this.layer.append(node);
      const a=this.animate(node,options.frames||[{opacity:0,translate:'0 30px',scale:.6},{opacity:1,translate:'0 0',scale:1,offset:.35},{opacity:0,translate:'0 -22px',scale:.9}],options.duration||1300,options.delay||0);
      a?.finished.then(()=>node.remove()).catch(()=>node.remove());return node;
    }
    play(data,scene,beat,intro=false) {
      this.reset();this.count++;
      const effect=this.sequences[data.id]?.[beat]||'reveal';
      scene.dataset.motion=effect;this.stage.dataset.motionCount=String(this.count);this.stage.dataset.lastMotion=`${data.id}-${beat}-${effect}`;
      const photos=[...scene.querySelectorAll('.visual-stage img')];
      const move=(selector,frames,ms=900,delay=0)=>this.animate(scene.querySelector(selector),frames,ms,delay);
      if(data.id==='together')scene.querySelector('.together-heart').innerHTML=this.svg(beat===1?'unlink':'heart');
      if(data.id==='wishes')scene.querySelector('.wish-symbol').innerHTML=this.svg(['heart','chat','leaf'][beat]);
      if(data.id==='birth'&&beat===2&&(intro||this.preference.matches)){this.birthSequence.hold();if(this.preference.matches)this.birthSequence.ready();return 0;}
      if(this.preference.matches)return 0;
      if(data.date&&beat===0){move('.gate-digits',[{opacity:0,translate:'0 28px'},{opacity:1,translate:'0 0'}],900);return this.lastDuration;}
      if(intro&&!['letter','wishes','finale'].includes(data.id)) {
        const direction=Number(scene.dataset.scene)%2?1:-1;
        move('.chapter-heading',[{opacity:0,translate:'0 25px'},{opacity:1,translate:'0 0'}],750,80);
        move('.visual-stage',[{opacity:0,translate:`${direction*38}px 20px`,scale:.94},{opacity:1,translate:'0 0',scale:1}],1000,100);
      }
      switch(data.id){
        case 'cover':
          if(beat===0)move('.cover-portrait',[{transform:'perspective(800px) translateY(30px) rotateY(-8deg) rotate(-8deg) scale(.9)',opacity:0},{transform:'rotate(-5deg)',opacity:1}],1400);
          if(beat===1){move('.cover-samer-note',[{transform:'perspective(600px) rotateX(-18deg) translateY(18px)',opacity:0},{transform:'rotate(6deg)',opacity:1}],1250);move('.cover-portrait .portrait-heart',[{scale:0,opacity:0},{scale:1,opacity:1}],950);}
          break;
        case 'voice':
          if(beat===1)move('.discord-panel',[{clipPath:'inset(100% 0 0 0)',opacity:.2},{clipPath:'inset(0 0 0 0)',opacity:1}],1000);
          if(beat===2){move('.voice-samer',[{translate:'-80px 30px',opacity:0,clipPath:'inset(0 100% 0 0)'},{translate:'0 0',opacity:1,clipPath:'inset(0)'}],1100);move('.voice-samer .voice-avatar',[{scale:.4,rotate:'-50deg'},{scale:1,rotate:'0deg'}],1000,150);move('.connection-bars',[{scale:'1 .15'},{scale:'1 1'}],800);}
          if(beat===3){
            move('.voice-phone',[{transform:'perspective(700px) translate(45px,25px) rotateY(-18deg)',opacity:0},{transform:'perspective(700px) translate(0,0) rotateY(0deg)',opacity:1}],1350);
            move('.phone-notification',[{translate:'0 -60px',opacity:0,scale:.75},{translate:'0 0',opacity:1,scale:1}],1100,180);
            move('.mutual-sam',[{translate:'-55px 0',opacity:0},{translate:'0 0',opacity:1}],950,250);
            move('.mutual-putri',[{translate:'55px 0',opacity:0},{translate:'0 0',opacity:1}],950,430);
            scene.querySelectorAll('.mutual-lines path').forEach((p,i)=>this.animate(p,[{strokeDashoffset:1},{strokeDashoffset:0}],1100,400+i*200));
            scene.querySelectorAll('.mutual-check').forEach((p,i)=>this.animate(p,[{scale:0,opacity:0},{scale:1.25,opacity:1,offset:.7},{scale:1,opacity:1}],700,700+i*180));
            move('.mutual-follow-state',[{clipPath:'inset(0 100% 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],700,900);
          }
          break;
        case 'beginning':
          if(beat===0)move('.account-phone',[{scale:1.16,translate:'0 24px',opacity:0},{scale:1,translate:'0 0',opacity:1}],1000);
          if(beat===1){move('.account-wrong img',[{filter:'saturate(1)',rotate:'0deg'},{filter:'saturate(0)',rotate:'-18deg'}],800);move('.account-cancel',[{clipPath:'inset(50%)',scale:.25,rotate:'-35deg',opacity:0},{clipPath:'inset(0)',scale:1,rotate:'0deg',opacity:1}],1050);}
          if(beat===2){move('.account-phone',[{transform:'rotate(-4deg)'},{transform:'rotate(2deg)',offset:.4},{transform:'rotate(-4deg)'}],1300);move('.account-correct',[{rotate:'-8deg',translate:'45px 0',opacity:0,scale:.88},{rotate:'0deg',translate:'0 0',opacity:1,scale:1}],1250);move('.account-confirm',[{scale:0,opacity:0},{scale:1,opacity:1}],850,400);}
          break;
        case 'together':
          if(beat===1)photos.forEach((p,i)=>this.animate(p,[{translate:'0 0',rotate:'0deg'},{translate:`${i?26:-26}px ${i?-15:15}px`,rotate:`${i?12:-12}deg`,offset:.6},{translate:`${i?12:-12}px 0`,rotate:'0deg'}],1300));
          if(beat===2){photos.forEach((p,i)=>this.animate(p,[{translate:`${i?38:-38}px 0`,opacity:.5},{translate:'0 0',opacity:1}],1200));move('.together-heart',[{scale:0,clipPath:'inset(0 0 100% 0)'},{scale:1,clipPath:'inset(0)'}],1300);}
          break;
        case 'work':
          if(beat===1){move('.work-photo',[{translate:'-25px 14px',rotate:'-8deg',opacity:.45},{translate:'0 0',rotate:'0deg',opacity:1}],1100);for(let i=0;i<3;i++)this.actor(scene,'bell',{x:.15+i*.18,y:.14+i*.09,delay:i*140,duration:1200});}
          if(beat===2){move('.work-halo',[{clipPath:'inset(100% 0 0 0)',opacity:.2},{clipPath:'inset(0)',opacity:1}],1150);this.actor(scene,'clock',{x:.1,y:.12,duration:1600});this.actor(scene,'moon',{x:.75,y:.36,delay:250});move('.work-photo .portrait-heart',[{scale:0,opacity:0},{scale:1,opacity:1}],1200,150);}
          break;
        case 'keepsake':
          if(beat===0)move('.merge-adults',[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],900);
          break;
        case 'birth':
          if(beat===1){move('.young-putri',[{opacity:0},{opacity:1}],850);move('.princess-crown',[{opacity:0},{opacity:1}],800,100);}
          if(beat===2)return this.birthSequence.play();
          if(beat===3){if(!intro)return this.birthSequence.reveal();move('.grown-putri',[{opacity:0,scale:.85},{opacity:1,scale:1}],1100);}
          break;
        case 'birthday':
          if(beat===1){move('.birthday-photo',[{translate:'0 34px',rotate:'-6deg',opacity:.3},{translate:'0 0',rotate:'0deg',opacity:1}],1200);this.actor(scene,'cake',{x:.1,y:.55,duration:1800});}
          if(beat===2){move('.birthday-photo .portrait-heart',[{translate:'-50% -55px',scale:2,opacity:0},{translate:'-50% 0',scale:1,opacity:1}],1300);move('.birthday-spark',[{rotate:'-90deg',scale:.3},{rotate:'0deg',scale:1}],1400);}
          break;
        case 'cake':
          move('.cake-plate',[{scale:'.55 1',opacity:0},{scale:'1 1',opacity:1}],850);
          move('.cake-body',[{translate:'0 35px',opacity:0},{translate:'0 0',opacity:1}],1000,80);
          move('.cake-top',[{translate:'0 35px',opacity:0},{translate:'0 0',opacity:1}],1000,80);
          scene.querySelectorAll('.cake-candle').forEach((candle,i)=>this.animate(candle,[{translate:'0 20px',opacity:0},{translate:'0 0',opacity:1}],700,300+i*130));
          move('.cake-age',[{clipPath:'inset(100% 0 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],850,250);
          break;
        case 'gift':
          if(intro)move('.gift-box',[{scale:.8,translate:'0 35px',opacity:0},{scale:1,translate:'0 0',opacity:1}],1050);
          break;
        case 'letter':
          if(beat===0){move('.envelope-back',[{clipPath:'inset(0 50% 0 50%)',opacity:0},{clipPath:'inset(0)',opacity:1}],750);move('.envelope-front',[{clipPath:'inset(0 50% 0 50%)',opacity:0},{clipPath:'inset(0)',opacity:1}],850);move('.envelope-seal',[{scale:1.7,opacity:0},{scale:.9,opacity:1,offset:.7},{scale:1,opacity:1}],650,420);}
          if(beat===1)move('.promise-signature',[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],850,500);
          break;
        case 'wishes':
          move('.wish-number',[{clipPath:'inset(0 0 100% 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],500,180);
          if(beat===0&&intro)move('.wish-deck',[{transform:'perspective(900px) rotateY(-35deg) rotate(-8deg)',opacity:0},{transform:'none',opacity:1}],950);
          move(`[data-card="${beat}"] .wish-card-photo`,[{clipPath:'inset(100% 0 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],750,200);
          break;
        case 'finale':
          if(beat===0){photos.slice(0,2).forEach((p,i)=>this.animate(p,[{clipPath:i?'inset(0 100% 0 0)':'inset(0 0 0 100%)',opacity:.2},{clipPath:'inset(0)',opacity:1}],1050,i*180));move('.finale-signature',[{clipPath:'inset(0 50% 0 50%)',opacity:0},{clipPath:'inset(0)',opacity:1}],850,400);}
          if(beat===1){move('.finale-connection path',[{strokeDashoffset:1},{strokeDashoffset:0}],1400);move('.forever-mark',[{clipPath:'inset(0 100% 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],1000,300);}
          if(beat===2){move('.song-invitation',[{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0)'}],850);move('.song-invitation-record',[{translate:'-65px 0',opacity:0},{translate:'0 0',opacity:1}],1100,100);move('.song-invitation h2',[{clipPath:'inset(0 100% 0 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],800,350);move('.song-invitation-message',[{opacity:0},{opacity:1}],650,500);}
          break;
      }
      const minimum=data.id==='keepsake'&&beat===2?1750:data.id==='keepsake'&&beat===1?1500:data.id==='voice'&&beat===3?1650:data.date&&beat===1?1100:intro?950:900;
      return Math.max(minimum,this.lastDuration);
    }
  }
  window.RewindMotion=RewindMotion;
})();
