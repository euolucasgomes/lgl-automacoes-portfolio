const rows = [...document.querySelectorAll('#transactions tr')];
const download = document.querySelector('#csv');
let sampleUrl;

document.querySelector('#run').addEventListener('click', () => {
  const accepted = [];
  const issues = document.querySelector('#issues');
  issues.replaceChildren();

  for (const row of rows) {
    const cells = [...row.cells].map(cell => cell.textContent.trim());
    const [reference, , , account] = cells;
    row.toggleAttribute('data-pending', !account);
    if (account) {
      accepted.push(cells);
    } else {
      const item = document.createElement('li');
      item.textContent = reference + ' — ' + issues.dataset.issue;
      issues.append(item);
    }
  }

  document.querySelector('#ready').textContent = accepted.length;
  document.querySelector('#pending').textContent = rows.length - accepted.length;
  document.querySelector('#result').hidden = false;
  const header = 'reference,date,amount,account_code';
  const text = [header, ...accepted.map(record => record.join(','))].join('\r\n') + '\r\n';
  if (sampleUrl) URL.revokeObjectURL(sampleUrl);
  sampleUrl = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  download.href = sampleUrl;
});
