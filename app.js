(() => {
  'use strict';
  const story = window.REWIND_STORY;
  const GIFT_AMOUNT = 250000;
  const stage = document.querySelector('#story-window');
  const progress = document.querySelector('#story-progress');
  const nextButton = document.querySelector('#next-button');
  const backButton = document.querySelector('#back-button');
  const soundButton = document.querySelector('#sound-toggle');
  const announcement = document.querySelector('#announcement');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 700px), (max-width: 1000px) and (max-height: 500px)');
  const soundtrack = window.RewindMusic ? new window.RewindMusic() : null;
  const positions = story.map(() => 0);
  const scenes = [];
  const steps = [];
  const outgoing = new WeakMap();
  const gateTimers = new WeakMap();
  const giftIndex = story.findIndex(chapter => chapter.id === 'gift');
  const cakeIndex = story.findIndex(chapter => chapter.id === 'cake');
  let current = 0;
  let busy = false;
  let unlockTimer;
  let giftTimer;
  let giftFrame;
  let giftState = 'closed';
  let pointerStart;
  let ignoreClickUntil = 0;
  let musicWanted = true;
  let musicStarted = false;
  let soundBusy = false;
  let endingPreview = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function prepareWords(node) {
    const fragment = document.createDocumentFragment();
    let index = 0;
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part.trim()) { fragment.append(document.createTextNode(part)); return; }
      const span = element('span', 'reveal-word', part);
      span.style.setProperty('--word-delay', `${Math.min(index++, 15) * 25}ms`);
      fragment.append(span);
    });
    node.replaceChildren(fragment);
  }

  function makeDateGate(date) {
    const gate = element('div', 'date-gate');
    gate.dataset.beat = '0';
    gate.dataset.until = '0';
    gate.tabIndex = -1;
    gate.setAttribute('aria-label', date.label);
    for (let i = 0; i < 2; i++) {
      const leaf = element('div', 'gate-leaf');
      leaf.setAttribute('aria-hidden', 'true');
      gate.append(leaf);
    }
    const orbit = element('div', 'gate-orbit');
    orbit.setAttribute('aria-hidden', 'true');
    gate.append(orbit);
    const face = element('div', 'gate-face');
    face.append(element('span', 'gate-year', date.year));
    const digits = element('div', 'gate-digits');
    digits.dir = 'ltr';
    digits.append(element('span', '', date.first), element('span', 'gate-divider', date.range ? '—' : '/'), element('span', '', date.second));
    face.append(digits, element('span', 'gate-caption', date.caption), element('span', 'gate-date-label', date.label));
    gate.append(face);
    return gate;
  }

  story.forEach((chapter, index) => {
    const scene = element('article', `scene scene-${chapter.id}${chapter.date ? ' dated-scene' : ''}${chapter.dark ? ' is-dark' : ''}${index === 0 ? ' is-active' : ''}`);
    scene.dataset.scene = String(index);
    scene.hidden = index !== 0;
    scene.style.setProperty('--scene-color', chapter.color);
    scene.style.setProperty('--scene-accent', chapter.accent);
    scene.setAttribute('aria-labelledby', `title-${index}`);
    if (chapter.date) scene.append(makeDateGate(chapter.date));
    const layout = element('div', 'chapter-layout');
    const heading = element('header', 'chapter-heading');
    heading.append(element('span', 'eyebrow', chapter.eyebrow));
    const title = element(index === 0 ? 'h1' : 'h2');
    title.id = `title-${index}`;
    title.tabIndex = -1;
    title.append(document.createTextNode(chapter.title[0]), element('br'), element('em', '', chapter.title[1]));
    heading.append(title);
    if (chapter.date) {
      const date = chapter.date;
      const stamp = element('span', 'date-stamp', date.range ? `${date.first} — ${date.second} / ${date.year}` : `${date.first} . ${date.second} . ${date.year}`);
      stamp.dir = 'ltr';
      heading.append(stamp);
    }
    const visual = element('div', 'visual-stage');
    // Templates are local, authored markup in story.js. Personal copy uses textContent.
    visual.innerHTML = chapter.visual;
    const copy = element('div', 'narrative-slot');
    chapter.copy.forEach((line, beat) => {
      if (line === null) return;
      let node;
      if (typeof line === 'string') { node = element('p', '', line); prepareWords(node); }
      else {
        node = element('section', 'narrative-card');
        const paragraph = element('p', '', line.text);
        prepareWords(paragraph);
        node.append(element('h3', '', line.heading), paragraph);
      }
      node.dataset.beat = String(beat);
      node.dataset.until = String(beat);
      copy.append(node);
    });
    layout.append(heading, visual, copy);
    scene.append(layout);
    stage.append(scene);
    scenes.push(scene);
    const step = element('button', 'progress-step');
    step.type = 'button';
    step.dataset.step = String(index);
    step.setAttribute('aria-label', chapter.chapter);
    step.append(element('span'));
    progress.append(step);
    steps.push(step);
  });
  const finaleScene=scenes[story.findIndex(chapter=>chapter.id==='finale')];
  const songInvitation=element('section','song-invitation');
  songInvitation.dataset.beat='2';songInvitation.dataset.until='2';
  songInvitation.hidden=true;
  songInvitation.setAttribute('aria-labelledby','song-invitation-title');
  const invitationContent=element('div','song-invitation-content');
  const record=element('button','song-invitation-record');
  record.type='button';
  record.setAttribute('aria-label','Buka lirik lagu her');
  record.addEventListener('click',()=>next());
  const label=element('span','song-record-label','her');
  record.append(label);
  const songProgress=element('span','song-invitation-progress');
  songProgress.setAttribute('aria-hidden','true');
  songProgress.append(element('i'));
  const invitationTitle=element('h2','', 'Lagu ini khusus untukmu.');
  invitationTitle.id='song-invitation-title';
  invitationContent.append(element('span','song-invitation-eyebrow','DARI SAMER · UNTUK PUTRI'),record,element('span','song-invitation-track','her — JVKE'),invitationTitle,element('p','song-invitation-message','Bukan lagu yang kupilih secara acak.'),element('span','song-invitation-cue','Ketuk piringannya untuk melihat lirik'));
  invitationContent.querySelector('.song-invitation-track').after(songProgress);
  songInvitation.append(invitationContent);
  finaleScene.append(songInvitation);
  const confetti = element('div', 'confetti-layer');
  confetti.setAttribute('aria-hidden', 'true');
  stage.append(confetti);
  const replayLink=element('button','quiet-replay','Ulangi cerita');
  replayLink.type='button';
  replayLink.hidden=true;
  replayLink.addEventListener('click',event=>{event.stopPropagation();replay();});
  stage.append(replayLink);
  const giftBox = document.querySelector('#gift-box');
  const motion = new window.RewindMotion(stage, reducedMotion);
  const cakeGame=new window.CakeGame(document.querySelector('#cake-game'),{
    onInteract:()=>{if(!musicStarted&&musicWanted)void beginMusic();},
    onReady:()=>{
      announcement.textContent='Semua lilin sudah padam. Ketuk potongan kue untuk mencicipinya, Baboo.';
      updateControls();
    },
    onComplete:()=>{
      if(current===cakeIndex)goTo(giftIndex);
      else updateControls();
    }
  });
  const game = new window.GiftGame(document.querySelector('.gift-game'), {
    onInteract: () => { if (!musicStarted && musicWanted) void beginMusic(); },
    onStep: () => {
      motion.play(story[giftIndex], scenes[giftIndex], 0);
      setGiftCopy('Pitanya terbuka… kejutannya masih menunggu ♡');
      if (soundtrack?.playing) soundtrack.accent();
      updateControls();
    },
    onHint: phase => {
      announcement.textContent = phase === 'ribbon' ? 'Geser bintang ke kanan untuk membuka pita.' : 'Angkat tutup hadiah ke atas untuk membukanya.';
    },
    onComplete: openGift
  });

  function setGiftCopy(text) {
    const paragraph=scenes[giftIndex].querySelector('.narrative-slot > p');
    paragraph.textContent=text;
    prepareWords(paragraph);
    enter(paragraph);
    announcement.textContent=text;
  }

  function updateControls() {
    const data = story[current];
    const beat = positions[current];
    const max = data.copy.length - 1;
    const atEnd=current===scenes.length-1&&beat===max;
    replayLink.hidden=!atEnd;
    stage.classList.toggle('is-finished',atEnd);
    let label = beat < max ? 'Lanjut' : data.next;
    let tap = 'Ketuk untuk lanjut';
    if (data.date && beat === 0) { label = 'Buka kenangan'; tap = 'Ketuk untuk membuka kenangan'; }
    if (data.id === 'keepsake' && beat === 0) { label = 'Satukan foto'; tap = 'Satukan kedua foto'; }
    if (data.id === 'keepsake' && beat === 1) { label = 'Lihat karyamu'; tap = 'Lihat karya buatanmu'; }
    if (current === giftIndex) {
      label = giftState === 'opened' ? data.next : game.phase === 'ribbon' ? 'Buka pita' : 'Angkat tutup';
      tap = giftState === 'opened' ? 'Ketuk untuk lanjut' : game.phase === 'ribbon' ? 'Geser pita ke kanan' : 'Angkat tutupnya';
    }
    if(current===cakeIndex){label=cakeGame.phase==='candles'?'Padamkan lilinnya':cakeGame.phase==='slice'?'Cicipi kuenya':data.next;tap=cakeGame.phase==='candles'?'Ketuk setiap api lilin':cakeGame.phase==='slice'?'Ketuk potongan kuenya':'Ketuk untuk lanjut';}
    if (atEnd) {tap='';label='Selesai';}
    document.querySelector('#next-label').textContent = busy ? 'Sebentar…' : label;
    document.querySelector('#tap-label').textContent = busy ? 'Sebentar…' : tap;
    nextButton.disabled = busy||atEnd;
    backButton.disabled = busy;
    backButton.hidden = current === 0 && beat === 0;
    document.querySelector('#chapter-counter').textContent = `${String(current + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
    document.querySelector('#chapter-name').textContent = data.chapter;
    const dots = document.querySelector('#beat-dots');
    dots.replaceChildren();
    dots.setAttribute('aria-label', `Bagian ${beat + 1} dari ${max + 1}`);
    for (let i = 0; i <= max; i++) dots.append(element('i', i <= beat ? 'is-filled' : ''));
    steps.forEach((step, index) => {
      step.classList.toggle('is-current', index === current);
      step.classList.toggle('is-complete', index < current);
      step.style.setProperty('--beat-progress', `${(beat + 1) / (max + 1) * 100}%`);
      if (index === current) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    document.querySelector('.app-shell').classList.toggle('is-busy', busy);
    stage.dataset.busy = String(busy);
    stage.setAttribute('aria-busy',String(busy));
  }

  function releaseMotion() {
    clearTimeout(unlockTimer);
    // Timers can finish before animation frames in a background tab. Restore
    // the exact CSS pose before accepting another tap in either case.
    motion.reset();
    if(story[current]?.id==='birth'&&positions[current]===2) {
      scenes[current].dataset.birthPhase='ready';
      announcement.textContent='12 Desember 2026. Putri berusia 23 tahun. Ketuk sekali lagi untuk melihat Putri hari ini.';
    }
    busy = false;
    if (story[current].id === 'keepsake' && positions[current] >= 2) scenes[current].classList.add('motion-settled');
    updateControls();
  }

  function lockMotion(duration) {
    clearTimeout(unlockTimer);
    if (reducedMotion.matches) return;
    busy = true;
    updateControls();
    unlockTimer = setTimeout(releaseMotion, duration);
  }

  function visibleAt(node, beat) {
    return beat >= Number(node.dataset.beat) && (!node.hasAttribute('data-until') || beat <= Number(node.dataset.until));
  }

  function enter(node) {
    if (node.parentElement?.classList.contains('narrative-slot')) {
      motion.incoming(node, current + positions[current]);
      return;
    }
    node.classList.remove('reveal-in', 'type-animate');
    if (reducedMotion.matches) return;
    void node.offsetWidth;
    node.classList.add('reveal-in', 'type-animate');
  }

  function setBeat(index, beat, animate = true) {
    const scene = scenes[index];
    const oldBeat = positions[index];
    positions[index] = beat;
    window.RewindLyrics?.setActive(story[index].id==='finale'&&beat===story[index].copy.length-1);
    scene.dataset.currentBeat = String(beat);
    scene.classList.remove('motion-settled');
    scene.classList.toggle('has-started', beat > 0);
    if (index === current) {
      document.documentElement.style.setProperty('--screen-color',story[index].color);
      document.documentElement.style.setProperty('--screen-ink',story[index].dark ? '#eee1f4' : '#493856');
      document.querySelector('meta[name="theme-color"]').content=story[index].color;
    }
    if (story[index].beatTitles) {
      const words=story[index].beatTitles[beat]||story[index].title;
      scene.querySelector('h1,h2').replaceChildren(document.createTextNode(words[0]),element('br'),element('em','',words[1]));
      scene.querySelector('.eyebrow').textContent=beat>=2?'23 tahun · 2026':story[index].eyebrow;
      scene.querySelector('.date-stamp').textContent=beat>=2?'2026 / 12 / 12':'2003 / 12 / 12';
    }
    const restoreBirth=story[index].id==='birth'&&beat<oldBeat;
    let motionDuration = animate && index === current ? motion.play(story[index], scene, beat,restoreBirth) : 0;
    const layout = scene.querySelector('.chapter-layout');
    layout.inert = Boolean(story[index].date && beat === 0);
    scene.querySelectorAll('[data-beat]').forEach(node => {
      clearTimeout(gateTimers.get(node));
      outgoing.get(node)?.cancel();
      outgoing.delete(node);
      const show = visibleAt(node, beat);
      const wasVisible = !node.hidden;
      if (node.classList.contains('date-gate')) {
        node.classList.remove('is-opening');
        if (show) node.hidden = false;
        else if (animate && wasVisible && !reducedMotion.matches) {
          node.classList.add('is-opening');
          const timer = setTimeout(() => { if (positions[index] > 0) node.hidden = true; }, 1000);
          gateTimers.set(node, timer);
        } else node.hidden = true;
        return;
      }
      if (show) {
        node.hidden = false;
        if (animate && !wasVisible) enter(node);
        else if (!animate) node.classList.remove('reveal-in', 'type-animate');
      } else if (animate && wasVisible && !reducedMotion.matches) {
        const animation = node.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});
        outgoing.set(node,animation);
        const finish = () => {
          if (outgoing.get(node) !== animation) return;
          if (!visibleAt(node,positions[index])) node.hidden = true;
          animation.cancel();
          outgoing.delete(node);
        };
        animation.finished.then(finish).catch(() => {});
        // Hidden or throttled tabs may stop animation frames while timers continue.
        // Finish the outgoing text anyway so returning never stacks old paragraphs.
        setTimeout(finish,180);
      } else node.hidden = true;
    });
    scene.querySelectorAll('[data-show]').forEach(node => {
      const show = beat >= Number(node.dataset.show) && (!node.hasAttribute('data-until') || beat <= Number(node.dataset.until));
      const incoming = node.hidden && show;
      node.hidden = !show;
      if (incoming && animate) enter(node);
    });
    if (story[index].visualLabels) scene.querySelector('[data-visual-label]').textContent = story[index].visualLabels[beat] || '';
    if (story[index].id === 'voice') {
      scene.querySelector('[data-voice-status]').textContent = beat >= 2 ? 'Sam tersambung' : 'Ruang di sylux';
      scene.querySelector('.voice-samer').setAttribute('aria-hidden',String(beat < 2));
      scene.querySelector('.voice-phone').setAttribute('aria-hidden',String(beat < 3));
    }
    if (story[index].id === 'birth') {
      scene.querySelector('.young-putri').setAttribute('aria-hidden',String(beat !== 1));
      scene.querySelector('.grown-putri').setAttribute('aria-hidden',String(beat < 3));
      scene.querySelector('.birth-years').setAttribute('aria-hidden',String(beat < 3));
      scene.querySelector('[data-age-count]').textContent='23';
    }
    if (story[index].id === 'beginning') {
      scene.querySelector('.account-wrong').setAttribute('aria-hidden',String(beat > 0));
      scene.querySelector('.account-correct').setAttribute('aria-hidden',String(beat < 2));
      scene.querySelector('.account-cancel').setAttribute('aria-hidden',String(beat !== 1));
      scene.querySelector('.account-confirm').setAttribute('aria-hidden',String(beat !== 2));
    }
    if (story[index].id === 'wishes') {
      scene.querySelector('[data-symbol]').innerHTML = motion.svg(['heart','chat','leaf'][beat]);
      scene.querySelector('[data-wish-number]').textContent = `${String(beat + 1).padStart(2,'0')} / 03`;
    }
    if (story[index].id === 'keepsake') {
      scene.querySelector('.merge-adults').setAttribute('aria-hidden', String(beat >= 2));
      scene.querySelector('.memory-complete').setAttribute('aria-hidden', String(beat < 2));
      if (!animate) {
        // Restoring a visited beat should show its settled composition.
        scene.classList.add('restore-beat');
        requestAnimationFrame(() => scene.classList.remove('restore-beat'));
      }
    }
    if (index === current) {
      updateControls();
      if (animate && story[index].date && oldBeat === 0 && beat === 1) motionDuration=Math.max(motionDuration,1100);
      if (animate && story[index].id === 'keepsake' && beat === 2) motionDuration=Math.max(motionDuration,1750);
      if (motionDuration) lockMotion(motionDuration);
    }
  }

  function goTo(index, bypassGiftForTest = false) {
    releaseMotion();
    let target = Math.max(0, Math.min(index, scenes.length - 1));
    if(target<scenes.length-3)endingPreview=false;
    const needCake=!bypassGiftForTest&&!endingPreview&&target>=giftIndex&&!cakeGame.completed;
    const needGift = !needCake&&!bypassGiftForTest && !endingPreview && target > giftIndex && giftState !== 'opened';
    if(needCake)target=cakeIndex;
    else if (needGift) target = giftIndex;
    if (target !== current) {
      scenes[current].hidden = true;
      scenes[current].classList.remove('is-active');
      current = target;
      const scene = scenes[current];
      setBeat(current,positions[current],false);
      scene.hidden = false;
      scene.classList.add('is-active');
      scene.scrollTop = 0;
      const introDuration=motion.play(story[current],scene,positions[current],true);
      const paragraph=scene.querySelector(`.narrative-slot>[data-beat="${positions[current]}"]`);
      if(paragraph)enter(paragraph);
      if(introDuration)lockMotion(introDuration);
      const focusTarget = story[current].date && positions[current] === 0 ? scene.querySelector('.date-gate') : scene.querySelector('h1,h2');
      focusTarget.focus({preventScroll:true});
      document.title = `${story[current].chapter} — Samer dan Putri`;
    }
    announcement.textContent = needCake?'Padamkan lilinnya dan cicipi kuenya dulu, lalu kita buka hadiahmu.':needGift ? 'Buka hadiahmu dulu, lalu kita lanjut.' : '';
    updateControls();
  }

  function speakBeat() {
    if(story[current].id==='birth'&&positions[current]===2){announcement.textContent=scenes[current].dataset.birthPhase==='ready'?'12 Desember 2026. Putri berusia 23 tahun. Ketuk sekali lagi untuk melihat Putri hari ini.':'Tahun-tahun bergerak menuju 2026.';return;}
    const line = story[current].copy[positions[current]];
    announcement.textContent = typeof line === 'string' ? line : line ? `${line.heading}. ${line.text}` : story[current].date?.label || '';
  }

  function next() {
    if (busy) return;
    const beat = positions[current];
    if(current===scenes.length-1&&beat===story[current].copy.length-1)return;
    if (!soundtrack?.playing && musicWanted) void beginMusic();
    if(current===cakeIndex&&!cakeGame.completed){cakeGame.nudge();return;}
    if (beat < story[current].copy.length - 1) {
      const fromRecord=story[current].id==='finale'&&beat===2?record.getBoundingClientRect():null;
      setBeat(current,beat+1);
      if(fromRecord)lockMotion(window.RewindLyrics?.openFromRecord(fromRecord)||0);
      if (soundtrack?.playing) soundtrack.accent(Boolean(story[current].date && beat === 0));
      speakBeat();
      if (story[current].id === 'birthday' && beat === 0) celebrate(28);
      if (story[current].id === 'finale' && beat === 0) celebrate(20);
      scenes[current].scrollTop = 0;
      return;
    }
    if (current === giftIndex && giftState !== 'opened') { game.nudge(); return; }
    goTo(current+1);
  }

  function previous() {
    if (busy) return;
    if (positions[current] > 0) { setBeat(current,positions[current]-1); speakBeat(); scenes[current].scrollTop=0; }
    else goTo(current-1);
  }

  function showLyricsForTest() {
    const finaleIndex=story.findIndex(chapter=>chapter.id==='finale');
    if(finaleIndex<0)return;
    goTo(finaleIndex,true);
    setBeat(current,story[current].copy.length-1,false);
    if(musicWanted)void beginMusic();
    speakBeat();
  }

  function showEndingForTest() {
    endingPreview=true;
    goTo(Math.max(0,scenes.length-3),true);
    setBeat(current,0,false);
    speakBeat();
  }

  function replay() {
    endingPreview=false;
    clearTimeout(giftTimer);
    cancelAnimationFrame(giftFrame);
    giftState = 'closed';
    giftBox.classList.remove('is-open');
    giftBox.setAttribute('aria-expanded','false');
    game.reset();
    cakeGame.reset();
    motion.reset();
    setGiftCopy(story[giftIndex].copy[0]);
    document.querySelector('#gift-amount').hidden = true;
    document.querySelector('#amount-counter').textContent = '0';
    confetti.replaceChildren();
    scenes.forEach((scene,index)=>setBeat(index,0,false));
    goTo(0);
  }

  function celebrate(count) {
    if (reducedMotion.matches) return;
    const colors=['#cfb7e7','#fff0d5','#dd8eaa','#a9cba9','#f0d287'];
    for(let i=0;i<count;i++) {
      const piece=element('i','confetti-piece');
      piece.style.left=`${Math.random()*100}%`;
      piece.style.background=colors[i%colors.length];
      piece.style.setProperty('--duration',`${2.4+Math.random()*1.3}s`);
      piece.style.setProperty('--delay',`${Math.random()*.4}s`);
      piece.style.setProperty('--drift',`${(Math.random()-.5)*170}px`);
      piece.style.setProperty('--spin',`${Math.random()*600}deg`);
      piece.addEventListener('animationend',()=>piece.remove(),{once:true});
      confetti.append(piece);
    }
  }

  function openGift() {
    if (giftState !== 'closed') return;
    giftState='opening';
    giftBox.classList.add('is-open');
    giftBox.setAttribute('aria-expanded','true');
    setGiftCopy('Terbuka! Ini hadiahmu, Putri ♡');
    lockMotion(3200);
    if(soundtrack?.playing) soundtrack.accent(true);
    giftTimer=setTimeout(()=>{
      document.querySelector('#gift-amount').hidden=false;
      const counter=document.querySelector('#amount-counter');
      const start=performance.now();
      const duration=reducedMotion.matches?0:1850;
      const format=new Intl.NumberFormat('id-ID');
      function tick(now) {
        const p=duration?Math.min(1,(now-start)/duration):1;
        counter.textContent=format.format(Math.round(GIFT_AMOUNT*(1-Math.pow(1-p,3))));
        if(p<1) giftFrame=requestAnimationFrame(tick);
        else {giftState='opened';game.opened();releaseMotion();setGiftCopy('Pilih sesuatu yang membuatmu tersenyum. Ini untukmu, dengan cinta.');announcement.textContent='Hadiahmu: 250.000 rupiah.';if(document.activeElement?.closest('[data-gift-interaction]'))stage.focus({preventScroll:true});celebrate(40);}
      }
      giftFrame=requestAnimationFrame(tick);
    },reducedMotion.matches?0:1150);
  }

  function updateSound() {
    const playing=Boolean(soundtrack?.playing);
    document.querySelector('.app-shell').classList.toggle('music-is-playing',playing);
    soundButton.setAttribute('aria-pressed',String(playing));
    soundButton.setAttribute('aria-label',playing?'Jeda musik':'Putar musik');
  }

  soundtrack?.audio.addEventListener('timeupdate',()=>{
    const audio=soundtrack.audio;
    songProgress.style.setProperty('--song-progress',String(Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration:0));
  });

  async function beginMusic() {
    if(!musicWanted||soundBusy||!soundtrack) return;
    soundBusy=true;
    try {await soundtrack.start();musicStarted=soundtrack.playing;}
    catch {announcement.textContent='Ketuk ikon suara untuk memutar musik.';}
    finally {soundBusy=false;updateSound();}
  }

  function syncMobileControls() {
    steps.forEach(step=>{step.tabIndex=mobile.matches?-1:0;step.setAttribute('aria-hidden',String(mobile.matches));});
    progress.setAttribute('aria-hidden',String(mobile.matches));
  }

  nextButton.addEventListener('click',next);
  backButton.addEventListener('click',previous);
  document.querySelector('.brand').addEventListener('click',event=>{event.preventDefault();if(!busy) goTo(0);});
  steps.forEach((step,index)=>step.addEventListener('click',()=>{
    if(busy||mobile.matches) return;
    if(index===current) setBeat(current,0,false);
    else goTo(index);
  }));
  soundButton.addEventListener('click',async()=>{
    if(soundBusy) return;
    if(soundtrack?.playing){musicWanted=false;soundtrack.pause();updateSound();}
    else {musicWanted=true;await beginMusic();}
  });
  stage.addEventListener('click',event=>{
    if(event.target.closest('button,a')||performance.now()<ignoreClickUntil) return;
    if(story[current].id==='finale'&&positions[current]===2)return;
    next();
  });
  stage.addEventListener('birthday-arrival',()=>{if(soundtrack?.playing)soundtrack.accent(true);});
  stage.addEventListener('pointerdown',event=>{
    if(event.target.closest('button,a')) return;
    if(!musicStarted&&musicWanted)void beginMusic();
    pointerStart={x:event.clientX,y:event.clientY};
  },{passive:true});
  stage.addEventListener('pointerup',event=>{
    if(!pointerStart) return;
    const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;
    pointerStart=null;
    if(Math.abs(dx)>12||Math.abs(dy)>12) ignoreClickUntil=performance.now()+400;
    if(event.pointerType==='mouse'||Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.6) return;
    if(dx<0) next();else previous();
  },{passive:true});
  stage.addEventListener('pointercancel',()=>{pointerStart=null;ignoreClickUntil=performance.now()+400;});
  document.addEventListener('keydown',event=>{
    if(document.documentElement.classList.contains('is-loading'))return;
    if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||/INPUT|TEXTAREA|SELECT/.test(event.target.tagName))return;
    if(event.key==='8'||event.code==='Numpad8') {event.preventDefault();showLyricsForTest();return;}
    if(event.key==='6'||event.code==='Numpad6') {event.preventDefault();showEndingForTest();return;}
    if(event.target.closest('[data-gift-interaction]'))return;
    if(event.key==='ArrowRight'){event.preventDefault();next();}
    if(event.key==='ArrowLeft'){event.preventDefault();previous();}
    if(event.key==='Home'&&!busy){event.preventDefault();goTo(0);}
    if((event.key===' '||event.key==='Enter')&&!event.target.closest('button,a')){event.preventDefault();next();}
  });
  document.addEventListener('visibilitychange',async()=>{
    if(!soundtrack)return;
    if(document.hidden)soundtrack.pause(true);else if(musicStarted&&musicWanted)await beginMusic();
    updateSound();
  });
  window.addEventListener('pagehide',()=>soundtrack?.pause(true));
  mobile.addEventListener('change',syncMobileControls);
  reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches&&giftState!=='opening')releaseMotion();});
  scenes.forEach((scene,index)=>setBeat(index,0,false));
  syncMobileControls();
  updateControls();
  updateSound();
  const openStory=()=>lockMotion(motion.play(story[0],scenes[0],0,true));
  if(document.documentElement.classList.contains('is-loading'))document.addEventListener('rewind-ready',openStory,{once:true});
  else openStory();
})();
