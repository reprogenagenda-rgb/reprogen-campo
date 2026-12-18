// Leitura local de tabelas XLSX. Não executa fórmulas ou macros.
async function workbook(file){
 check(file.size<=12000000,'Planilha acima de 12 MB.')
 const data=new Uint8Array(await file.arrayBuffer()),view=new DataView(data.buffer)
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true),decoder=new TextDecoder(),files=new Map()
 let p=data.length-22
 while(p>=0&&u32(p)!==0x06054b50)p--
 check(p>=0,'Arquivo XLSX inválido ou protegido.')
 let start=u32(p+16),total=0
 for(let i=0;i<u16(p+10);i++){
 let pos=start,len=u16(pos+28),name=decoder.decode(data.slice(pos+46,pos+46+len))
 check(u32(pos)===0x02014b50,'Estrutura XLSX inválida.')
 files.set(name,pos);start+=46+len+u16(pos+30)+u16(pos+32)
 }
 async function xml(name){
 let i=files.get(name);check(i!=null,'Aba ausente. Salve como XLSX ou cole as linhas.')
 let j=u32(i+42),off=j+30+u16(j+26)+u16(j+28)
 let bytes=data.slice(off,off+u32(i+20))
 if(u16(i+10)===8){
 let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')),reader=stream.getReader(),chunks=[]
 for(;;){let {done,value}=await reader.read();if(done)break;total+=value.length;check(total<40000000,'Planilha muito grande.');chunks.push(value)}
 bytes=new Uint8Array(await new Blob(chunks).arrayBuffer())
 }
 let body=decoder.decode(bytes);check(!body.includes('<!DOCTYPE'),'XML inválido.')
 let doc=new DOMParser().parseFromString(body,'application/xml')
 check(!doc.querySelector('parsererror'),'Não foi possível ler a planilha.');return doc
 }
 const all=(doc,tag)=>Array.from(doc.getElementsByTagNameNS('*',tag)),txt=x=>all(x,'t').map(t=>t.textContent).join('')
 let book=await xml('xl/workbook.xml'),rel=await xml('xl/_rels/workbook.xml.rels'),shared=files.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(txt):[]
 check(!['1','true'].includes(all(book,'workbookPr')[0]?.getAttribute('date1904')),'Planilha com datas de 1904. Cole as datas como texto.')
 let links=new Map(all(rel,'Relationship').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]))
 return all(book,'sheet').map(sheet=>({name:sheet.getAttribute('name'),async load(){
 let path=links.get(sheet.getAttribute('r:id'))
 let doc=await xml(path.startsWith('/')?path.slice(1):'xl/'+path)
 return all(doc,'row').map(row=>{
 let values=[]
 for(let cell of all(row,'c')){
 let letters=cell.getAttribute('r').match(/^[A-Z]+/)[0],i=Array.from(letters).reduce((n,l)=>n*26+l.charCodeAt(0)-64,0)-1
 let value=all(cell,'v')[0]?.textContent||'',type=cell.getAttribute('t')
 values[i]=type==='s'?shared[+value]:type==='inlineStr'?txt(cell):value
 }
 return values
 })
 }}))
}
const clean=x=>norm(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim()
const headers={
 id:'ID VISUAL|BRINCO|N ANIMAL|N DA MATRIZ INDIVIDUAL|N FEMEA|N DA MATRIZ|ID ANIMAL|ID MATRIZ|MATRIZ|N MATRIZ|ANIMAL|ID|N BRINCO|NUMERO DA MATRIZ|ID PRINCIPAL|FEMEA|N DA FEMEA|BRINCO VISUAL',
 rfid:'RFID|ID ELETRONICO|EID|BOTAO|BRINCO ELETRONICO',farm:'FAZENDA|PROPRIEDADE|NOME DA PROPRIEDADE',city:'CIDADE|MUNICIPIO',species:'ESPECIE',lot:'LOTE|RETIRO|LOTE RETIRO',type:'CATEGORIA',breed:'RACA',birth:'NASCIMENTO|DATA DE NASCIMENTO',calved:'DATA DO PARTO|PARTO|DATA PARTO',protocol:'PROTOCOLO|PROTOCOLO IATF|PROTOCOLO CODIGO',d0:'DATA D0|D0|DATA DE D0',order:'ORDEM IATF|ORDEM DA IATF',ecc:'ECC|ECC D0',device:'USO DISPOSITIVO ORIGINAL|USO DISPOSITIVO|DISPOSITIVO|USO DO DISPOSITIVO',cyclic:'CICLICIDADE D0|CICLICIDADE',induction:'INDUCAO',indProtocol:'PROTOCOLO INDUCAO|PROTOCOLO DE INDUCAO',manufacturer:'FABRICANTE DO PROTOCOLO|FABRICANTE',sex:'SEXO'}
function sheetRows(grid){
 let h=grid.findIndex(row=>row.some(x=>headers.id.split('|').includes(clean(x))))
 let keys=h<0?[]:grid[h].map(clean)
 if(h<0)check(grid.every(r=>r.length<=1),'Inclua o cabeçalho da planilha ou cole apenas os brincos.')
 let cols=Object.entries(headers).map(([k,n])=>[k,n.split('|').map(x=>keys.indexOf(x)).find(v=>v>=0)??(k==='id'&&h<0?0:-1)])
 let rows=[]
 grid.slice(h+1).forEach((row,i)=>{
 let obj={line:i+h+2}
 for(let [k,c] of cols)if(c>=0&&String(row[c]??'').trim())obj[k]=String(row[c]).trim()
 if(Object.keys(obj).length>1)rows.push(obj)
 })
 check(rows.length,'Nenhum animal encontrado.');return rows
}
function excelDay(t){
 if(!t)return ''
 if(/^\d{5}(\.\d+)?$/.test(t))t=new Date((Math.floor(+t)-25569)*86400000).toISOString().slice(0,10)
 return date(t.replace(/^(\d)\//,'0$1/').replace(/\/(\d)\//,'/0$1/'))
}
function prepareBatch(rows,common,farm){
 let next=structuredClone(farm),map=new Map(),seen=new Set(),problems=[],changes=[]
 for(let a of next.animals)for(let v of [a.id,a.rfid])if(norm(v))map.set(norm(v),a)
 for(let row of rows)try{
 let id=norm(row.id),rfid=norm(row.rfid)
 check(id,'Sem brinco');check(!row.farm||norm(row.farm)===norm(farm.name),'Outra fazenda • '+row.farm)
 check(!seen.has(id),'Brinco repetido na planilha • '+id);seen.add(id)
 check(!row.sex||['F','FEMEA'].includes(clean(row.sex)),'Apenas fêmeas neste cadastro')
 check(![id,rfid].some(v=>/^[0-9.,]+E[+-]?\d+$/i.test(v)),'Use texto para os identificadores.')
 check(!rfid||id!==rfid,'O RFID deve ser diferente do brinco.');let a=map.get(id),isNew=!a
 check(!a||(norm(a.id)===id&&a.sex==='F'&&a.type!=='Bezerro'),'Identificação ou categoria incompatível • '+id)
 check(!rfid||!map.has(rfid)||map.get(rfid)===a,'RFID já vinculado • '+rfid)
 if(!a)a={id,sex:'F',events:[],type:clean(row.type||common.type).includes('NOVILHA')?'Novilha':'Matriz'}
 check(!['BEZERRO','BEZERRA','MACHO','TOURO'].includes(clean(row.type||common.type)),'Categoria incompatível');let before=stable(a),d0=excelDay(row.d0||common.d0),calved=excelDay(row.calved)
 let values={rfid,lot:row.lot,breed:row.breed,birth:excelDay(row.birth),category:row.type,city:row.city,species:row.species}
 for(let k of Object.keys(values)){
 let v=values[k]||(!a[k]&&common[k==='category'?'type':k])
 if(!v)continue
 check(!a[k]||norm(a[k])===norm(v),id+' • dado divergente em '+k)
 a[k]=v
 }
 if(calved&&!a.events.some(e=>e.kind==='Parto'&&e.date===calved))a.events.push({kind:'Parto',date:calved,note:'Histórico informado no cadastro'})
 let base={}
 for(let k of ['protocol','order','ecc','device','cyclic','induction','indProtocol','manufacturer'])if(row[k]||common[k])base[k]=row[k]||common[k]
 if(d0){
 let event=a.events.find(e=>e.kind==='D0'&&e.date===d0)
 if(!event){event={kind:'D0',date:d0};a.events.push(event)}
 for(let [k,v] of Object.entries(base)){check(!event[k]||norm(event[k])===norm(v),id+' • D0 divergente');event[k]=v}
 }else if(Object.keys(base).length){a.setup??={};for(let [k,v] of Object.entries(base)){check(!a.setup[k]||norm(a.setup[k])===norm(v),id+' • cadastro divergente');a.setup[k]=v}}
 if(isNew){next.animals.push(a);map.set(id,a)}
 if(rfid)map.set(rfid,a)
 changes.push({id,lot:a.lot,d0,action:isNew?'Novo':before===stable(a)?'Igual':'Completar'})
 }catch(e){problems.push('Linha '+row.line+' • '+e.message)}
 if(!problems.length)validate(next)
 return {next,changes,problems}
}
const serviceKey=()=>key+'-padrao-'+norm(cur().name)
function lotForm(){
 let defaults=JSON.parse(sessionStorage.getItem(serviceKey())||'{}')
 let fields=[['city','Cidade'],['species','Espécie'],['lot','Lote / retiro'],['type','Categoria'],['breed','Raça'],['d0','Data D0'],['protocol','Protocolo'],['order','Ordem IATF'],['device','Uso dispositivo'],['manufacturer','Fabricante']]
 let snapshot=raw
 modal('Cadastro em lote','<p>'+esc(cur().name)+' · Matrizes e novilhas</p>'+(cur().demo?'<button type=button id=example>Testar planilha de exemplo</button>':'')+'<div class=grid2>'+fields.map(([k,t])=>field(k,t,defaults[k]||'',k==='d0'?'date':'text')).join('')+'</div><small>Use D0 somente para registrar o manejo. Células preenchidas prevalecem sobre os padrões. Dados individuais vêm de cada linha. Este cadastro lê D0 e último parto. Para importar também IATF e DG, use o JSON completo do Campo. Mantenha brinco e RFID como texto.</small><label>Abrir Excel ou CSV<input id=sheetFile type=file accept=".xlsx,.csv,.tsv"></label><div id=tabs></div><label>Ou cole a tabela com cabeçalho ou um brinco por linha<textarea id=pasteRows rows=5 placeholder="0012&#10;0013&#10;0014"></textarea></label><button type=button id=review>Conferir lote</button><div id=reviewBox></div>',d=>{
 check(ready&&snapshot===raw,'Confira o lote novamente.')
 sessionStorage.setItem(serviceKey(),JSON.stringify(d))
 save(db.map((f,i)=>i===idx?ready:f));clearPanel();selectState('Todos')
 },'Confirmar cadastro')
 let generation=0,ready=null,tabs=[],form=$('box').firstChild,send=form.querySelector('.primary'),preview=$('reviewBox')
 function reset(){generation++;ready=null;send.disabled=true;preview.textContent='';$('notice').textContent=''}
 reset();form.oninput=reset
 if(cur().demo)$('example').onclick=async()=>{
 reset()
 try{
 let r=await fetch('./modelo.xlsx');check(r.ok,'Modelo indisponível')
 tabs=await workbook(await r.blob())
 $('pasteRows').value='';$('sheetFile').value=''
 $('tabs').innerHTML=sel('tab','Aba da planilha',tabs.map(t=>t.name),tabs[1].name)
 $('review').click()
 }catch(err){$('notice').textContent=err.message}
 }
 $('sheetFile').onchange=async e=>{
 reset();tabs=[];$('tabs').innerHTML='';$('pasteRows').value=''
 try{
 let f=e.target.files[0];if(!f)return
 if(/\.xlsx$/i.test(f.name)){
 tabs=await workbook(f)
 $('tabs').innerHTML=sel('tab','Aba da planilha',tabs.map(t=>t.name))
 }else $('pasteRows').value=await f.text()
 }catch(err){$('notice').textContent=err.message}
 }
 $('review').onclick=async()=>{
 reset()
 try{
 let version=generation,body=$('pasteRows').value.trim(),common=Object.fromEntries(new FormData(form))
 check(body||tabs.length,'Selecione um arquivo ou cole os brincos.')
 let grid=body?body.split(/\r?\n/).map(line=>line.split(body.includes('\t')?'\t':';').map(x=>x.trim().replace(/^"|"$/g,''))):await tabs[$('tabs').querySelector('select').selectedIndex].load()
 if(generation!==version)return
 let {next,changes,problems}=prepareBatch(sheetRows(grid),common,cur())
 let count=n=>changes.filter(c=>c.action===n).length
 preview.innerHTML='<h3>'+count('Novo')+(count('Novo')===1?' novo · ':' novos · ')+count('Completar')+' a completar · '+count('Igual')+' iguais</h3>'+problems.map(p=>'<p class=warn>'+esc(p)+'</p>').join('')+'<div class=reviewList>'+changes.map(c=>'<div>'+esc([c.id,c.lot,br(c.d0),c.action].filter(Boolean).join(' · '))+'</div>').join('')+'</div>'
 if(!problems.length&&count('Igual')!==changes.length){ready=next;send.disabled=false}
 preview.scrollIntoView({block:'nearest'})
 }catch(e){$('notice').textContent=e.message}
 }
}
function serviceInfo(a,day){
 let history=ordered(a).filter(e=>e.date<=day),d0=history.filter(e=>e.kind==='D0').at(-1),last=kind=>history.filter(e=>e.kind===kind).at(-1)
 let cycle=history.filter(e=>['Parto','IATF','Monta natural','Perda','D0'].includes(e.kind)).at(-1)
 let source=cycle?.kind==='D0'?d0:cycle?{}:a.setup||{}
 let parto=last('Parto'),ia=last('IATF'),dg=history.filter(e=>e.kind.startsWith('DG')).at(-1)
 return {id:a.id,rfid:a.rfid,lot:a.lot,category:a.category||a.type,breed:a.breed,city:a.city||a.campo?.context?.municipio,species:a.species,birth:a.birth,mother:a.mother,father:a.father,calved:parto?.date,d0:d0?.date,previousIA:ia?.date,previousBull:ia?.bull,diagnosis:dg?.result,diagnosed:dg?.date,protocol:source.protocol,ecc:source.ecc,order:source.order,device:source.device,cyclic:source.cyclic,induction:source.induction,indProtocol:source.indProtocol,manufacturer:source.manufacturer}
}
function infoBlock(a,s){
 let pairs=[['Lote',s.lot],['Categoria',s.category],['Raça',s.breed],['RFID',s.rfid],['Cidade',s.city],['Espécie',s.species],['Nascimento',br(s.birth)],['Mãe',s.mother],['Pai',s.father],['Parto',br(s.calved)],['Último D0',br(s.d0)],['Protocolo',s.protocol],['Ordem',s.order],['ECC',s.ecc],['Dispositivo',s.device],['Ciclicidade',s.cyclic],['Indução',s.induction],['Protocolo indução',s.indProtocol],['Fabricante',s.manufacturer],['Última IA',br(s.previousIA)],['Touro anterior',s.previousBull],['Último DG',[s.diagnosis,br(s.diagnosed)].filter(Boolean).join(' ')]]
 return '<div class=identity><strong>'+esc(a.id)+' · '+esc(situacao(a))+'</strong><div class=grid2>'+pairs.filter(x=>x[1]).map(([k,v])=>'<div><small>'+k+'</small><br>'+esc(v)+'</div>').join('')+'</div></div>'
}
function intelligent(pool,k){
 let form=$('box').firstChild,fields=form.elements
 if(!fields)return
 let input=fields.id,day=fields.date,profile=$('profile'),prior=null
 input.autocomplete='off';input.placeholder='Brinco ou RFID'
 function refresh(){
 let id=norm(input.value),a=pool.find(x=>id&&(norm(x.id)===id||norm(x.rfid)===id))
 let s=a&&serviceInfo(a,day.value)
 profile.innerHTML=a?infoBlock(a,s):id?'<p class=warn>Confira o brinco, a categoria e a fazenda.</p>':''
 if(k==='IATF'&&fields.order)fields.order.value=s?.order||''
 if(prior!==id&&prior!==null)for(let key of ['ecc','heat','gnrh','note','cyclic','induction','indProtocol','dest','result'])if(fields[key])fields[key].value=key==='result'?'Sem DG':''
 prior=id
 }
 input.oninput=refresh;day.onchange=refresh
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();refresh();day.focus()}}
 refresh()
}
function filtered(arr){
 let from=$('fromIA').value,to=$('toIA').value,bull=$('sire').value,op=$('staff').value
 if(!from&&!to&&(!bull||bull==='Todos os touros')&&(!op||op==='Todos os técnicos'))return arr
 return arr.filter(a=>a.events.some(matchesIA))
}
function matchesIA(e){
 let from=$('fromIA').value,to=$('toIA').value,bull=$('sire').value,op=$('staff').value
 return e.kind==='IATF'&&(!from||e.date>=from)&&(!to||e.date<=to)&&(!bull||bull==='Todos os touros'||norm(e.bull)===bull)&&(!op||op==='Todos os técnicos'||norm(e.operator)===op)
}
function clearPanel(){
 for(let id of ['fromIA','toIA','query'])$(id).value=''
 for(let id of ['sire','staff','lot','filter'])$(id).selectedIndex=0
 list()
}
function metrics(arr){
 let counts=new Map()
 for(let a of arr){let x=situacao(a);counts.set(x,(counts.get(x)||0)+1)}
 let rs=rates(arr),sum=k=>rs.reduce((n,r)=>n+r[k],0),n=sum('known'),p=sum('positive')
 $('metrics').innerHTML='<div class=performance><div><small>Concepção por IA</small><strong>'+(n?(100*p/n).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—')+'</strong><small>'+p+(p===1?' positiva / ':' positivas / ')+n+(n===1?' conclusiva · ':' conclusivas · ')+sum('total')+' IA</small></div><div class=bars>'+[...counts].sort((a,b)=>b[1]-a[1]).map(([x,c])=>'<button data-s="'+esc(x)+'" onclick="selectState(this.dataset.s)">'+esc(x)+' <b>'+c+'</b><progress max="'+arr.length+'" value="'+c+'"></progress></button>').join('')+'</div></div>'
}
