const MAILBOX = 'lucasgomes.dados@gmail.com';
const HOME = 'https://euolucasgomes.github.io/lgl-automacoes-portfolio/';
const CONVERTER = HOME + 'converter/';
const SYSTEMS = ['Domínio','Alterdata','Contmatic','SCI','Fortes','Outro / não sei'];
const MINUTE = 60 * 1000;
const DAY = 1440 * MINUTE;
const VISITS = ['visita','demo_concluida','teste_concluido','clique_avaliacao'];

function doPost(e) {
  const p = e.parameter;
  const reply = ok => ContentService.createTextOutput(ok ? 'ok' : 'erro');
  if (p.form !== 'lgl-v2' || p.website || !/^[01]$/.test(p.aceite)) return reply(false);
  const nome = String(p.nome || '').trim();
  if (!nome || nome.length > 100 || /[\r\n<>]/.test(nome)) return reply(false);
  try {
    const email = normalizeEmail_(p.email);
    return withLock_(() => {
      const old = findContact_(email)?.data;
      const allow = p.aceite === '1' && !/(?:alldax|appel\.com\.br$|amcw|@amccontab)/i.test(email);
      // Never overwrite an existing identity, restart a cancelled sequence or duplicate a grant.
      if (old && (!allow || old.marketing || old.grants.length)) return reply(true);
      const props = PropertiesService.getScriptProperties();
      const count = read_(props, 'formLimit') || {};
      const day = dayKey_();
      const n = count.day === day ? count.n : 0;
      if (n >= 300) return reply(false);
      write_(props, 'formLimit', {day, n:n + 1});
      storeContact_(email, old || {nome}, allow, true);
      return reply(true);
    });
  } catch (_) { return reply(false); }
}

function doGet(e) {
  if (e.parameter.admin === '1') {
    requireOwner_();
    return HtmlService.createHtmlOutputFromFile('Configuracao').setTitle('LGL Convert | Configuração');
  }
  if (VISITS.includes(e.parameter.evento)) {
    try {
      recordEvent_(e.parameter.evento);
    } catch (_) {
      // A contagem é independente do conversor.
    }
    return ContentService.createTextOutput('');
  }
  const page = HtmlService.createTemplateFromFile('Cadastro');
  page.nonce = /^[0-9a-f]{48}$/.test(e.parameter.sessao || '') ? e.parameter.sessao : '';
  page.unsubscribe = e.parameter.cancelar === '1';
  return page.evaluate().setTitle('LGL Convert | Confirmar e-mail');
}

function solicitaCodigo(email, unsubscribe) {
  email = normalizeEmail_(email);
  const key = emailKey_(email);
  let code;
  const props = PropertiesService.getScriptProperties();
  withLock_(() => {
    const now = Date.now();
    const old = read_(props, 'otp:' + key);
    if (old && old.sent + 2 * MINUTE > now) throw Error('Aguarde dois minutos antes de pedir outro código.');
    const daily = read_(props, 'otpLimit') || {day: '', count: 0};
    const day = dayKey_();
    if (daily.day !== day) { daily.day = day; daily.count = 0; }
    if (daily.count >= 40 || MailApp.getRemainingDailyQuota() <= 15) {
      throw Error('Limite de códigos atingido. Tente novamente mais tarde.');
    }
    if (unsubscribe && !findContact_(email)) return;
    daily.count += 1;
    props.setProperty('otpLimit', JSON.stringify(daily));
    code = Utilities.getUuid().replace(/-/g, '').slice(0,8).toUpperCase();
    write_(props, 'otp:' + key, {hash: otpHash_(email, code), sent: now, tries: 0});
  });
  if (code) {
    MailApp.sendEmail(email, 'Seu código de acesso ao LGL Convert',
      'Seu código é ' + code + '. Ele expira em 10 minutos.\n\nSe não solicitou este acesso, ignore a mensagem.',
      {name:'Lucas | LGL Labs', replyTo:MAILBOX});
  }
}

