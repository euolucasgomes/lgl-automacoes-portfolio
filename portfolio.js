const examples = {
  dominio: {
    demo: 4,
    stages: [
      ['extrato_abril.csv', 'Extrato de entrada', 'O escritório envia o extrato e informa as regras da empresa.', [
        ['Recebimento F001', 'R$ 850,00'],
        ['Tarifa T002', '−R$ 12,50'],
        ['Compra P003', '−R$ 125,00'],
      ]],
      ['conferencia.csv', 'O que precisa de revisão?', 'Cada lançamento precisa de um documento ou uma regra que sustente a classificação.', [
        ['Movimentos com suporte', '4 de 6', 'ready'],
        ['Compra P003', 'Vincular nota', 'pending'],
        ['Duplicata D006', 'Confirmar baixa', 'pending'],
      ]],
      ['lancamentos.txt', 'TXT para revisar', 'Com as pendências resolvidas, a amostra fica pronta para conferir o layout.', [
        ['Lançamentos conferidos', '6 de 6', 'ready'],
        ['Débitos e créditos', 'R$ 1.797,40 cada'],
        ['Cód. do histórico no exemplo', 'Em branco'],
      ]],
    ],
  },
  bling: {
    demo: 0,
    stages: [
      ['catalogo.csv', 'Catálogo do fornecedor', 'Códigos, descrições e preços chegam escritos de formas diferentes.', [
        ['Código original', ' ac-01'],
        ['Descrição original', 'CANeca  verde'],
        ['Preço original', 'R$ 29,9'],
      ]],
      ['validacao.csv', 'Preços e códigos conferidos', 'Cada produto válido precisa de um código único e de um preço.', [
        ['Produtos válidos', '4 de 6', 'ready'],
        ['AC-01 na linha 4', 'Código duplicado', 'pending'],
        ['LT-03', 'Preço ausente', 'pending'],
      ]],
      ['produtos_saida.csv', 'Catálogo padronizado', 'Os itens aprovados seguem para o CSV. As exceções ficam no relatório.', [
        ['Código padronizado', 'AC-01'],
        ['Descrição padronizada', 'Caneca verde'],
        ['Preço padronizado', '29,90', 'ready'],
      ]],
    ],
  },
  rd: {
    demo: 2,
    stages: [
      ['leads_feira.csv', 'Contatos de entrada', 'A lista traz telefone, e-mail e a origem de cada contato.', [
        ['Nome', 'ANA LUZ'],
        ['E-mail', 'ANA@EXAMPLE.TEST'],
        ['Origem', 'Feira'],
      ]],
      ['validacao.csv', 'Cadastros com conflito', 'A validação organiza os contatos e aponta os registros que precisam de atenção.', [
        ['Cadastros válidos', '4 de 6', 'ready'],
        ['Ana Luz', 'Telefones em conflito', 'pending'],
        ['Lia Reis', 'E-mail inválido', 'pending'],
      ]],
      ['rd_marketing_saida.csv', 'Lista pronta para revisar', 'A saída preserva a origem do lead e mantém os conflitos no relatório.', [
        ['Contato', 'Ana Luz'],
        ['E-mail padronizado', 'ana@example.test'],
        ['Origem preservada', 'Feira', 'ready'],
      ]],
    ],
  },
};

const workbench = document.querySelector('.workbench');
const screen = document.getElementById('workbench-screen');
const nextStep = document.getElementById('next-step');
const systemButtons = workbench.querySelectorAll('[data-system]');
const stepButtons = workbench.querySelectorAll('[data-step]');
const nextLabels = ['Ver conferência →', 'Ver entrega →', 'Voltar à entrada ↺'];
let system = 'dominio';
let step = 0;

function showExample() {
  const [filename, title, description, rows] = examples[system].stages[step];
  const file = document.createElement('span');
  const heading = document.createElement('h3');
  const intro = document.createElement('p');
  const list = document.createElement('dl');

  file.className = 'example-file';
  file.textContent = filename;
  heading.textContent = title;
  intro.textContent = description;
  list.className = 'example-data';

  for (const [label, value, status = ''] of rows) {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    detail.className = status;
    row.append(term, detail);
    list.append(row);
  }

  screen.replaceChildren(file, heading, intro, list);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    screen.animate([{ opacity: .65, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 170 });
  }
  for (const button of systemButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.system === system));
  }
  for (const button of stepButtons) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.step) === step));
  }
  nextStep.textContent = nextLabels[step];
}

for (const button of systemButtons) {
  button.addEventListener('click', () => {
    system = button.dataset.system;
    step = 0;
    showExample();
  });
}

for (const button of stepButtons) {
  button.addEventListener('click', () => {
    step = Number(button.dataset.step);
    showExample();
  });
}

nextStep.addEventListener('click', () => {
  step = (step + 1) % stepButtons.length;
  showExample();
});

for (const action of document.querySelectorAll('[data-demo-link]')) {
  action.addEventListener('click', () => {
    const demo = examples[system].demo;
    const activeButton = document.querySelector('#tabs [aria-pressed="true"]');
    const targetButton = document.querySelectorAll('#tabs button')[demo];
    if (activeButton !== targetButton) targetButton.click();
  });
}

document.getElementById('example-sheet').addEventListener('click', () => {
  const header = ['Data', 'Débito', 'Crédito', 'Valor', 'Código do histórico', 'Histórico complementar', 'Campo 7', 'Campo 8', 'Campo 9', 'Campo 10'];
  const rows = montarTxtContabil(ledger).texto.trimEnd().split('\r\n').map(line => line.split(';'));
  download('LGL_DOMINIO_PLANILHA_EXEMPLO.csv', dataToCSV(header, rows), 'text/csv;charset=utf-8');
});

for (const element of workbench.querySelectorAll('[data-interactive]')) {
  element.hidden = false;
}
