export interface StatementLine { lineDate: string; description: string; amount: number }

/** Read the Accounting statement template with a signed amount column. */
export function parseBankStatementCsv(text: string): StatementLine[] {
  const rows: string[][] = [];
  let cells: string[] = [];
  let value = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let index = 0; index <= source.length; index++) {
    const char = source[index] ?? '\n';
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { value += '"'; index++; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"' && !value) quoted = true;
    else if (char === ',' || char === '\n') {
      cells.push(value.trim()); value = '';
      if (char === '\n') { if (cells.some(Boolean)) rows.push(cells); cells = []; }
    } else value += char;
  }
  if (quoted) throw new Error('Close the quoted field before importing this CSV.');
  const headers = rows.shift()?.map((cell) => cell.toLowerCase()) || [];
  const dateIndex = headers.indexOf('date');
  const descriptionIndex = headers.indexOf('description');
  const amountIndex = headers.indexOf('amount');
  if (dateIndex < 0 || amountIndex < 0 || descriptionIndex < 0) throw new Error('Use Date, Description and Amount as the CSV column headers.');
  if (!rows.length || rows.length > 1000) throw new Error('The statement must contain 1 to 1,000 transaction rows.');
  return rows.map((row, index) => {
    const date = row[dateIndex];
    const parsed = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
    const amountText = row[amountIndex]?.replace(/,/g, '') ?? '';
    const amount = Number(amountText);
    if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date ||
      !/^[+-]?\d+(?:\.\d{1,2})?$/.test(amountText) || !Number.isFinite(amount) || amount === 0) {
      throw new Error(`Row ${index + 2} needs a valid YYYY-MM-DD date and a nonzero signed amount.`);
    }
    return { lineDate: date, description: row[descriptionIndex] || '', amount };
  });
}