function confirmaCodigo(email, code, unsubscribe) {
  email = normalizeEmail_(email);
  code = String(code || '').trim().toUpperCase();
  const key = emailKey_(email);
  const props = PropertiesService.getScriptProperties();
  return withLock_(() => {
    const otp = read_(props, 'otp:' + key);
    if (!otp || otp.sent + 10 * MINUTE <= Date.now() || otp.tries >= 5) {
      throw Error('Código expirado ou indisponível. Solicite um novo código.');
    }
    if (otp.hash !== otpHash_(email, code)) {
      otp.tries += 1;
      write_(props, 'otp:' + key, otp);
      throw Error('Código incorreto.');
    }
    props.deleteProperty('otp:' + key);
    const contact = findContact_(email);
    if (unsubscribe) {
      if (contact?.data.marketing) storeContact_(email, contact.data, false);
      return {cancelled: true};
    }
    const ticket = random_();
    write_(props, 'ticket:' + ticket, {email, until: Date.now() + 30 * MINUTE});
    const data = contact?.data;
    return {ticket, profile: data ? {
      nome:data.nome, escritorio:data.escritorio, sistema:data.sistema, marketing:data.marketing,
    } : null};
  });
}

function salvaCadastro(ticket, data, nonce) {
  if (!/^[0-9a-f]{64}$/.test(String(ticket)) || !/^[0-9a-f]{48}$/.test(String(nonce || ''))) {
    throw Error('A sessão expirou. Confirme seu e-mail novamente.');
  }
  const nome = String(data.nome || '').trim();
  const escritorio = String(data.escritorio || '').trim();
  const sistema = String(data.sistema || '');
  if (!nome || nome.length > 100 || !escritorio || escritorio.length > 150 || !SYSTEMS.includes(sistema)) {
    throw Error('Revise o nome, o escritório e o sistema contábil.');
  }
  const props = PropertiesService.getScriptProperties();
  return withLock_(() => {
    const login = read_(props, 'ticket:' + ticket);
    if (!login || login.until <= Date.now()) throw Error('A sessão expirou. Confirme seu e-mail novamente.');
    const expires = Date.now() + 60 * MINUTE;
    const payload = nonce + '.' + expires;
    const sig = Utilities.computeRsaSha256Signature(payload, required_('LGL_SIGNING_KEY').replace(/\\n/g,'\n'));
    storeContact_(login.email, {nome, escritorio, sistema}, data.marketing === true);
    props.deleteProperty('ticket:' + ticket);
    return CONVERTER + '#acesso=' + payload + '.' + Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '');
  });
}

function configurarLgl(endpoint, privateKey, publicKey) {
  requireOwner_();
  const own = (ScriptApp.getService().getUrl() || '').replace(/\/dev$/, '/exec');
  if (endpoint !== own || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
    throw Error('Informe o endereço /exec desta implantação.');
  }
  return withLock_(() => {
    const props = PropertiesService.getScriptProperties();
    const saved = props.getProperty('LGL_PUBLIC_KEY');
    if (saved) return saved;
    if (typeof privateKey !== 'string' || privateKey.length > 2500 ||
        typeof publicKey !== 'string' || !/^[A-Za-z0-9+/=]{300,600}$/.test(publicKey)) {
      throw Error('Chave inválida.');
    }
    Utilities.computeRsaSha256Signature('LGL Convert', privateKey);
    props.setProperties({LGL_SIGNING_KEY:privateKey, LGL_PUBLIC_KEY:publicKey, LGL_PUBLIC_URL:endpoint});
    return publicKey;
  });
}

function prepararLgl() {
  requireOwner_();
  setupLgl_();
}

function testarEnviosLgl() {
  requireOwner_();
  rotinasLgl_();
}

function ativarCadenciaLgl() {
  requireOwner_();
  if (!ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'rotinasLgl_')) {
    ScriptApp.newTrigger('rotinasLgl_').timeBased().everyHours(1).create();
  }
}

function requireOwner_() {
  if (Session.getActiveUser().getEmail().toLowerCase() !== MAILBOX) {
    throw Error('Apenas a conta da LGL pode administrar esta rotina.');
  }
}

