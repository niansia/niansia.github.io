(() => {
  const html=document.documentElement;
  try {
    const name=localStorage.getItem('niansia-theme');
    html.dataset.mode=localStorage.getItem('today-mode')||
      ((name?['dark','retro','yozakura','glass-night'].includes(name):matchMedia('(prefers-color-scheme:dark)').matches)?'dark':'light');
    if(localStorage.getItem('niansia-type-mode')==='readable')html.dataset.typeMode='readable';
  }catch{html.dataset.mode='light';}
})();
