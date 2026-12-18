// O formulário clássico conserva sua própria base local por propriedade.
const RPField=(()=>{
 const norm=v=>String(v??'').trim().toUpperCase(),key='rp-ciclo-v2',ls=localStorage
 const farms=JSON.parse(ls.getItem(key)||'{}').farms||[]
 const choice=sessionStorage.getItem('farm')
 const farm=farms.find(f=>f.name===choice&&!f.demo)
 const storeKey='rp-campo22:'+(farm?'@'+norm(farm.name):'local')
 let remembered=ls.getItem(storeKey),seeded=0
 function setup(store){
 if(!farm)return
 let known=new Set(Object.values(store.animals).map(x=>norm(x.id_visual)))
 for(let a of farm.animals){
 if(a.sex!=='F'||a.type==='Bezerro')continue
 let id=norm(a.id)
 if(!id||id in store.animals||known.has(id))continue
 let events=[...a.events].sort((x,y)=>x.date.localeCompare(y.date))
 let last=k=>events.filter(x=>x.kind===k).at(-1),b=last('Parto'),d=last('D0'),i=last('IATF'),m=last('Monta natural'),g=events.filter(x=>['DG','DG final','Perda'].includes(x.kind)).at(-1)
 let common={lote:a.lot||'',raca:a.breed||'',categoria:a.category||a.type}
 let ctx={propriedade:farm.name,municipio:a.city||'',protocolo:d?.protocol||a.setup?.protocol||'',ano:String(new Date().getFullYear())}
 let v={id,id_visual:id,id_principal:id,id_eletronico:a.rfid||'',ids_alternativos:[],context:ctx,history:[],editHistory:[],state:'vazio',_rpSeed:true}
 if(d||b||a.lot||a.breed||a.setup)v.d0={...common,dataD0:d?.date||'',dataParto:b?.date||'',ordemIATF:d?.order||a.setup?.order||'',dispositivo:d?.device||a.setup?.device||'',ecc:d?.ecc||a.setup?.ecc||'',ciclicidade:d?.cyclic||'',inducao:d?.induction||''}
 if(i&&(!b||i.date>b.date)&&(!d||i.date>=d.date))v.iatf={...common,dataIATF:i.date,touro:i.bull||'',inseminador:i.operator||'',partida:i.batch||'',ordemIATF:i.order||'',gnrh:i.gnrh||'',cio:i.heat||''}
 if(m&&(!b||m.date>b.date))v.mn={...common,data:m.date,touro:m.bull||''}
 if(g&&(!b||g.date>b.date)&&(!i||g.date>=i.date)&&(!d||g.date>=d.date))v.dg={resultado:g.kind==='Perda'?'perda':({Prenha:'prenha',Vazia:'vazia',Perda:'perda'})[g.result]||'sdg',dataDG:g.date,destino:g.dest||''}
 store.animals[id]=v;seeded++
 }
 }
 function message(t){let el=document.getElementById('rpStatus');el.textContent=t;el.hidden=false}
 function persist(data){
 if(ls.getItem(storeKey)!==remembered){message('Outra aba alterou a base. Exporte o JSON antes de recarregar.');return false}
 try{let raw=JSON.stringify(data);ls.setItem(storeKey,raw);remembered=raw}
 catch{message('Falha ao salvar no aparelho. Exporte o JSON agora.');return false}
 }
 function boot(){
 const selector=document.getElementById('rpFarm')
 selector.add(new Option('Campo local',''))
 for(let f of farms.filter(x=>!x.demo))selector.add(new Option(f.name,f.name))
 selector.value=farm?.name||''
 selector.onchange=()=>{sessionStorage.setItem('farm',selector.value);location.reload()}
 if(farm)for(let id of ['d0Prop','iaProp','mnProp']){let input=document.getElementById(id);if(input){input.value=farm.name;input.readOnly=true}}
 if(farm){
 let all=JSON.parse(ls.getItem(storeKey)||'{}')
 if(all.animals&&Object.values(all.animals).some(a=>a.context?.propriedade&&norm(a.context.propriedade)!==norm(farm.name)))message('Confira as propriedades antes de transferir.')
 }
 if(seeded)message(seeded+(seeded===1?' fêmea carregada do Rebanho • ':' fêmeas carregadas do Rebanho • ')+farm.name)
 }
 return {setup,boot,persist,storeKey}
})()
