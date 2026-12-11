/* Full-screen word-by-word karaoke, paced from the supplied line-timed LRC. */
(() => {
  'use strict';
  const INDONESIAN_LYRICS=new Map([
    ['Ah','Ah'],
    ['(Hold me close) look me dead in my eyes','(Dekap aku erat) tatap tepat ke mataku'],
    ["(Dead in my) 'til the day that I die",'(Tatap mataku) sampai akhir hidupku'],
    ['(Dead inside) I just wanna feel alive','(Hampa di dalam) aku hanya ingin merasa hidup'],
    ["(With you, I'm alive) with you, I'm alive",'(Bersamamu aku hidup) bersamamu aku merasa hidup'],
    ['Fell in love, but it left me lonely','Aku jatuh cinta, tapi akhirnya merasa sendiri'],
    ['Tried to trust, but it burned me slowly','Kucoba percaya, tapi perlahan aku terluka'],
    ["I didn't know what I was looking for",'Aku tak tahu apa yang selama ini kucari'],
    ["'Til I found her",'Sampai aku menemukannya'],
    ['I found her','Aku menemukannya'],
    ['Without her','Tanpa dirinya'],
    ["I'm a mess (I'm a mess)",'Aku berantakan (aku berantakan)'],
    ["There was nothing 'bout that love that made sense (sense)",'Tak ada yang masuk akal dalam cinta itu'],
    ['I was stressed','Pikiranku penuh tekanan'],
    ["'Til I found her (oh, oh, oh)",'Sampai aku menemukannya (oh, oh, oh)'],
    ['Love (oh-ah), love at first sight (oh-ah)','Cinta (oh-ah), cinta pada pandangan pertama (oh-ah)'],
    ['Hospital lights (ah)','Cahaya lampu rumah sakit (ah)'],
    ['That was the day you changed my life','Hari itulah kamu mengubah hidupku'],
    ['Five little fingers wrapped around mine','Lima jari mungil menggenggam jariku'],
    ["That's when I knew that I would",'Saat itu aku tahu bahwa aku akan'],
    ['Love you to the day, to the day that I die','Mencintaimu sampai akhir hidupku'],
    ["Take care of you 'til you walk down that aisle",'Menjagamu hingga kamu berjalan menuju pelaminan'],
    ["They'll see the beautiful woman you'll become",'Mereka akan melihatmu tumbuh menjadi wanita cantik'],
    ["But I'll see my little girl",'Tapi bagiku kamu tetap gadis kecilku'],
    ['Oh, I found her (oh, oh, oh)','Oh, aku menemukannya (oh, oh, oh)'],
    ["There was nothing 'bout that love that made sense",'Tak ada yang masuk akal dalam cinta itu'],
    ['I was stressed (stressed)','Pikiranku penuh tekanan (tekanan)'],
    ["'Til I found her (oh, oh)",'Sampai aku menemukannya (oh, oh)'],
    ['Ooh-ooh-ooh','Ooh-ooh-ooh']
  ]);
  const SYNC_LEAD_SECONDS=.12;
  class RewindLyrics {
    constructor() {
      this.audio=document.querySelector('#background-music');
      this.stage=document.querySelector('#story-window');
      this.shell=document.querySelector('.app-shell');
      this.visual=document.querySelector('.scene-finale .finale-visual');
      if(!this.audio||!this.stage||!this.shell||!this.visual)return;

      this.root=document.createElement('section');
      this.root.className='song-lyrics';
      this.root.hidden=true;
      this.root.setAttribute('aria-label','Lirik lagu her oleh JVKE');
      this.root.append(this.makeContent());
      this.stage.append(this.root);
      this.previous=this.root.querySelector('.song-lyrics-previous');
      this.current=this.root.querySelector('.song-lyrics-current');
      this.next=this.root.querySelector('.song-lyrics-next');
      this.lines=[];this.wordSpans=[];this.lineIndex=-2;this.wordIndex=-1;
      this.active=false;this.frame=0;
      this.audio.addEventListener('play',()=>{if(this.active)this.start();});
      this.audio.addEventListener('pause',()=>this.stop());
      this.audio.addEventListener('seeked',()=>this.render());
      this.audio.addEventListener('timeupdate',()=>this.render());
      this.ready=this.load();
    }
    makeContent() {
      const content=document.createElement('div');
      content.className='song-lyrics-content';
      const credit=document.createElement('span');
      credit.className='song-lyrics-credit';
      credit.textContent='her · JVKE';
      const stack=document.createElement('div');
      stack.className='song-lyrics-stack';
      this.previous=document.createElement('p');
      this.previous.className='song-lyrics-line song-lyrics-previous';
      this.previous.setAttribute('aria-hidden','true');
      this.current=document.createElement('p');
      this.current.className='song-lyrics-line song-lyrics-current';
      this.translation=document.createElement('p');
      this.translation.className='song-lyrics-translation';
      this.translation.lang='id';this.translation.dir='ltr';
      this.next=document.createElement('p');
      this.next.className='song-lyrics-line song-lyrics-next';
      this.next.setAttribute('aria-hidden','true');
      this.focus=document.createElement('div');
      this.focus.className='song-lyrics-focus';
      this.focus.append(this.current,this.translation);
      this.lineViewport=document.createElement('div');
      this.lineViewport.className='song-lyrics-viewport';
      this.lineViewport.append(this.focus);
      stack.append(this.previous,this.lineViewport,this.next);
      content.append(credit,stack);
      return content;
    }
    syncVisibility() {
      const visible=this.active&&this.lines.length>0;
      this.root.hidden=!visible;
      this.shell.classList.toggle('lyrics-active',visible);
      this.visual.classList.toggle('has-lyrics',visible);
    }
    async load() {
      try {
        const response=await fetch('assets/MUSIC.lrc');
        if(!response.ok)throw new Error('Lyrics could not be loaded');
        this.lines=this.parse(await response.text());
        this.syncVisibility();
        this.render();
        if(this.active&&!this.audio.paused)this.start();
      } catch {
        this.lines=[];
        this.syncVisibility();
        throw new Error('Lirik belum berhasil dimuat.');
      }
    }
    parse(source) {
      const rows=[];
      const pattern=/\[(\d{2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
      for(const row of source.split(/\r?\n/)) {
        const stamps=[...row.matchAll(pattern)];
        if(!stamps.length)continue;
        const text=row.replace(/\[\d{2}:\d{2}(?:\.\d{1,3})?\]/g,'').trim();
        if(!text||text.startsWith('['))continue;
        const words=text.match(/\S+/g)||[];
        for(const stamp of stamps) {
          const fraction=stamp[3]?Number('0.'+stamp[3].padEnd(3,'0')):0;
          rows.push({at:Number(stamp[1])*60+Number(stamp[2])+fraction,text,words,translation:INDONESIAN_LYRICS.get(text)||''});
        }
      }
      return rows.sort((a,b)=>a.at-b.at);
    }
    setActive(active) {
      this.active=Boolean(active);
      this.syncVisibility();
      if(!this.active) {this.stop();return;}
      this.render();
      if(!this.audio.paused)this.start();
    }
    openFromRecord(rect) {
      if(this.root.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return 0;
      const bounds=this.stage.getBoundingClientRect();
      const x=rect.left+rect.width/2-bounds.left,y=rect.top+rect.height/2-bounds.top;
      const radius=Math.hypot(Math.max(x,bounds.width-x),Math.max(y,bounds.height-y));
      this.root.getAnimations().forEach(animation=>animation.cancel());
      this.root.animate([{clipPath:`circle(${rect.width/2}px at ${x}px ${y}px)`,opacity:.5},{clipPath:`circle(${radius}px at ${x}px ${y}px)`,opacity:1}],{duration:850,easing:'cubic-bezier(.65,0,.2,1)'});
      this.root.querySelector('.song-lyrics-content').animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:600,delay:300,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
      return 950;
    }
    start() {
      if(this.frame||!this.active||this.audio.paused)return;
      const tick=()=>{
        this.frame=0;
        if(!this.active||this.audio.paused)return;
        this.render();
        this.frame=requestAnimationFrame(tick);
      };
      this.frame=requestAnimationFrame(tick);
    }
    stop() {
      if(this.frame)cancelAnimationFrame(this.frame);
      this.frame=0;
    }
    showPreroll() {
      this.previous.textContent='';
      this.current.textContent='♪';
      this.translation.textContent='';
      this.next.textContent=this.lines[0]?.text||'';
      this.wordSpans=[];this.lineIndex=-1;this.wordIndex=-1;
      this.root.dataset.waiting='true';
    }
    transitionLine() {
      this.lineViewport.querySelectorAll('.lyrics-line-out').forEach(node=>node.remove());
      this.focus.getAnimations().forEach(animation=>animation.cancel());
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      if(this.lineIndex>=0) {
        const old=this.focus.cloneNode(true);
        old.classList.add('lyrics-line-out');
        old.setAttribute('aria-hidden','true');
        this.lineViewport.append(old);
        const fade=old.animate([{opacity:.4},{opacity:0}],{duration:100,easing:'ease-out',fill:'forwards'});
        fade.finished.then(()=>old.remove()).catch(()=>old.remove());
      }
      this.focus.animate([{opacity:0},{opacity:1}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    render() {
      if(!this.active||!this.lines.length)return;
      const time=Math.max(0,(Number.isFinite(this.audio.currentTime)?this.audio.currentTime:0)+SYNC_LEAD_SECONDS);
      if(time<this.lines[0].at) {if(this.lineIndex!==-1)this.showPreroll();return;}
      let low=0,high=this.lines.length-1,index=0;
      while(low<=high) {
        const middle=(low+high)>>1;
        if(this.lines[middle].at<=time){index=middle;low=middle+1;}else high=middle-1;
      }
      const line=this.lines[index],following=this.lines[index+1];
      if(index!==this.lineIndex) {
        this.transitionLine();
        this.lineIndex=index;this.wordIndex=-1;
        this.previous.textContent=this.lines[index-1]?.text||'';
        this.next.textContent=following?.text||'';
        this.translation.textContent=line.translation;
        this.root.dataset.longLine=String(line.text.length>43);
        this.current.replaceChildren();
        this.wordSpans=[];
        line.words.forEach((word,wordNumber)=>{
          if(wordNumber)this.current.append(document.createTextNode(' '));
          const span=document.createElement('span');
          span.className='lyrics-word';span.textContent=word;
          this.current.append(span);this.wordSpans.push(span);
        });
      }
      const end=following?.at??(Number.isFinite(this.audio.duration)?this.audio.duration:line.at+6);
      const duration=Math.max(.18,end-line.at);
      const elapsed=Math.max(0,Math.min(duration,time-line.at));
      const weights=line.words.map(word=>{
        const clean=word.replace(/[^a-z]/gi,'');
        const sounds=(clean.match(/[aeiouy]+/gi)||[]).length;
        const silentE=clean.length>3&&clean.endsWith('e')&&sounds>1?1:0;
        return Math.max(1,sounds-silentE);
      });
      const total=weights.reduce((sum,value)=>sum+value,0)||1;
      const position=(elapsed/duration)*total;
      let sum=0;
      const starts=[];
      for(let i=0;i<weights.length;i++){starts.push(sum);sum+=weights[i];}
      let activeWord=Math.max(0,line.words.length-1);
      for(let i=0;i<weights.length;i++){if(position<starts[i]+weights[i]){activeWord=i;break;}}
      if(activeWord!==this.wordIndex) {
        this.wordIndex=activeWord;
        this.wordSpans.forEach((span,i)=>span.classList.toggle('is-current',i===activeWord));
      }
      this.wordSpans.forEach((span,i)=>{
        const progress=Math.max(0,Math.min(1,(position-starts[i])/weights[i]));
        span.style.setProperty('--lyric-opacity',(0.4+progress*0.6).toFixed(3));
      });
      this.root.removeAttribute('data-waiting');
    }
  }
  window.RewindLyrics=new RewindLyrics();
})();
