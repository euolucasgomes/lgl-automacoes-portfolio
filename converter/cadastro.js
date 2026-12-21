'use strict';

(() => {
  const { googleWebApp, publicKeySpki } = window.LGL_CONVERT;
  const access = document.getElementById('accessLink');
  const status = document.getElementById('accessStatus');
  const uploadStatus = document.getElementById('loadstatus');
  const file = document.getElementById('file');
  const drop = document.getElementById('drop');
  const manage = document.getElementById('manageAccess');
  let accessUntil = 0;
  const enabled = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(googleWebApp) && publicKeySpki;
  const unlocked = () => Date.now() < accessUntil;
  const event = (kind) => {
    if (enabled) void fetch(googleWebApp + '?evento=' + encodeURIComponent(kind), {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer',
    }).catch(() => {});
  };
  window.lglCadastro = { unlocked, event };

  function updateAccess() {
    const ready = unlocked();
    file.disabled = !ready;
    drop.hidden = !ready;
    access.hidden = ready;
  }

  if (!enabled) {
    status.textContent = uploadStatus.textContent = 'O cadastro está indisponível nesta versão. Você pode testar a demonstração com dados fictícios.';
    return;
  }

  function openCadastro(event) {
    event.preventDefault();
    try {
      const nonce = [...crypto.getRandomValues(new Uint8Array(24))]
        .map(value => value.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem('lgl.pending', nonce);
      uploadStatus.textContent = 'Abrindo a confirmação por e-mail…';
      const cadastro = new URL(googleWebApp);
      cadastro.searchParams.set('authuser', '0');
      cadastro.searchParams.set('sessao', nonce);
      location.assign(cadastro.href);
    } catch {
      status.textContent = uploadStatus.textContent =
        'Abra o conversor em um navegador que permita armazenar a sessão e tente novamente.';
    }
  }

  for (const link of [access, manage]) {
    link.addEventListener('click', openCadastro);
  }
  manage.hidden = false;
  event('visita');
  for (const link of document.querySelectorAll('#cta, [data-avaliacao]')) {
    link.addEventListener('click', () => event('clique_avaliacao'));
  }

  const bytes = base64 => Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const hash = new URLSearchParams(location.hash.slice(1));
  const incoming = hash.get('acesso');

  async function restoreAccess() {
    const pending = sessionStorage.getItem('lgl.pending');
    const token = incoming || sessionStorage.getItem('lgl.access');
    if (!token) return;

    const [nonce, signedExpiry, signature] = token.split('.');
    const expires = Number(signedExpiry);
    const expected = incoming ? pending : sessionStorage.getItem('lgl.verifiedNonce');
    if (!signature || !nonce || nonce !== expected || !Number.isSafeInteger(expires) || expires <= Date.now()) {
      throw new Error('Acesso expirado ou inválido');
    }

    const algorithm = {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'};
    const key = await crypto.subtle.importKey('spki', bytes(publicKeySpki), algorithm, false, ['verify']);
    const message = new TextEncoder().encode(nonce + '.' + signedExpiry);
    if (!await crypto.subtle.verify(algorithm.name, key, bytes(signature), message)) {
      throw new Error('Assinatura inválida');
    }

    sessionStorage.setItem('lgl.access', token);
    sessionStorage.setItem('lgl.verifiedNonce', nonce);
    sessionStorage.removeItem('lgl.pending');
    accessUntil = expires;
    updateAccess();
    status.textContent = 'E-mail confirmado. Sua planilha está liberada nesta sessão.';
    if (incoming) {
      history.replaceState(null, '', location.pathname + location.search + '#drop');
      uploadStatus.textContent = 'E-mail confirmado. Selecione seu arquivo XLSX.';
      drop.focus({preventScroll: true});
      drop.scrollIntoView({block: 'center'});
    }
    setTimeout(() => {
      updateAccess();
      status.textContent = uploadStatus.textContent = 'Sua sessão expirou. Confirme seu e-mail novamente.';
    }, expires - Date.now() + 100);
  }
  restoreAccess().catch(() => {
    accessUntil = 0;
    updateAccess();
    if (incoming) {
      history.replaceState(null, '', location.pathname + location.search);
      access.focus();
    }
    status.textContent = uploadStatus.textContent =
      'Não foi possível validar a sessão. Confirme seu e-mail novamente nesta mesma aba.';
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && uploadStatus.textContent === 'Abrindo a confirmação por e-mail…') {
      uploadStatus.textContent = '';
    }
  });
})();
