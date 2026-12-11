/* Reveal the story only after every used image, song and lyric file is ready. */
(() => {
  'use strict';
  const root=document.documentElement,shell=document.querySelector('.app-shell');
  const loader=document.querySelector('#story-loader'),status=loader.querySelector('[role="status"]');
  const progress=loader.querySelector('progress'),retry=loader.querySelector('button');
  let preparing=false;
  const imageReady=async image=>{
    image.loading='eager';
    if(typeof image.decode==='function')await image.decode();
    else if(!image.complete)await new Promise((resolve,reject)=>{
      image.addEventListener('load',resolve,{once:true});
      image.addEventListener('error',reject,{once:true});
    });
    if(!image.naturalWidth)throw new Error('Foto belum berhasil dimuat.');
  };
  async function prepareAudio() {
    const audio=document.querySelector('#background-music');
    if(audio.dataset.prepared==='true')return;
    // A full local copy avoids relying on the browser's partial audio preload.
    const response=await fetch('assets/MUSIC.mp3');
    if(!response.ok)throw new Error('Musik belum berhasil dimuat.');
    const blob=await response.blob();
    const url=URL.createObjectURL(blob);
    try {
      await new Promise((resolve,reject)=>{
        const loaded=()=>{cleanup();resolve();};
        const failed=()=>{cleanup();reject(new Error('Musik belum bisa diputar.'));};
        const cleanup=()=>{audio.removeEventListener('canplaythrough',loaded);audio.removeEventListener('error',failed);};
        audio.addEventListener('canplaythrough',loaded);
        audio.addEventListener('error',failed);
        audio.preload='auto';audio.src=url;audio.load();
      });
      audio.dataset.prepared='true';
    } catch(error) {URL.revokeObjectURL(url);throw error;}
  }
  async function prepare() {
    if(preparing)return;
    preparing=true;retry.hidden=true;status.textContent='Menyiapkan cerita untukmu…';
    const images=[...document.querySelectorAll('.app-shell img')];
    const tasks=[...images.map(image=>()=>imageReady(image)),prepareAudio,()=>document.fonts.ready,()=>window.RewindLyrics.ready];
    progress.max=tasks.length;progress.value=0;
    try {
      await Promise.all(tasks.map(async task=>{await task();progress.value+=1;}));
      shell.inert=false;
      root.classList.remove('is-loading');
      loader.hidden=true;
      document.dispatchEvent(new CustomEvent('rewind-ready'));
    } catch {
      status.textContent='Ada yang belum selesai dimuat. Coba lagi, ya.';
      retry.hidden=false;
      // A failed LRC request can be retried without restarting the whole page.
      retry.onclick=()=>{window.RewindLyrics.ready=window.RewindLyrics.load();prepare();};
    } finally {preparing=false;}
  }
  prepare();
})();
