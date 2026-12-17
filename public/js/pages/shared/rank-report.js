import { reportRows, csvSafe } from '../../services/analytics.js';
import { loadWorkbook } from '../../services/workbook.js';
import { downloadCsv } from '../../services/marks-csv.js';
import { store } from '../../store.js';

export function attachReport(root,ranked,people,metric,heading,title,batch){
  const actions=document.createElement('div');
  actions.className='rank-tools';
  const status=document.createElement('span');
  status.setAttribute('role','status');
  const active=()=>actions.isConnected && store.get('role')==='admin' && store.get('selectedBatch')===batch;
  for(const action of ['Excel','CSV','Print']){
    const button=document.createElement('button');
    button.className='btn btn-secondary';
    button.textContent=action;
    button.onclick=async()=>{
      if(!active())return;
      button.disabled=true;
      status.textContent='';
      try{
        const visible=Array.from(root.querySelectorAll('#lb-tbody tr'));
        const rows=reportRows(ranked.filter((r,i)=>!visible[i].hidden),people,metric,heading);
        if(rows.length<2){status.textContent='No matching rows.';return}
        const name='Physics-'+batch+'-rankings';
        if(action==='CSV')downloadCsv([[title],...rows].map(row=>row.map(csvSafe)),name);
        if(action==='Excel'){
          const XLSX=await loadWorkbook();
          if(!active())return;
          const book=XLSX.utils.book_new();
          const sheet=XLSX.utils.aoa_to_sheet([[title],...rows]);
          sheet['!merges']=[{s:{r:0,c:0},e:{r:0,c:rows[0].length-1}}];
          sheet['!cols']=rows[0].map((_,i)=>({wch:i===2?36:20}));
          XLSX.utils.book_append_sheet(book,sheet,'Rankings');
          XLSX.writeFile(book,name+'.xlsx');
        }
        if(action==='Print'){
          const report=document.createElement('article');
          report.id='physics-print';
          const h=document.createElement('h2');
          h.textContent=title;report.append(h);
          const table=document.createElement('table');
          const head=table.createTHead(),body=table.createTBody();
          rows.forEach((row,i)=>{
            const tr=(i?body:head).insertRow();
            for(const value of row)tr.insertCell().textContent=value;
          });
          report.append(table);
          document.body.append(report);
          try{window.print()}finally{report.remove()}
        }
      }catch{status.textContent='Report unavailable. Try CSV or check your connection.'}
      finally{button.disabled=false}
    };
    actions.append(button);
  }
  actions.append(status);
  root.querySelector('.rank-search').after(actions);
}
