function receiveField(){
 try{
 let name=sessionStorage.getItem('farm'),f=db.find(x=>x.name===name&&!x.demo)
 let storage='rp-campo22:'+(f?'@'+norm(f.name):'local')
 let text=localStorage.getItem(storage),snap=raw,source=JSON.parse(text||'{}')
 check(Object.keys(source.animals||{}).length,'Nenhum lançamento salvo nesta base do Campo.')
 let next=structuredClone(db),total=0,newCount=0,first=-1,report=[]
 for(let group of convert({_schema:'REPROGEN_CAMPO',animals:source.animals})){
 check(!f||norm(group.name)===norm(f.name),'Outra propriedade no Campo. Confira '+group.name)
 let i=next.findIndex(x=>norm(x.name)===norm(group.name))
 if(i<0)i=next.push({name:group.name,animals:[]})-1
 if(first<0)first=i
 let target=next[i],map=new Map(target.animals.map(a=>[norm(a.id),a]))
 for(let row of group.animals){
 let a=map.get(norm(row.id)),r=row.campo,d=r.d0||{},ia=r.iatf||{}
 if(!a){a={...row,events:[],category:ia.categoria||d.categoria||'',city:r.context?.municipio||''};target.animals.push(a);map.set(norm(a.id),a);newCount++}
 check(a.sex==='F'&&a.type!=='Bezerro'&&(!a.rfid||!row.rfid||norm(a.rfid)===norm(row.rfid)),'Confira o cadastro de '+row.id)
 if(row.rfid&&!a.rfid){a.rfid=row.rfid;total++}
 for(let e of row.events){
 if(e.kind==='Parto'&&!r.parto?.data&&d.dataPartoOrigem==='ESTIMADA_LOTE')continue
 let existing=a.events.find(x=>x.date===e.date&&x.kind===e.kind)
 if(existing){
 for(let k of ['result','bull','operator','batch','dest','ecc'])check(!e[k]||!existing[k]||norm(existing[k])===norm(e[k]),'Conflito em '+row.id+' • '+e.kind+' '+br(e.date)+'. Confira as fichas.')
 continue
 }
 if(e.kind==='D0')Object.assign(e,{order:d.ordemIATF,cyclic:d.ciclicidade,induction:d.inducao,lot:d.lote,source:d})
 if(e.kind==='IATF')Object.assign(e,{context:{lot:ia.lote||row.lot,category:ia.categoria||d.categoria,protocol:r.context?.protocolo,ecc:d.ecc,device:ia.dispositivo||d.dispositivo},source:ia})
 if(e.kind.startsWith('DG'))e.source=r.dg
 a.events.push(e);total++
 }
 }
 validate(target);report.push(esc(group.name)+' • '+group.animals.length+(group.animals.length===1?' ficha lida':' fichas lidas'))
 }
 modal('Receber do Campo',report.join('<br>')+'<p>'+newCount+(newCount===1?' nova ficha':' novas fichas')+' · '+total+(total===1?' inclusão':' inclusões')+' de manejo ou RFID.</p><p>Preserva o histórico existente. Exclusões e edições de eventos antigos exigem conferência. Entre em Conta para sincronizar com o Supabase.</p>',total||newCount?()=>{check(snap===raw&&text===localStorage.getItem(storage),'A base mudou. Confira novamente.');save(next,first);clearPanel()}:null,'Incluir no Rebanho')
 }catch(e){modal('Conferir Campo','<p>'+esc(e.message)+'</p>')}
}
if(location.search==='?receber')receiveField()
if(location.search==='?lote')lotForm()
if(location.search==='?conta')openSync()
