export const money = value => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:2}).format(value);
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
export const sum = records => records.reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
export const categories = { income: ['Pocket Money','Salary','Freelance','Gift','Other'], expense: ['Food','Transport','Shopping','Education','Rent','Entertainment','Health','Other'] };
export function downloadReport(records, month) {
  // Quote CSV cells and neutralize spreadsheet formula prefixes in text.
  const cell = value => {
    let text = String(value ?? '');
    if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  const rows = [['Date','Type','Category','Description','Amount (INR)'], ...records.map(t => [t.date,t.type,t.category,t.description,t.amount])];
  const blob = new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href=url; link.download=`FinTrack-${month}.csv`;
  document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