function setupLgl_() {
  if (Session.getEffectiveUser().getEmail().toLowerCase() !== MAILBOX) throw Error('Use a conta Gmail da LGL.');
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('OTP_SECRET')) props.setProperty('OTP_SECRET', random_());
  let storeId = props.getProperty('LGL_STORE_ID');
  if (!storeId) {
    const store = SpreadsheetApp.create('LGL Convert — cadastros e consentimentos');
    storeId = store.getId();
    props.setProperty('LGL_STORE_ID', storeId);
  }
  const store = SpreadsheetApp.openById(storeId);
  const tables = {
    Cadastros:['Chave','Cadastro'],
    Consentimentos:['Chave','Autorizado','Versão','Data e hora'],
    Eventos:['Dia','Evento','Quantidade'],
  };
  for (const [name, headers] of Object.entries(tables)) {
    if (store.getSheetByName(name)) continue;
    store.insertSheet(name).appendRow(headers).setFrozenRows(1);
  }
}

function rotinasLgl_() {
  if (Session.getEffectiveUser().getEmail().toLowerCase() !== MAILBOX) throw Error('Use a conta Gmail da LGL.');
  const props = PropertiesService.getScriptProperties();
  const endpoint = required_('LGL_PUBLIC_URL');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) throw Error('URL pública inválida.');
  const limit = Math.min(5, Math.max(0, MailApp.getRemainingDailyQuota() - 10));
  withLock_(() => {
    const now = Date.now();
    for (const [key, value] of Object.entries(props.getProperties())) {
      if (key.startsWith('otp:') && JSON.parse(value).sent + 10 * MINUTE <= now) props.deleteProperty(key);
      if (key.startsWith('ticket:') && JSON.parse(value).until <= now) props.deleteProperty(key);
    }
  });
  for (let i = 0; i < limit; i++) {
    const job = withLock_(reserveMail_);
    if (!job) return;
    const delivered = sendJob_(job, endpoint);
    withLock_(() => finishMail_(job, delivered));
  }
}

function sendJob_(job, endpoint) {
  const { contact, stage } = job;
  const first = contact.nome.split(/\s+/)[0];
  const messages = [
    ['LGL Convert | Autorização comercial registrada', 'Nome: ' + contact.nome +
      '\nE-mail informado: ' + contact.email + '\nAutorizado em: ' + new Date(job.grant.at).toISOString()],
    ['Menos digitação no próximo fechamento', 'Olá, ' + first + '! Aqui é o Lucas, da LGL Labs. Se sua equipe redigita lançamentos para o Domínio, teste o LGL Convert com uma amostra fictícia. A demo mostra o TXT e o que precisa ser conferido. Assim você consegue avaliar onde pode sobrar tempo para revisar o fechamento.\n\nTestar a demonstração: ' + CONVERTER + '#teste'],
    ['O que toma mais tempo no seu fechamento?', 'Olá, ' + first + '! Qual parte do fechamento mais ocupa sua equipe hoje: organizar os extratos, redigitar os lançamentos ou revisar pendências? Me responda com a etapa que mais pesa. A partir dela, posso sugerir o que faz sentido testar em um lote.'],
    ['Vale testar em uma empresa ou competência?', 'Olá, ' + first + '! Podemos começar com um piloto pago em uma empresa ou competência. Você envia os extratos ou planilhas do fechamento. A LGL aplica as regras combinadas e devolve o TXT para conferência e importação no Domínio, com as pendências separadas. Assim sua equipe compara o esforço com o fluxo atual antes de decidir sobre o mensal.\n\nAvaliar o piloto: ' + HOME + '?interesse=mensal#avaliacao'],
  ];
  const [subject, body] = messages[stage];
  if (stage && !withLock_(() => {
    const current = findContact_(contact.email)?.data;
    return current?.marketing && current.grants.at(-1)?.id === job.grant.id;
  })) return false;
  MailApp.sendEmail({
    to: stage ? contact.email : MAILBOX, subject,
    body: body + (stage ? '\n\nCancelar comunicações: ' + endpoint + '?cancelar=1' : ''),
    name:'Lucas | LGL Labs', replyTo:MAILBOX,
  });
  return true;
}

