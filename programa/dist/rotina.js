'use strict'
globalThis.Routine=(()=>{
const activities=['D0','IATF','DG','DG final','Monta natural','Parto','Desmama','Pesagem']
let current='',lastMessage='',inProgress=false
const sessions=()=>cur().sessions||[],active=()=>sessions().find(s=>s.id===current&&!s.closed)
const records=(f,s)=>f.animals.flatMap(a=>a.events.filter(e=>e.session===s.id&&e.kind===s.kind).map(e=>({a,e})))
const isEligible=(a,k)=>k==='Pesagem'||(k==='Desmama'?a.type==='Bezerro'&&a.birth&&!wean(a):a.sex==='F'&&a.type!=='Bezerro')
function validatePlans(f){
 if(!f.sessions)return
 check(Array.isArray(f.sessions),'Formato de rotinas inválido.')
 let ids=new Set()
 for(let s of f.sessions){
 check(typeof s.id==='string'&&!ids.has(s.id)&&activities.includes(s.kind)&&Array.isArray(s.expected)&&s.expected.every(v=>typeof v==='string')&&typeof s.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(s.date),'Rotina inválida.')
 ids.add(s.id)
 }
}
function planned(f,d){
 check(activities.includes(d.kind),'Escolha o manejo.')
 check(/^\d{4}-\d\d-\d\d$/.test(d.date)&&new Date(d.date).toISOString().slice(0,10)===d.date,'Confira a data.')
 check(norm(d.operator),'Informe o responsável.')
 let expected=f.animals.filter(a=>(!d.lot||norm(a.lot)===norm(d.lot))&&isEligible(a,d.kind)).map(a=>a.id)
 check(expected.length,'Não há animais elegíveis neste lote. Confira a categoria e o nascimento.')
 check(!(f.sessions||[]).some(s=>!s.closed&&s.kind===d.kind&&s.date===d.date&&s.expected.some(x=>expected.includes(x))),'Já há uma rotina aberta para estes animais nesta data.')
 return {...d,id:crypto.randomUUID(),expected,created:new Date().toISOString()}
}
function plan(kind='Pesagem'){
 if(!activities.includes(kind))kind='Pesagem'
 let lots=[...new Set(animals().map(a=>a.lot).filter(Boolean))]
 let body='<small>'+esc(cur().name)+' · '+(desktop?'Planejar serviço':'Configurar uma vez para o lote')+'</small>'+sel('kind','Manejo principal',activities,kind)+
 '<label>Lote de origem<select name=lot><option value="">Todos os lotes</option>'+opts(lots)+'</select></label>'+
 '<div class=grid2>'+field('date','Data',today(),'date',true).replace(/max="[^"]*"/,'')+field('operator','Responsável','','text',true)+'</div>'+
 '<div id=settings></div><div id=eligible></div>'
 modal('Nova rotina',body,d=>{
 let s=planned(cur(),d)
 change(f=>{(f.sessions??=[]).push(s)})
 if(!desktop&&s.date<=today())start(s.id)
 },desktop?'Disponibilizar rotina':'Salvar rotina')
 let form=$('box').firstChild
 function tally(){
 let k=form.elements.kind.value,lot=form.elements.lot.value
 $('eligible').textContent=animals().filter(a=>(!lot||norm(a.lot)===norm(lot))&&isEligible(a,k)).length+' animais elegíveis'
 }
 function settings(){
 let k=form.elements.kind.value
 $('settings').innerHTML=(k==='D0'?field('protocol','Protocolo','','text',true)+field('manufacturer','Fabricante')+field('device','Uso do dispositivo')+field('order','Ordem IATF'):'')+
 (['IATF','Monta natural'].includes(k)?field('bull','Touro padrão')+field('batch','Partida padrão')+field('center','Central de sêmen'):'')+
 (k==='IATF'?field('gestation','Gestação estimada (dias)',285,'number',true):'')+
 '<h3>Na mesma passagem</h3>'+
 (['Pesagem','Desmama'].includes(k)?'<p>Peso obrigatório</p>':'<label class=again><input name=withWeight type=checkbox> Pesar também</label>')+
 '<label class=again><input name=withEcc type=checkbox '+(k==='D0'?'checked':'')+'> Registrar ECC</label>'+
 field('destination','Novo lote após o manejo (opcional)')
 tally()
 }
 form.elements.kind.onchange=settings;form.elements.lot.onchange=tally;settings()
}
function start(id){
 let s=sessions().find(x=>x.id===id&&!x.closed)
 if(!s||s.date>today())return
 current=s.id;lastMessage='';paint()
}
function progress(s){
 let list=records(cur(),s),done=new Set(list.map(x=>x.a.id)),missing=s.expected.filter(id=>!done.has(id))
 return {list,done,missing}
}
function review(i){
 let s=sessions()[i],{list,missing}=progress(s)
 modal(s.kind+' · '+br(s.date),'<p>'+esc(s.operator)+' · '+esc(s.lot||'Todos os lotes')+'</p><h3>Faltaram '+missing.length+'</h3><p>'+esc(missing.join(', ')||'Nenhuma pendência')+'</p><h3>Atendidos • '+list.length+'</h3>'+list.map(({a,e})=>'<p><b>'+esc(a.id)+'</b>　'+esc([e.result,e.bull,e.kg&&e.kg+' kg',e.ecc&&'ECC '+e.ecc,e.calf&&'Cria '+e.calf,e.to&&'→ '+e.to,e.note].filter(Boolean).join(' · '))+'</p>').join('')+(s.reason?'<p>'+esc(s.reason)+'</p>':'')+(!s.closed&&missing.length?field('reason','Justificativa para fechar com faltas','','text',true):''),s.closed||s.date>today()?null:d=>{
 if(missing.length)check(norm(d.reason),'Informe o motivo das faltas.')
 change(f=>{let x=f.sessions[i];x.closed=new Date().toISOString();x.reason=d.reason||''})
 current='';paint()
 },'Encerrar rotina')
}
function overview(){
 let list=sessions().map((s,i)=>({s,i})).reverse().sort((a,b)=>Number(!!a.s.closed)-Number(!!b.s.closed))
 return '<div class=barTitle><h2>'+(desktop?'Rotinas de curral':'Manejos')+'</h2><button class=primary onclick="Routine.plan()">+ Nova rotina</button></div>'+
 (!list.length?'<article><h3>Nenhuma rotina preparada</h3><p>'+(desktop?'Selecione o lote e defina os dados que a equipe deve registrar em uma única passagem.':'Sincronize para receber as rotinas da Gestão ou escolha o manejo de hoje.')+'</p></article>':'')+
 '<div class=jobs>'+list.map(({s,i})=>{
 let {list,missing}=progress(s),closed=!!s.closed
 return '<article class=job><small>'+br(s.date)+' · '+esc(s.operator)+'</small><h3>'+esc(s.kind)+'　<span>'+(closed?'Encerrada':s.date>today()?'Agendada':list.length?'Em andamento':'Pronta')+'</span></h3><p>'+esc([s.lot||'Todos os lotes',s.withWeight&&'Pesagem',s.withEcc&&'ECC',s.destination&&'→ '+s.destination].filter(Boolean).join(' · '))+'</p><progress max="'+s.expected.length+'" value="'+list.length+'"></progress><div class=row><strong>'+list.length+' / '+s.expected.length+'</strong><small>'+missing.length+' pendentes</small></div><button onclick="Routine.review('+i+')">Conferir</button> '+(!closed&&!desktop&&s.date<=today()&&missing.length?'<button class=primary onclick="Routine.open('+i+')">'+(list.length?'Continuar':'Começar')+'</button>':'')+'</article>'
 }).join('')+'</div>'
}
function drawOffice(arr){
 let rows=arr.flatMap(a=>a.events.filter(e=>['Desmama','Pesagem','Parto'].includes(e.kind)).map(e=>({a,e}))).sort((x,y)=>y.e.date.localeCompare(x.e.date))
 let weights=rows.filter(x=>x.e.kind==='Desmama')
 $('work').innerHTML=overview()+'<article><h2>Produção do grupo filtrado</h2><p>'+rows.filter(x=>x.e.kind==='Parto').length+' partos　·　'+weights.length+' desmamas　·　'+rows.filter(x=>x.e.kind==='Pesagem').length+' pesagens'+(weights.length?'　·　'+(weights.reduce((t,x)=>t+Number(x.e.kg),0)/weights.length).toFixed(1)+' kg na desmama':'')+'</p><details><summary>Histórico de produção</summary>'+rows.map(({a,e})=>'<button class=item onclick="card('+animals().indexOf(a)+')"><b>'+esc(a.id)+'</b><small>'+br(e.date)+'</small>'+esc(e.kind)+'<span>'+esc(e.kg?e.kg+' kg':e.outcome||'—')+'</span></button>').join('')+'</details></article>'
}
function paint(arr){
 if(desktop)return drawOffice(arr||animals())
 $('farm').innerHTML=opts(db.map(f=>f.name),cur().name)
 $('mode').textContent=cur().demo?'Demonstração · somente neste aparelho':cur().name+' · '+animals().length+' animais'
 showSync()
 let s=active()
 $('farm').disabled=!!s
 $('register').hidden=!!s
 $('farm').nextElementSibling.hidden=!!s
 if(!s){
 $('work').innerHTML=overview()+'<h3>Iniciar por manejo</h3><div class=shortcuts>'+activities.map(k=>'<button onclick="Routine.plan(this.textContent)">'+k+'</button>').join('')+'</div>'
 return
 }
 let {list,missing}=progress(s)
 $('work').innerHTML='<div class=barTitle><h2>'+esc(s.kind)+'</h2><button onclick="Routine.pause()">Pausar</button></div><p>'+esc([s.lot||'Todos os lotes',s.operator,br(s.date)].join(' · '))+'</p><progress max="'+s.expected.length+'" value="'+list.length+'"></progress><div class=row><strong>'+list.length+' de '+s.expected.length+'</strong><button id=checkRun>Conferir · '+missing.length+' faltam</button></div><div role=status id=last>'+esc(lastMessage)+'</div>'+
 (missing.length?'<article><label>Brinco ou RFID<input id=tag autocomplete=off placeholder="Digite ou leia o bastão" list=pending></label><datalist id=pending>'+opts(missing)+'</datalist><div id=identity></div><form id=entry></form><div id=warning role=alert></div></article>':'<article><h3>Lote atendido</h3><p>Confira os registros e encerre a rotina.</p></article>')
 $('checkRun').onclick=()=>review(sessions().indexOf(s))
 if(!missing.length)return
 let tag=$('tag')
 tag.oninput=()=>identify(s)
 tag.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('entry').querySelector('input,select')?.focus()}}
 tag.focus()
}
function identify(s){
 let id=norm($('tag').value),a=animals().find(x=>id&&(norm(x.id)===id||norm(x.rfid)===id)),form=$('entry')
 form.innerHTML='';$('identity').innerHTML='';$('warning').textContent=''
 if(!id)return
 if(!a||!s.expected.includes(a.id)||progress(s).done.has(a.id)){
 $('warning').textContent=!a?'Animal não encontrado nesta fazenda.':!s.expected.includes(a.id)?'Animal fora desta rotina.':'Animal já registrado nesta rotina.'
 return
 }
 let k=s.kind,c=serviceInfo(a,s.date),last=ordered(a).filter(x=>x.kg&&x.date<s.date).at(-1)
 $('identity').innerHTML='<div class=identity><strong>'+esc(a.id)+' · '+esc(situacao(a))+'</strong><p>'+esc([a.lot,a.category||a.type,a.breed,a.mother&&'Mãe '+a.mother,last&&last.kg+' kg em '+br(last.date),c.d0&&'D0 '+br(c.d0),c.protocol&&'Protocolo '+c.protocol,c.ecc&&'ECC '+c.ecc,c.order&&'Ordem '+c.order,c.previousIA&&'IA '+br(c.previousIA),c.previousBull].filter(Boolean).join(' · '))+'</p><details><summary>Ficha completa</summary>'+infoBlock(a,c)+'</details></div>'
 form.innerHTML=(['Pesagem','Desmama'].includes(k)||s.withWeight?field('kg','Peso do animal (kg)','','number',true):'')+
 (s.withEcc?field('ecc','ECC de 1 a 5','','number',true):'')+
 (k==='D0'?field('cyclic','Ciclicidade')+field('induction','Indução')+field('indProtocol','Protocolo de indução'):'')+
 (['IATF','Monta natural'].includes(k)?field('bull','Touro',s.bull,'text',true)+field('batch','Partida',s.batch)+(k==='IATF'?field('order','Ordem IATF',c.order)+sel('heat','Cio',['','Sim','Não'])+sel('gnrh','GnRH',['','Sim','Não'])+field('follicle','Diâmetro folicular (mm)','','number'):''):'')+
 (k.startsWith('DG')?sel('result','Resultado',['',...results])+sel('dest','Destino',['','Reimplante','Boi','Descarte']):'')+
 (k==='Parto'?sel('outcome','Resultado',['','Nascido vivo','Natimorto'])+field('calf','Brinco da cria viva')+sel('sex','Sexo da cria',['','F','M'])+field('birthWeight','Peso da cria (kg)','','number')+field('father','Pai'):'')+
 (s.destination?field('to','Novo lote',s.destination,'text',true):'')+
 field('note','Observações')+'<button class=primary>Salvar e próximo</button>'
 form.onsubmit=e=>{
 e.preventDefault()
 try{
 check(id===norm($('tag').value),'Identifique o animal novamente.')
 let d=Object.fromEntries(new FormData(form))
 inProgress=true
 change(f=>register(f,s.id,a.id,d))
 lastMessage='✓ '+a.id+' salvo no aparelho'+(d.kg?' · '+d.kg+' kg':'')
 $('last').textContent=lastMessage
 }catch(err){$('warning').textContent=err.message}finally{inProgress=false}
 }
}
function register(f,sid,id,d){
 let s=f.sessions.find(x=>x.id===sid),a=f.animals.find(x=>x.id===id)
 check(s&&!s.closed&&a&&s.expected.includes(id),'Animal fora da rotina.')
 check(!s.lot||norm(a.lot)===norm(s.lot),'Lote do animal alterado. Confira antes de registrar.')
 let k=s.kind
 check(isEligible(a,k),'Categoria ou situação incompatível.')
 check(!a.events.some(e=>e.session===s.id),'Animal já atendido.')
 check(!s.withEcc||(+d.ecc>=1&&+d.ecc<=5),'ECC deve ficar entre 1 e 5.')
 check(!s.destination||norm(d.to),'Informe o novo lote.')
 let common={date:date(s.date),session:s.id,operator:s.operator,from:a.lot||'',at:new Date().toISOString()}
 let entry={...common,...d,kind:k}
 if(k==='D0')Object.assign(entry,{protocol:s.protocol,device:s.device,manufacturer:s.manufacturer,order:s.order})
 if(k==='IATF'||k==='Monta natural'){
 check(norm(d.bull),'Informe o touro.')
 check(situacao(a)!=='Prenha','Prenhez registrada. Confira o histórico antes de prosseguir.')
 entry.context=serviceInfo(a,s.date);entry.center=s.center
 if(k==='IATF')entry.gestation=s.gestation
 }
 if(k.startsWith('DG')){
 check(results.includes(d.result),'Escolha o diagnóstico.')
 check(!d.dest||['Vazia','Perda'].includes(d.result),'Confira o destino escolhido.')
 }
 if(k==='Parto'){
 check(['Nascido vivo','Natimorto'].includes(d.outcome),'Selecione o resultado do parto.')
 a.type='Matriz'
 if(d.outcome==='Nascido vivo'){
 check(norm(d.calf)&&['F','M'].includes(d.sex),'Informe brinco e sexo da cria.')
 f.animals.push({id:norm(d.calf),mother:a.id,father:d.father,sex:d.sex,type:'Bezerro',birth:s.date,lot:d.to||a.lot,weight:d.birthWeight,events:[]})
 }else check(!norm(d.calf),'Retire o brinco no caso de natimorto.')
 }
 if(s.withWeight&&!['Pesagem','Desmama'].includes(k)){
 a.events.push({...common,kind:'Pesagem',kg:d.kg});delete entry.kg
 }
 if(d.to)a.lot=d.to.trim()
 a.events.push(entry)
 validate(f)
}
function editing(){return !desktop&&!inProgress&&!!$('tag')?.value}
return {paint,plan,review,validatePlans,planned,register,records,editing,open:i=>start(sessions()[i].id),pause(){if(editing()&&!confirm('Descartar os campos ainda não salvos?'))return;current='';paint()}}
})()
