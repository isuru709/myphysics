// Only load the Excel parser when a teacher actually opens an Excel file or template.
let loading;
export function loadWorkbook() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (loading) return loading;
  loading = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error('Could not load Excel support. Check your connection or use CSV.'));
    };
    const timer = setTimeout(fail,20000);
    script.src = 'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js';
    script.onload = () => {
      clearTimeout(timer);
      if (window.XLSX) resolve(window.XLSX);
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}