function reserveMail_() {
  const sheet = sheet_('Cadastros');
  const rows = sheet.getDataRange().getValues().slice(1);
  const now = Date.now();
  for (let stage = 0; stage <= 3; stage++) {
    for (const [index, [key, value]] of rows.entries()) {
      const contact = JSON.parse(value);
      const active = contact.marketing ? contact.grants.at(-1) : null;
      const grants = stage ? (active ? [active] : []) : contact.grants;
      for (const grant of grants) {
        if (grant.sent[stage]) continue;
        const previous = grant.sent[stage - 1];
        const delay = stage === 2 ? 3 * DAY : stage === 3 ? 4 * DAY : 0;
        if (stage && !(typeof previous === 'number' && previous + delay <= now)) continue;
        grant.sent[stage] = 'reservado';
        sheet.getRange(index + 2, 2).setValue(JSON.stringify(contact));
        return {key, contact, grant, stage};
      }
    }
  }
  return null;
}

function finishMail_(job, delivered) {
  const record = findContact_(job.contact.email);
  const grant = record?.data.grants.find(item => item.id === job.grant.id);
  if (grant && grant.sent[job.stage] === 'reservado') {
    grant.sent[job.stage] = delivered ? Date.now() : 'cancelado';
    sheet_('Cadastros').getRange(record.row, 2).setValue(JSON.stringify(record.data));
  }
}

function storeContact_(email, profile, marketing, simple = false) {
  const record = findContact_(email);
  const prior = record?.data;
  const now = Date.now();
  const grants = prior?.grants || [];
  const changed = prior?.marketing !== marketing;
  if (changed && marketing) grants.push({id:Utilities.getUuid(), at:now, sent:[]});
  const data = {
    nome:profile.nome, escritorio:profile.escritorio, sistema:profile.sistema,
    email, marketing, grants, confirmadoEm:prior?.confirmadoEm || (simple || !marketing ? null : now), atualizadoEm:now,
  };
  const sheet = sheet_('Cadastros');
  const key = emailKey_(email);
  if (record) sheet.getRange(record.row, 2).setValue(JSON.stringify(data));
  else sheet.appendRow([key, JSON.stringify(data)]);
  if (changed) sheet_('Consentimentos').appendRow([key, marketing, simple ? 'lgl-convert-v2' : 'lgl-convert-v1', new Date(now)]);
}

function findContact_(email) {
  const sheet = sheet_('Cadastros');
  const cell = sheet.getRange('A:A').createTextFinder(emailKey_(email)).matchEntireCell(true).findNext();
  return cell ? {row:cell.getRow(), data:JSON.parse(sheet.getRange(cell.getRow(), 2).getValue())} : null;
}

function recordEvent_(event) {
  withLock_(() => {
    const sheet = sheet_('Eventos');
    const day = dayKey_();
    const rows = sheet.getDataRange().getDisplayValues();
    const row = rows.findIndex(([d, kind]) => d === day && kind === event);
    if (row < 0) sheet.appendRow([day,event,1]);
    else sheet.getRange(row + 1, 3).setValue(Number(rows[row][2]) + 1);
  });
}

function sheet_(name) { return SpreadsheetApp.openById(required_('LGL_STORE_ID')).getSheetByName(name); }
function required_(key) {
  const value = PropertiesService.getScriptProperties().getProperty(key);
  if (!value) throw Error('Serviço indisponível. Tente novamente mais tarde.');
  return value;
}
function normalizeEmail_(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 200 || !/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) {
    throw Error('Informe um e-mail profissional válido.');
  }
  return email;
}
function withLock_(action) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return action(); } finally { lock.releaseLock(); }
}
function emailKey_(email) { return 'email:' + otpHash_(email, ''); }
function otpHash_(email, code) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(email + ':' + code, required_('OTP_SECRET')));
}
function random_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function dayKey_() { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', "'d'yyyy-MM-dd"); }
function read_(props,key) { return JSON.parse(props.getProperty(key) || 'null'); }
function write_(props,key,value) { props.setProperty(key,JSON.stringify(value)); }
