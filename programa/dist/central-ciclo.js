function cicloRows(farms){
 const ia=[],mn=[],clean=x=>String(x??'').replace(/[<>]/g,'').trim()
 for(let f of farms.filter(x=>!x.demo))for(let a of f.animals){
 let row=null,d0=null,kind=''
 for(let e of [...a.events].sort((a,b)=>a.date.localeCompare(b.date)||['D0','IATF','Monta natural','DG','DG final','Parto','Perda'].indexOf(a.kind)-['D0','IATF','Monta natural','DG','DG final','Parto','Perda'].indexOf(b.kind))){
 if(e.kind==='D0'){d0=e;row=null;continue}
 if(['Parto','Perda'].includes(e.kind)){row=null;d0=null;continue}
 if(e.kind==='IATF'||e.kind==='Monta natural'){
 kind=e.kind
 let c=e.context||{},r={ANO:e.date.slice(0,4),PROP:f.name,LOTE:c.lot||e.source?.lote||a.lot,MATRIZ:a.id,CATEGORIA:c.category||a.category||a.type,CAT:c.category||a.category||a.type,ECC:c.ecc||d0?.ecc,IATF:e.order||d0?.order,PROTO:c.protocol||d0?.protocol,DISP:c.device||d0?.device,DATAIA:e.date,TOURO:e.bull,INSEMINADOR:e.operator}
 let cols=kind==='IATF'?COLUMNS:MNCOLS
 row={_ciclo:true,_srcProp:clean(f.name),_srcAno:r.ANO,_servico:e.date}
 for(let [k,v] of Object.entries(r))if(cols[k])row[cols[k]]=clean(v)
 if(kind==='IATF')ia.push(row);else mn.push(row)
 d0=null
 }else if(row&&e.kind.startsWith('DG')&&e.date>=row._servico){
 let dg=({Prenha:'1',Vazia:'0',Perda:'0'})[e.result]||'SDG'
 if(kind==='IATF')row[e.kind==='DG final'?COLUMNS.DGFINAL:COLUMNS.DG30]=dg
 else{row[MNCOLS.DG]=dg;row[MNCOLS.DATADG]=e.date;row[MNCOLS.DIAS]=e.source?.diasGestacao||''}
 }
 }
 }
 return {ia:ia.map(r=>normalizeIATFRow(r,'Ciclo')),mn:mn.map(r=>normalizeMNRow(r,'Ciclo'))}
}
function reloadCiclo(manual){
 const base=JSON.parse(localStorage.getItem('rp-ciclo-v2')||'{}')
 let {ia,mn}=cicloRows(base.farms||[])
 if(!ia.length&&!mn.length&&!manual)return
 function combine(existing,incoming,cols,date){
 let keep=existing.filter(r=>!r._ciclo)
 const key=r=>[cols.PROP,cols.MATRIZ,date].map(k=>upper(r[k])).join('|')
 let seen=new Set(keep.map(key))
 return keep.concat(incoming.filter(r=>!seen.has(key(r))))
 }
 appState.gData=combine(appState.gData,ia,COLUMNS,COLUMNS.DATAIA)
 appState.mnData=combine(appState.mnData,mn,MNCOLS,MNCOLS.DATADG)
 if(manual){ensureRowIds();renderCache.lotes=null;renderCache.touros=null;fillFilters();applyFilters();renderMN();renderComparativo();renderCadastrosInfo();showToast('Leitura do Rebanho • '+ia.length+' IA e '+mn.length+' MN','ok')}
}
function localGraph(canvas,cfg){
 let holder=document.createElement('div'),data=cfg.data
 holder.style.cssText='max-height:100%;overflow:auto;font-size:12px;padding:8px'
 canvas.hidden=true;canvas.after(holder)
 for(let series of data.datasets){
 let max=Math.max(1,...series.data.map(Number))
 series.data.forEach((n,i)=>{
 let item=document.createElement('div'),bar=document.createElement('div')
 item.textContent=[series.label,data.labels?.[i],n].filter(x=>x!==undefined&&x!=='').join(' · ')
 bar.style.cssText='height:7px;margin:5px 0 12px;border-radius:5px;background:#39d353;width:'+Math.max(0,100*n/max)+'%'
 holder.append(item,bar)
 })
 }
 return {destroy(){holder.remove();canvas.hidden=false}}
}
