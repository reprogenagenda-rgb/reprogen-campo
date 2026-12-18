
'use strict'
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'), norm=v=>String(v??'').trim().toUpperCase(),today=()=>new Date().toLocaleDateString('sv-SE'),br=d=>d?d.split('-').reverse().join('/'):'',days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)
const key='rp-ciclo-v2',schema='REPROGEN_CICLO_1', kinds=['D0','IATF','Monta natural','DG','DG final','Parto','Desmama','Perda','Pesagem'],results=['Prenha','Vazia','Perda','Sem DG'],types=['Matriz','Novilha','Bezerro','Outro']
const demo={name:'Demonstração',demo:true,animals:[{id:'001',sex:'F',type:'Matriz',lot:'Lote 1',events:[{kind:'Parto',date:'2026-03-10'}]},{id:'012',sex:'M',type:'Bezerro',mother:'001',birth:'2026-03-10',weight:32,events:[]},{id:'035',type:'Novilha',sex:'F',events:[{kind:'IATF',date:'2026-09-14'},{kind:'DG',date:'2026-10-16',result:'Prenha'}]},{id:'080',sex:'F',type:'Matriz',events:[{kind:'IATF',date:'2026-11-30'}]}]}
const desktop=location.pathname.endsWith('indicadores.html')||location.pathname.includes('/gestao/')
let raw=localStorage.getItem(key),state=JSON.parse(raw||'null')||{farms:[demo],meta:{},owner:''}
let db=state.farms,idx=Math.max(0,db.findIndex(f=>f.name===sessionStorage.getItem('farm'))),cur=()=>db[idx],animals=()=>cur().animals
function check(ok,msg){if(!ok)throw Error(msg)}
function date(v){
 let d=String(v||'').trim().replace(/^(\d\d)[/-](\d\d)[/-](\d{4})$/,'$3-$2-$1')
 check(/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d<=today(),'Data inválida ou futura: '+v);return d
}
function validate(f){
 if(globalThis.Routine)Routine.validatePlans(f)
 check(typeof f.name==='string'&&norm(f.name)&&Array.isArray(f.animals),'Confira a fazenda.')
 let ids=new Set(),map=new Map()
 for(let a of f.animals){
 check(typeof a.id==='string'&&norm(a.id)&&types.includes(a.type)&&['F','M'].includes(a.sex)&&Array.isArray(a.events),'Cadastro inválido: '+a.id)
 check(!['Matriz','Novilha'].includes(a.type)||a.sex==='F','Matriz e novilha devem ser fêmeas.')
 for(let id of new Set([norm(a.id),norm(a.rfid)].filter(Boolean))){check(!ids.has(id),'Brinco ou RFID repetido: '+id);ids.add(id)}
 map.set(norm(a.id),a)
 if(a.birth)date(a.birth)
 if(a.cancelled)check(Array.isArray(a.cancelled)&&a.cancelled.every(c=>c?.event?.kind),'Estornos inválidos');if(a.type==='Bezerro')check(a.birth,'Informe o nascimento da cria.');if(a.weight)check(+a.weight>0&&isFinite(a.weight),'Peso inválido')
 let seen=new Set()
 for(let e of a.events){
 let k=e.kind+(e.kind==='Desmama'?'':e.date)
 check(kinds.includes(e.kind)&&!seen.has(k),'Manejo repetido ou desconhecido em '+a.id+' • '+e.kind);seen.add(k)
 check(date(e.date)>=(a.birth||''),'Manejo anterior ao nascimento de '+a.id)
 if(e.gestation)check(Number.isInteger(+e.gestation)&&+e.gestation>0&&+e.gestation<1000,'Duração inválida');if(e.kind==='Pesagem')check(+e.kg>0&&isFinite(e.kg),'Peso inválido');else if(e.kind==='Desmama')check(a.birth&&e.date>a.birth&&+e.kg>0&&isFinite(e.kg),'Confira nascimento, data e peso da desmama.')
 else check(a.sex==='F','Manejo exclusivo de fêmeas.')
 if(!e.kind.startsWith('DG'))check(!e.result,'Resultado fora do DG');if(e.kind.startsWith('DG'))check(results.includes(e.result),'Resultado de DG inválido em '+a.id)
 }
 }
 for(let a of f.animals)if(a.mother){
 let m=map.get(norm(a.mother));check(m&&m.type!=='Bezerro'&&m.sex==='F'&&m!==a&&a.birth&&(!m.birth||m.birth<a.birth),'Confira a mãe e o nascimento de '+a.id)
 }
}
function save(next,i=idx){validate(next[i]);let meta=structuredClone(state.meta)
for(let j=0;j<next.length;j++)if(!next[j].demo&&JSON.stringify(next[j])!==JSON.stringify(db[j])){
 let k=fkey(next[j]);meta[k]={...meta[k],pending:crypto.randomUUID()}
}
persist({...state,farms:next,meta});idx=i;sessionStorage.setItem('farm',cur().name);schedule();$('box').close();render()}
function change(fn){let n=structuredClone(db);fn(n[idx]);save(n)}
const ordered=a=>[...a.events].sort((x,y)=>x.date.localeCompare(y.date)||kinds.indexOf(x.kind)-kinds.indexOf(y.kind)),wean=a=>a.events.find(e=>e.kind==='Desmama')
function situacao(a){
 let e=ordered(a).filter(x=>!['Desmama','Pesagem'].includes(x.kind)).at(-1)
 if(!e)return wean(a)?'Desmamado':a.type==='Bezerro'?'Ao pé':'Sem manejo'
 if(e.result==='Vazia'&&norm(e.dest)==='DESCARTE')return 'Descarte indicado'
 return e.result||({'Parto':'Pós-parto','IATF':'Aguardando DG','Monta natural':'Monta natural','D0':'Em protocolo'})[e.kind]||e.kind
}
function opts(arr,val){return arr.map(x=>'<option '+(x===val?'selected':'')+'>'+esc(x)+'</option>').join('')}
function render(){
 if(globalThis.Routine&&!desktop)return Routine.paint()
 $('farm').innerHTML=opts(db.map(f=>f.name),cur().name)
 $('mode').textContent=cur().demo?'Dados fictícios para teste • Crie uma fazenda para iniciar':'Dados locais • '+cur().name
 $('lot').innerHTML=opts(['Todos os lotes',...new Set(animals().map(a=>a.lot).filter(Boolean))],$('lot').value)
 let allIA=animals().flatMap(a=>a.events.filter(e=>e.kind==='IATF'))
 for(let [id,k,t] of [['sire','bull','Todos os touros'],['staff','operator','Todos os técnicos']])$(id).innerHTML=opts([t,...new Set(allIA.map(e=>norm(e[k])).filter(Boolean))],$(id).value)
 showSync()
 let states=[...new Set(animals().map(situacao))]
 $('filter').innerHTML=opts(['Todos',...states],$('filter').value)
 list()
}
$('farm').onchange=()=>{idx=$('farm').selectedIndex;sessionStorage.setItem('farm',cur().name);for(let id of ['sire','staff','fromIA','toIA'])$(id).value='';$('lot').value='Todos os lotes';$('query').value='';$('filter').value='Todos';render()}
function list(){
 if(globalThis.Routine&&!desktop)return Routine.paint()
 let q=norm($('query').value),s=$('filter').value
 let visible=filtered(animals().filter(a=>$('lot').selectedIndex<=0||a.lot===$('lot').value))
 metrics(visible)
 if(!desktop)$('headline').innerHTML=['Todos','Aguardando DG','Prenha'].map((x,i)=>'<button data-s="'+x+'" onclick="selectState(this.dataset.s)">'+['TOTAL','DG PEND.','PRENHA'][i]+'<strong>'+visible.filter(a=>!i||situacao(a)===x).length+'</strong></button>').join('')
 $('stats').innerHTML=['Todos','Prenha','Aguardando DG','Ao pé'].map((x,i)=>'<button class="'+(s===x?'active':'')+'" onclick="selectState(this.dataset.s)" data-s="'+x+'"><strong>'+visible.filter(a=>!i||situacao(a)===x).length+'</strong>'+['Animais','Prenhas','Aguardando DG','Crias ao pé'][i]+'</button>').join('')

 dashboard(visible)
 if(globalThis.Routine&&desktop)Routine.paint(visible)
 let set=new Set(visible)
 $('rows').innerHTML=animals().map((a,i)=>set.has(a)&&(s==='Todos'||situacao(a)===s)&&norm([a.id,a.rfid,a.mother,a.lot].join(' ')).includes(q)?'<button class=item onclick="card('+i+')"><div><strong>'+esc(a.id)+'</strong><small>'+esc([a.type,a.sex,a.lot,a.mother?'Mãe '+a.mother:''].filter(Boolean).join(' · '))+'</small></div>'+(desktop?columns(a):'')+'<span>'+esc(situacao(a))+'</span></button>':'').join('')||'<p>Nenhum animal nesta seleção.</p>'
 $('count').textContent=$('rows').querySelectorAll('.item').length+' na lista · '+animals().length+' na fazenda'
}
function selectState(s){if(globalThis.Routine&&!desktop)return;if(![...$('filter').options].some(o=>o.value===s))$('filter').add(new Option(s));$('filter').value=s;$('query').value='';list();$('base').scrollIntoView?.()}
function modal(title,body,fn,label='Salvar'){
 let b=$('box');b.innerHTML='<form><div class=row><h2>'+esc(title)+'</h2><button type=button onclick="$(\'box\').close()">Fechar</button></div>'+body+'<p id=notice role=alert></p>'+(fn?'<button class=primary>'+label+'</button>':'')+'</form>'
 b.firstChild.onsubmit=e=>{e.preventDefault();try{fn?.(Object.fromEntries(new FormData(e.target)))}catch(err){$('notice').textContent=err.message}}
 b.showModal();b.scrollTop=0
}
function field(k,t,v='',type='text',req=false){return '<label>'+t+'<input name="'+k+'" type="'+type+'" value="'+esc(v)+'" '+(req?'required ':'')+(type==='date'?'max="'+today()+'"':type==='number'?'min="0.01" step="any"':'')+'></label>'}
function sel(k,t,l,v){return '<label>'+t+'<select name="'+k+'">'+opts(l,v)+'</select></label>'}
function newFarm(){modal('Nova fazenda',field('name','Nome da propriedade','','text',true),d=>{check(!db.some(f=>norm(f.name)===norm(d.name)),'Fazenda já cadastrada');$('query').value='';$('filter').value='Todos';save([...db,{name:d.name.trim(),animals:[]}],db.length)})}
function animal(i){
 let a=animals()[i]||{}
 modal(a.id?'Editar ficha':'Cadastrar animal',field('id','Brinco',a.id,'text',true)+field('rfid','RFID',a.rfid)+sel('type','Categoria',types,a.type)+sel('sex','Sexo',['F','M'],a.sex)+field('lot','Lote',a.lot)+field('breed','Raça',a.breed)+field('birth','Nascimento',a.birth,'date')+field('weight','Peso ao nascer (kg)',a.weight,'number')+field('mother','Brinco da mãe cadastrada',a.mother)+field('father','Pai',a.father),d=>change(f=>{
 d.id=norm(d.id);d.mother=norm(d.mother)
 if(a.id){check(a.id===d.id||!a.events.length,'Brinco com histórico. Mantenha a identificação.');if(a.mother&&a.birth&&f.animals.some(m=>norm(m.id)===norm(a.mother)&&m.events.some(e=>e.kind==='Parto'&&e.date===a.birth)))check(a.birth===d.birth&&norm(a.mother)===d.mother,'Nascimento vinculado a um parto. Confira a ficha da mãe.');for(let c of f.animals)if(norm(c.mother)===norm(a.id))c.mother=d.id;Object.assign(f.animals[i],d)}
 else f.animals.push({...d,events:[]})
 }))
}
function card(i){
 let a=animals()[i],w=wean(a),kids=animals().filter(c=>norm(c.mother)===norm(a.id))
 modal('Brinco '+a.id,'<span>'+esc(situacao(a))+'</span><p>'+esc([a.type,a.sex,a.breed,a.lot,a.rfid&&'RFID '+a.rfid,a.mother&&'Mãe '+a.mother,a.father&&'Pai '+a.father,a.birth&&'Nascimento '+br(a.birth),a.weight&&a.weight+' kg'].filter(Boolean).join(' · '))+'</p>'+
 (kids.length?'<p>Crias vinculadas • '+kids.map(c=>'<button type=button onclick="card('+animals().indexOf(c)+')">'+esc(c.id)+'</button>').join(' ')+'</p>':'')+
 (w?'<p>Desmama aos '+days(a.birth,w.date)+' dias'+(a.weight?' · Ganho diário '+((w.kg-a.weight)/days(a.birth,w.date)).toFixed(3)+' kg':'')+'</p>':'')+
 infoBlock(a,serviceInfo(a,today()))+summaryAnimal(a)+'<button type=button onclick="animal('+i+')">Editar ficha</button> <button type=button onclick="eventForm(\''+(a.type==='Bezerro'&&!w?'Desmama':(a.sex==='M'||a.type==='Bezerro')?'Pesagem':'IATF')+'\','+i+')">Registrar manejo</button><h3>Histórico</h3>'+ordered(a).reverse().map(e=>'<hr><strong>'+br(e.date)+' · '+esc(e.kind)+'</strong><p>'+esc([e.result,e.dest,e.bull,e.operator,e.protocol,e.ecc&&'ECC '+e.ecc,e.device,e.cyclic,e.induction,e.order,e.batch,e.center,e.heat,e.gnrh,e.kg&&e.kg+' kg',e.outcome,e.note].filter(Boolean).join(' · '))+'</p><button type=button onclick="cancelEvent('+i+','+a.events.indexOf(e)+')">Estornar</button>').join('')+(a.cancelled||[]).map(c=>'<p>Estorno • '+esc(c.event.kind)+' • '+esc(c.reason)+'</p>').join(''))
}
function cancelEvent(i,j){
 if(animals()[i].events[j].session)return modal('Manejo em rotina','<p>Para preservar a conferência do lote, este lançamento está protegido. Consulte a rotina na gestão.</p>')
 let e=animals()[i].events[j]
 modal('Estornar '+e.kind+' • '+br(e.date),field('reason','Motivo do estorno','','text',true),d=>change(f=>{
 let a=f.animals[i]
 check(d.reason.trim(),'Informe o motivo.')
 check(e.kind!=='Parto'||!f.animals.some(x=>norm(x.mother)===norm(a.id)&&x.birth===e.date),'Há uma cria vinculada. Parto protegido para conferência.')
 ;(a.cancelled??=[]).push({event:a.events.splice(j,1)[0],reason:d.reason.trim(),at:new Date().toISOString()})
 }),'Confirmar estorno')
}
function eventForm(k,i){
 if(globalThis.Routine&&desktop)return Routine.plan(k)
 let pool=animals().filter(a=>k==='Pesagem'?true:k==='Desmama'?a.birth&&!wean(a)&&a.type==='Bezerro':a.sex==='F'&&a.type!=='Bezerro')
 let a=pool.includes(animals()[i])?animals()[i]:pool[0]
 let pref=serviceKey()+'-'+k,defaults=JSON.parse(sessionStorage.getItem(pref)||'{}')
 let next=false
 modal('Registrar manejo',sel('kind','Manejo',kinds,k)+(a?'<label>Brinco<input name=id list=ids required value="'+esc(pool.includes(animals()[i])?a.id:'')+'"><datalist id=ids>'+opts(pool.map(x=>x.id))+'</datalist></label>'+field('date','Data',defaults.date||today(),'date',true)+ '<div id=profile></div>'+
 (k==='Parto'?sel('outcome','Resultado',['Nascido vivo','Natimorto'])+field('calf','Brinco da cria viva')+sel('sex','Sexo da cria',['F','M'])+field('kg','Peso ao nascer (kg)','','number')+field('bull','Pai'):['Pesagem','Desmama'].includes(k)?field('kg','Peso (kg)','','number',true):k.startsWith('DG')?sel('result','Diagnóstico',results,'Sem DG')+sel('dest','Destino',['','Reimplante','Boi','Descarte']):k==='D0'?field('protocol','Protocolo')+field('ecc','ECC')+field('device','Dispositivo / uso')+field('cyclic','Ciclicidade')+field('induction','Indução')+field('indProtocol','Protocolo de indução')+field('manufacturer','Fabricante do protocolo')+field('order','Ordem IATF'):k==='Perda'?'':field('bull','Touro')+field('operator','Inseminador / responsável')+(k==='IATF'?field('order','Ordem da IATF')+field('gestation','Gestação estimada (dias)',285,'number',true)+field('batch','Partida')+field('center','Central')+field('heat','Cio')+field('gnrh','GnRH'):''))+field('note','Observações')+(['D0','IATF','DG','DG final','Monta natural'].includes(k)?'<label class=again><input name=repeat type=checkbox '+(defaults.repeat?'checked':'')+'> Salvar e abrir próxima matriz</label>':''):'<p>Sem animais elegíveis. Para desmamar, cadastre a cria com data de nascimento. Para reprodução, selecione uma fêmea adulta ou novilha.</p>'),!a?null:d=>{let sticky={};change(f=>{
 let m=f.animals.find(x=>norm(d.id)&&(norm(x.id)===norm(d.id)||norm(x.rfid)===norm(d.id)));check(m&&pool.some(x=>x.id===m.id),'Confira o brinco e a categoria.')
 if(d.dest)check(['Vazia','Perda'].includes(d.result),'Confira o destino para esse DG.')
 if(k==='Parto'){
 m.type='Matriz'
 if(d.outcome==='Nascido vivo'){
 check(norm(d.calf),'Informe o brinco da cria.')
 f.animals.push({id:norm(d.calf),mother:m.id,father:d.bull,birth:d.date,sex:d.sex,type:'Bezerro',weight:d.kg,lot:m.lot,events:[]})
 }else check(!norm(d.calf),'Retire o brinco para natimorto.')
 }
 if(k==='IATF')d.context=serviceInfo(m,d.date)
 next=!!d.repeat
 for(let key of ['repeat','date','protocol','manufacturer','device','bull','operator','center','batch','gestation'])if(d[key]&&next)sticky[key]=d[key]
 delete d.repeat;delete d.id;m.events.push(d)
 })
 sessionStorage.setItem(pref,JSON.stringify(sticky))
 if(next){eventForm(k);$('box').firstChild.elements.id.focus()}
 })
 let fields=$('box').firstChild.elements
 if(fields&&a){for(let [key,value] of Object.entries(defaults))if(fields[key]&&key!=='repeat')fields[key].value=value;intelligent(pool,k)}
 $('box').querySelector('select').onchange=e=>eventForm(e.target.value,i)
}
function pack(f){return {schema,farms:[f]}}
function download(){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(pack(cur()),null,2)],{type:'application/json'}));a.download='Ciclo_'+cur().name+'_'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function convert(obj){
 if(obj.version==='REPROGEN_CENTRAL_V1_3')return legacy(obj);if(obj.schema===schema)return obj.farms
 check(['REPROGEN_DATA_CORE','REPROGEN_CAMPO'].includes(obj._schema||obj.schema)&&obj.animals,'Formato não reconhecido.')
 let groups=new Map()
 for(let [key,r] of Object.entries(obj.animals)){
 let name=String(r.context?.propriedade||r.propriedade||'').trim(),id=norm(r.id_visual||r.id||(Array.isArray(obj.animals)?'':key))
 check(name&&id,'Falta propriedade ou brinco no registro '+key)
 check(norm(name)!==norm(demo.name),'Use outro nome para a propriedade.');if(!groups.has(norm(name)))groups.set(norm(name),{name,animals:[]})
 let {d0={},iatf={},dg={},mn={},parto={}}=Object.fromEntries(Object.entries(r).filter(([,v])=>v!=null))
 let a={id,rfid:r.id_eletronico||'',sex:'F',type:norm(r.categoria||iatf.categoria||d0.categoria).includes('NOVILHA')?'Novilha':'Matriz',lot:r.lote||iatf.lote||d0.lote||mn.lote||'',breed:r.raca||iatf.raca||d0.raca||'',events:[],campo:r}
 function add(kind,t,extra={}){if(t)a.events.push({kind,date:date(t),...extra})}
 add('D0',d0.dataD0||d0.data,{ecc:d0.ecc,device:d0.dispositivo,protocol:r.protocolo||r.context?.protocolo})
 add('IATF',iatf.dataIATF||iatf.data,{bull:iatf.touro,batch:iatf.partida,order:iatf.ordemIATF||iatf.ordem,heat:iatf.cio,gnrh:iatf.gnrh,operator:iatf.inseminador})
 add('Monta natural',mn.data_servico||mn.dataCobertura||mn.data,{bull:mn.touro})
 let t=dg.dataDG||dg.data,final=[dg.dgFinal,dg.dg_final,dg.resultadoFinal,dg.resultado_final,dg.final,dg.DG_FINAL].find(x=>norm(x))
 function diagnosis(k,v,dt){
 if(v==null||String(v).trim()==='')return
 let result=({'1':'Prenha','0':'Vazia',PRENHA:'Prenha',GESTANTE:'Prenha',POSITIVO:'Prenha',VAZIA:'Vazia',NEGATIVO:'Vazia',PERDA:'Perda',ABORTO:'Perda','PERDA GESTACIONAL':'Perda',SDG:'Sem DG','SEM DG':'Sem DG'})[norm(v)]
 if(result==='Sem DG'&&!dt)return
 check(result&&dt,'Confira DG e data de '+id);add(k,dt,{result,dest:dg.destino})
 }
 diagnosis('DG',dg.resultado??dg.dg??dg.DG??dg.resultadoDG,t)
 diagnosis('DG final',final,dg.dataDGFinal||dg.dataFinal||t)
 add('Parto',parto.data||d0.dataParto||d0.data_parto,{note:[parto.sexoBez||parto.sexo,parto.obs].filter(Boolean).join(' ')})
 groups.get(norm(name)).animals.push(a)
 }
 return [...groups.values()]
}
function preview(obj){let snapshot=raw;
 let next=structuredClone(db),first=-1,count=0,updates=0,dup=0,report=[]
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
 for(let f of convert(obj)){
 validate(f)
 check(norm(f.name)!==norm(demo.name)||f.demo,'Nome reservado para testes.')
 let i=next.findIndex(x=>norm(x.name)===norm(f.name))
 if(i<0)i=next.push({name:f.name,animals:[]})-1
 if(first<0)first=i
 let map=new Map(next[i].animals.map(a=>[norm(a.id),a]))
 for(let a of f.animals){
 let prev=map.get(norm(a.id))
 if(prev){
 check(stable({...prev,events:[]})===stable({...a,events:[]}),'Conflito em '+f.name+', brinco '+a.id+'. Nenhum dado alterado.')
 let additions=a.events.filter(e=>!prev.events.some(x=>stable(x)===stable(e)))
 if(additions.length){prev.events.push(...additions);updates+=additions.length}else dup++
 }
 else{next[i].animals.push(a);count++}
 }
 validate(next[i]);report.push(esc(f.name)+' • '+f.animals.length+' animais')
 }
 check(first>=0,'Arquivo vazio')
 modal('Conferir importação',report.join('<br>')+'<p>'+count+' novos · '+updates+' manejos adicionais · '+dup+' sem novidade</p>'+(obj.schema!==schema?'<p>Os animais do Campo entram como fêmeas. Confira a categoria. Partos sem brinco de cria ficam apenas no histórico da mãe. A auditoria geral do Campo permanece no arquivo original.</p>':''),(count||updates)?()=>{ check(snapshot===raw,'Base alterada. Reabra o arquivo.');$('query').value='';$('filter').value='Todos';save(next,first)}:null,'Confirmar importação')
}
const url='https://wvllsdbpujfzpnwincot.supabase.co',apikey='sb_publishable_uvVY-OzCaA-egEqYtObBqA_X8AarmrX'
let token=''
async function api(path,body){
 let r=await fetch(url+path,{method:body?'POST':'GET',headers:{apikey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
 if(!r.ok)throw Error('Supabase '+r.status+' • confira o acesso e a conexão.')
 let t=await r.text();return t?JSON.parse(t):null
}
const fkey=f=>'@'+norm(f.name),end='/rest/v1/rp_ciclo_sync'
let busy=false,timer,msg='',installPrompt,stale=false
function persist(next){
 check(localStorage.getItem(key)===raw,'Dados alterados em outra aba. Recarregue a página.')
 let value=JSON.stringify(next)
 try{localStorage.setItem(key,value)}catch{throw Error('Memória local cheia. Não foi salvo. Exporte os dados.')}
 raw=value;state=next;db=next.farms
}
function showSync(){
 $('connection').textContent=token?'Conectado':'Conta'
 let pending=Object.values(state.meta).filter(x=>x.pending).length
 $('sync').textContent=(navigator.onLine?'':'Sem rede • ')+(pending?pending+' fazenda(s) por enviar. ':'')+(stale?'Outra aba salvou dados. Recarregue.':busy?'Sincronizando…':msg||(!token?'Entre na conta para sincronizar.':''))
}
function schedule(){clearTimeout(timer);if(token)timer=setTimeout(syncNow,1500)}
function openSync(){$('access').open=true;$('access').scrollIntoView({behavior:'smooth'})}
async function login(create=false){
 try{
 check(!busy,'Aguarde a sincronização.');logout()
 let u=await api(create?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('pass').value})
 if(!u.access_token){$('account').textContent='Confira seu e-mail para confirmar o cadastro e depois entre.';return}
 check(!state.owner||state.owner===u.user.id,'Este aparelho está vinculado a outra conta. Use outro perfil do navegador.')
 if(!state.owner&&db.some(f=>!f.demo)&&!confirm('Vincular esta base e enviar as fazendas locais para '+u.user.email+'?'))return
 persist({...state,owner:u.user.id})
 token=u.access_token;$('account').textContent=u.user.email;await syncNow()
 }catch(e){alert(e.message)}finally{$('pass').value=''}
}
function logout(){if(busy)return;token='';msg='';$('account').textContent='Sessão local encerrada';$('versions').replaceChildren();showSync()}
async function fetchFarm(row){
 let [v]=await api(end+'?select=dados&envio=eq.'+encodeURIComponent(row.envio))
 check(v&&norm(v.dados.name)===row.fazenda&&!v.dados.demo&&norm(v.dados.name)!==norm(demo.name),'Versão incompatível.')
 validate(v.dados);return v.dados
}
async function syncNow(){
 if(busy||stale)return
 if(!token||!navigator.onLine){showSync();return}
 busy=true;showSync()
 let conflicts=[]
 try{
 let remote=await api('/rest/v1/rpc/rp_atuais',{})
 if($('box').open||globalThis.Routine?.editing())return
 for(let row of remote){
 let k='@'+row.fazenda,m=state.meta[k]||{}
 if((m.rev||0)>=row.revisao)continue
 if(m.pending&&m.pending!==row.envio){conflicts.push(row.fazenda);continue}
 let snapshot=raw,f=await fetchFarm(row)
 if(raw!==snapshot||$('box').open||globalThis.Routine?.editing()){schedule();return}
 let farms=db.slice(),i=farms.findIndex(x=>fkey(x)===k)
 farms[i<0?farms.length:i]=f
 persist({...state,farms,meta:{...state.meta,[k]:{rev:row.revisao}}})
 }
 for(let f of db.slice()){
 let k=fkey(f),m=state.meta[k]
 if(f.demo||!m?.pending||conflicts.includes(norm(f.name))||db.find(x=>fkey(x)===k)!==f)continue
 let rev=(m.rev||0)+1
 await api(end,{fazenda:norm(f.name),dados:f,revisao:rev,envio:m.pending})
 let current=state.meta[k]
 persist({...state,meta:{...state.meta,[k]:{rev,pending:current.pending===m.pending?null:current.pending}}})
 }
 msg=conflicts.length?'Conflito em '+conflicts.join(', ')+'. As duas versões foram preservadas. Abra Conta → Versões.':'Última conferência às '+new Date().toLocaleTimeString('pt-BR')
 }catch(e){msg=e.message;if(msg.includes('401')){token='';msg='Sessão expirada. Entre novamente.'}}
 finally{busy=false;if(globalThis.Routine?.editing())showSync();else render()}
}
async function versions(){
 try{check(token,'Entre na conta.')
 let rows=await api(end+'?select=fazenda,revisao,envio,recebido&order=recebido.desc&limit=100')
 $('versions').textContent=rows.length?'Selecione uma versão para baixar ou comparar.':'Sem versões.'
 for(let row of rows){
 let b=document.createElement('button');b.textContent=row.fazenda+' · v'+row.revisao+' · '+new Date(row.recebido).toLocaleString('pt-BR')
 b.onclick=async()=>{try{
 let f=await fetchFarm(row),i=db.findIndex(x=>fkey(x)===fkey(f)),snap=raw
 let info='Nuvem • '+f.animals.length+' animais. Local • '+(db[i]?.animals.length||0)+' animais.'
 modal(row.fazenda,info+'<p><button type=button id=remoteDownload>Baixar versão da nuvem</button></p><p>Ao conciliar, apenas animais e manejos sem divergências serão reunidos. Conflitos de ficha exigem conferência manual.</p>',()=>{
 check(snap===raw&&i>=0&&!busy,'Confira a base local e tente novamente.')
 let merged=mergeFarm(db[i],f),farms=db.slice();farms[i]=merged
 persist({...state,farms,meta:{...state.meta,[fkey(f)]:{rev:row.revisao,pending:crypto.randomUUID()}}})
 $('box').close();render();schedule()
 },'Conciliar com a base local')
 $('remoteDownload').onclick=()=>fileOut('versao-'+row.revisao+'.json',JSON.stringify(pack(f)),'application/json')
 }catch(e){alert(e.message)}}
 $('versions').append(b)
 }
 }catch(e){alert(e.message)}
}
function stable(x){return JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)}
function mergeFarm(local,remote){
 check(stable(local.sessions||[])===stable(remote.sessions||[]),'Rotinas divergentes. Preserve as duas cópias para revisão.')
 let out=structuredClone(local),map=new Map(out.animals.map(a=>[norm(a.id),a]))
 for(let a of remote.animals){
 let b=map.get(norm(a.id));if(!b){out.animals.push(a);continue}
 check(stable({...a,events:[]})===stable({...b,events:[]}),'Fichas divergentes • '+a.id)
 for(let e of a.events)if(!b.events.some(x=>stable(x)===stable(e)))b.events.push(e)
 }
 validate(out);return out
}
function installApp(){if(installPrompt){installPrompt.prompt();installPrompt=null}else modal('Instalar no celular','<p>No Chrome para Android, abra o menu ⋮ e escolha Instalar aplicativo ou Adicionar à tela inicial. Abra o Campo conectado e aguarde a confirmação de disponibilidade offline antes de sair.</p>')}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
addEventListener('storage',e=>{if(e.key===key&&localStorage.getItem(key)!==raw){stale=true;showSync()}})
addEventListener('online',syncNow);addEventListener('offline',showSync)
setInterval(()=>{if(token&&!document.hidden&&!$('box').open)syncNow()},45000)
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('install').textContent='Instalar · offline pronto'}).catch(()=>{$('install').textContent='Offline indisponível'})
function timeline(a){
 let es=ordered(a),births=es.filter(e=>e.kind==='Parto'),last=births.at(-1),ia=es.filter(e=>e.kind==='IATF'),service=es.filter(e=>['Monta natural','IATF','Parto','Perda'].includes(e.kind)).at(-1)
 let forecast=''
 if(situacao(a)==='Prenha'&&service?.kind==='IATF'){
 let d=new Date(service.date);d.setUTCDate(d.getUTCDate()+Number(service.gestation||285));forecast=d.toISOString().slice(0,10)
 }
 return {births,last,ia,forecast,service,dpp:last?days(last.date,today()):null}
}
function summaryAnimal(a){
 let {births,last,ia,forecast,dpp}=timeline(a)
 return '<p>'+[ia.length+' IATF',births.length+' partos',last&&dpp+' dias pós-parto',births.length>1&&'Intervalo entre partos '+days(births.at(-2).date,last.date)+' dias',forecast&&'Parto estimado '+br(forecast)].filter(Boolean).join(' · ')+'</p>'
}
function columns(a){
 let {last,ia,forecast}=timeline(a)
 return '<small>Última IA<br>'+ (br(ia.at(-1)?.date)||'—')+'</small><small>Último parto<br>'+(br(last?.date)||'—')+'</small><small>Previsão<br>'+(br(forecast)||'—')+'</small>'
}
function rates(arr){
 let bulls=new Map()
 for(let a of arr){
 let active=null
 for(let e of ordered(a)){
 if(e.kind==='IATF'){
 if(!matchesIA(e)){active=null;continue}
 let name=norm(e.bull)||'Sem touro informado'
 if(!bulls.has(name))bulls.set(name,[])
 active={date:e.date};bulls.get(name).push(active)
 }else if(['Monta natural','Parto','Perda','D0'].includes(e.kind))active=null
 else if(active&&e.result==='Perda')active=null
 else if(active&&e.kind.startsWith('DG')&&e.date>active.date&&['Prenha','Vazia'].includes(e.result)&&!active.result)active.result=e.result
 }
 }
 return [...bulls].map(([name,ia])=>({name,total:ia.length,positive:ia.filter(i=>i.result==='Prenha').length,known:ia.filter(i=>i.result).length}))
}
function dashboard(arr){
 if(!desktop)return
 let ratesByBull=rates(arr),alerts=[],partos=0,weights=[]
 for(let a of arr){
 let {forecast,births,service}=timeline(a)
 partos+=births.length
 if(wean(a))weights.push(+wean(a).kg)
 if(forecast)alerts.push([forecast,a,'Parto estimado'])
 if(service?.kind==='IATF'&&['Aguardando DG','Sem DG'].includes(situacao(a)))alerts.push([service.date,a,'IA sem DG conclusivo'])
 }
 $('panel').innerHTML='<article><h2>Concepção por touro</h2><small>Primeiro DG conclusivo posterior à IATF e anterior ao próximo ciclo. Filtro por lote.</small>'+ratesByBull.map(r=>'<div class=row><strong>'+esc(r.name)+'</strong>'+r.positive+' / '+r.known+' · '+(r.known?(100*r.positive/r.known).toFixed(1)+'%':'—')+'</div><progress value="'+r.positive+'" max="'+(r.known||1)+'"></progress><small>'+r.total+' IA · '+(r.total-r.known)+' sem resultado atribuído</small>').join('')+'<p>'+partos+(partos===1?' parto · ':' partos · ')+weights.length+(weights.length===1?' desmama':' desmamas')+(weights.length?' · média de '+(weights.reduce((a,b)=>a+b,0)/weights.length).toFixed(1)+' kg':'')+'</p></article><article><h2>Agenda do lote</h2><small>Data da IA pendente ou previsão pela IA de referência, padrão de 285 dias.</small>'+alerts.sort((a,b)=>a[0].localeCompare(b[0])).map(([d,a,t])=>'<button class=item onclick="card('+animals().indexOf(a)+')"><strong>'+esc(a.id)+'</strong><small>'+t+'</small>'+br(d)+'</button>').join('')+(!alerts.length?'<p>Sem pendências de IA ou previsões.</p>':'')+'</article>'
}
function fileOut(name,body,mime='text/csv'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:mime}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function csv(){
 let rows=[['Fazenda','Brinco','RFID','Lote','Categoria','Sexo','Mãe','Nascimento','Situação','Última IA','Último parto','Previsão','Desmama kg']]
 for(let a of animals()){
 let t=timeline(a)
 rows.push([cur().name,a.id,a.rfid,a.lot,a.type,a.sex,a.mother,a.birth,situacao(a),t.ia.at(-1)?.date,t.last?.date,t.forecast,wean(a)?.kg])
 }
 fileOut('Rebanho-'+today()+'.csv','\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(';')).join('\r\n'))
}
const head='fazenda;brinco;sexo;categoria;lote;rfid;nascimento;mae;manejo;data;touro;resultado;peso'
function template(){fileOut('Modelo_REPROGEN.csv','\ufeff'+head+'\nExemplo;001;F;Matriz;A;;;;IATF;2026-01-10;Exemplo;;\nExemplo;001;F;Matriz;A;;;;DG;2026-02-15;;Prenha;')}
function parseCSV(text){
 let [header,...lines]=text.trim().split(/\r?\n/);check(header===head,'Baixe e use o modelo CSV sem alterar o cabeçalho.')
 return rowsToFarms(lines.filter(Boolean).map((l,i)=>{
 let v=l.split(';').map(x=>x.trim().replace(/^"|"$/g,''))
 check(v.length===13,'Colunas incorretas na linha '+(i+2))
 let [name,id,sex,type,lot,rfid,birth,mother,kind,t,bull,result,kg]=v
 return {name,a:{id,sex,type,lot,rfid,birth:birth?date(birth):'',mother},e:kind?{kind,date:date(t),bull,result,kg:kg.replace(',','.')}:null}
 }))
}
function rowsToFarms(rows){
 let groups=new Map()
 for(let {name,a,e} of rows){
 let k=norm(name)
 if(!groups.has(k))groups.set(k,{name,animals:[]})
 let list=groups.get(k).animals,prev=list.find(x=>norm(x.id)===norm(a.id))
 if(!prev)list.push({...a,events:e?[e]:[]})
 else{check(stable({...prev,events:[]})===stable({...a,events:[]}),'Cadastro divergente '+a.id);if(e)prev.events.push(e)}
 }
 return [...groups.values()]
}
function legacy(obj){
 check(obj.events?.length,'Backup sem eventos consolidados.')
 return rowsToFarms(obj.events.map(r=>{
 let p=r.payload||{},kind=({DG_30_60:'DG',DG_FINAL:'DG final',DG:'DG',PARTO:'Parto',D0:'D0',IATF:'IATF',MN:'Monta natural'})[norm(r.tipo)]
 check(kind,'Evento não reconhecido '+r.tipo)
 let result=kind.startsWith('DG')?({'1':'Prenha','0':'Vazia',PRENHA:'Prenha',VAZIA:'Vazia',PERDA:'Perda',PENDENTE:'Sem DG',SDG:'Sem DG'})[norm(p.resultado)]:undefined
 return {name:r.fazenda,a:{id:norm(r.id_animal),sex:'F',type:'Matriz'},e:{kind,result,date:date(r.data_evento),bull:p.touro,operator:r.operador,source:r}}
 }))
}
async function readFile(el){
 try{let f=el.files[0];if(!f)return;let body=await f.text();preview(/\.csv$/i.test(f.name)?{schema,farms:parseCSV(body)}:JSON.parse(body))}catch(e){alert(e.message)}finally{el.value=''}
}
render()
