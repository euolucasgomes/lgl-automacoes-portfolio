'use strict';
(() => {
  const url = window.LGL_CONVERT.googleWebApp;
  const form = document.querySelector('#lead');
  const workspace = document.querySelector('.workspace');
  const status = document.querySelector('#feedback');
  const btn = form.querySelector('button');
  let ready = false;
  const event = kind => {
    fetch(url+'?evento='+encodeURIComponent(kind), {mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{});
  };
  window.lglCadastro = {unlocked:()=>ready,event};
  event('visita');
  document.querySelectorAll('#cta, [data-avaliacao]').forEach(link=>link.addEventListener('click',()=>event('clique_avaliacao')));
  function open(start) {
    ready = true;
    form.hidden = true;
    workspace.hidden = false;
    document.querySelector('#file').disabled = false;
    document.querySelector('#drop').hidden = false;
    if(start) {
      document.querySelector('#demo').click();
      workspace.scrollIntoView({block:'start'});
    }
  }
  try { if(Number(sessionStorage.getItem('lgl.simple'))>Date.now()) open(false); } catch {}
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(btn.disabled || ready) return;
    const fields = form.elements;
    const nome = fields.nome.value.trim();
    const email = fields.email.value.trim();
    if (!nome || /[<>]/.test(nome) || !/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
      status.textContent='Confira o nome e o endereço de e-mail.';return;
    }
    btn.disabled=true;
    btn.textContent='Liberando…';
    status.textContent='';
    try {
      const body=new URLSearchParams({form:'lgl-v2',nome,email,aceite:fields.aceite.checked?'1':'0',website:fields.website.value});
      const res=await fetch(url,{method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
      if (!res.ok || (await res.text()).trim()!=='ok') throw Error();
      try { sessionStorage.setItem('lgl.simple',String(Date.now()+3600000)); } catch {}
      form.reset();
      open(true);
    } catch {
      status.textContent='Não foi possível liberar o teste. Confira os dados e tente novamente.';
    } finally {btn.disabled=false;btn.textContent='Testar agora →';}
  });
})();