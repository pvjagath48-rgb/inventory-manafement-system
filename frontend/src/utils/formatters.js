export function getCurrencySettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('ims_ui_settings') || '{}');
    return {
      currency: saved.currency || 'INR',
      companyName: saved.companyName || 'StockPulse ERP Solutions',
      companyAddress: saved.companyAddress || 'Electronics Hub, Bengaluru, India',
      companyGst: saved.companyGst || '29AABCS1234F1Z5',
      defaultTaxPercent: saved.defaultTaxPercent ?? 18,
      invoiceFooter: saved.invoiceFooter || 'Thank you for your business!'
    };
  } catch {
    return {
      currency: 'INR',
      companyName: 'StockPulse ERP Solutions',
      companyAddress: 'Electronics Hub, Bengaluru, India',
      companyGst: '29AABCS1234F1Z5',
      defaultTaxPercent: 18,
      invoiceFooter: 'Thank you for your business!'
    };
  }
}

export function formatCurrency(value) {
  const num = Number(value ?? 0);
  const { currency } = getCurrencySettings();
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(Number.isNaN(num) ? 0 : num);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit'
  });
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    const str = cell == null ? '' : String(cell);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(','))
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
