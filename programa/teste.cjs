const assert=require('node:assert/strict'),fs=require('fs'),vm=require('node:vm')
const code=fs.readFileSync(__dirname+'/dist/app.js','utf8')
let net=[],offline=false
async function request(url,{body}){
 if(offline)throw Error('offline')
 let path=new URL(url),payload=JSON.parse(body||'null')
 let resp=data=>({ok:true,text:async()=>JSON.stringify(data)})
 if(path.pathname.includes('rpc'))return resp([...new Map(net.map(r=>[r.fazenda,r])).values()])
 if(payload){
 if(net.some(x=>x.fazenda===payload.fazenda&&x.revisao===payload.revisao))return {ok:false,status:409}
 net.push(payload);return resp(null)
 }
 return resp(net.filter(x=>x.envio===path.searchParams.get('envio').slice(3)))
}
function device(path='/'){
 let nodes={},mem=null
 let ctx=vm.createContext({crypto:require('crypto').webcrypto,structuredClone,URL,fetch:request,console,location:{pathname:path},navigator:{onLine:true},addEventListener(){},setInterval(){},clearTimeout(){},setTimeout(){},sessionStorage:{getItem(){},setItem(){}},localStorage:{getItem(){return mem},setItem(k,v){mem=v}},document:{getElementById(id){return nodes[id]??={value:id==='filter'?'Todos':'',firstChild:{},querySelector:()=>({}),querySelectorAll:()=>[],showModal(){},close(){}}}}})
 vm.runInContext(code+";let submit;modal=(title,body,fn)=>{submit=fn};token='test';",ctx)
 return src=>vm.runInContext(src,ctx)
}
async function test(){
 let a=device(),b=device('/central.html')
 a("newFarm();submit({name:'Teste'});animal();submit({id:'001',sex:'F',type:'Matriz',rfid:'000111'})")
 a("eventForm('IATF');submit({kind:'IATF',id:'000111',date:'2025-01-01',bull:'ABC'})")
 offline=true;await a('syncNow()');assert(a('state.meta["@TESTE"].pending'));offline=false
 await a('syncNow()');await b('syncNow();');b('idx=1;render()')
 assert.equal(b('situacao(animals()[0])'),'Aguardando DG')
 a("eventForm('DG');submit({kind:'DG',result:'Prenha',id:'001',date:'2025-02-01'})")
 assert.equal(a('timeline(animals()[0]).forecast'),'2025-10-13')
 assert.equal(a('rates(animals())[0].positive'),1)
 b("eventForm('Pesagem');submit({kind:'Pesagem',kg:410,id:'001',date:'2025-01-30'})")
 await a('syncNow()');await b('syncNow()')
 assert.match(b('msg'),/Conflito/);assert.equal(net.length,2)
 assert.equal(b('mergeFarm(cur(),'+JSON.stringify(net.at(-1).dados)+').animals[0].events.length'),3)
 assert.throws(()=>a("eventForm('Parto');submit({kind:'Parto',id:'001',date:'2025-10-14',outcome:'Nascido vivo',calf:'001',sex:'F'})"),/repetido/)
 a("eventForm('Parto');submit({kind:'Parto',id:'001',date:'2025-10-14',outcome:'Nascido vivo',calf:'002',sex:'F',kg:'35'})")
 assert.equal(a("situacao(animals()[0])"),'Pós-parto')
 assert.throws(()=>a("eventForm('Desmama');submit({kind:'Desmama',id:'002',date:'2025-10-01',kg:204})"),/nascimento/)
 a("eventForm('Desmama');submit({kind:'Desmama',id:'002',date:'2026-05-01',kg:204})")
 a("eventForm('IATF');submit({kind:'IATF',id:'001',date:'2026-06-01'})")
 await a('syncNow()');await a('syncNow()');assert.equal(net.length,3)
 let c=device('/central.html');await c('syncNow()');c('idx=1;render()')
 assert.equal(c('situacao(animals()[1])'),'Desmamado');assert.equal(c('situacao(animals()[0])'),'Aguardando DG')
 assert.equal(c("parseCSV(head+'\\nF;0001;F;Matriz;A;;;;IATF;2026-01-10;T;;')[0].animals[0].id"),'0001')
 c("preview({_schema:'REPROGEN_CAMPO',animals:{'001':{context:{propriedade:'X'},iatf:{dataIATF:'03/05/2026'},dg:{dataDG:'2026-06-10',resultado:'prenha',dgFinal:'0'}}}});submit()")
 assert.equal(c('situacao(animals()[0])'),'Vazia')
 c("preview(pack(cur()))");assert.equal(c("submit"),null)
 c("preview({schema:'REPROGEN_DATA_CORE',animals:[{id:'001',propriedade:'Y',iatf:{data:'2026-08-10'}}]});submit()")
 assert.equal(c("db.length"),4)
 assert.equal(c("legacy({events:[{fazenda:'F',id_animal:'04',data_evento:'2026-01-01',tipo:'IATF'}]})[0].animals[0].id"),'04')
 console.log('OK • Campo, Central, importações, conflito, retorno de rede e fila')
}
test().catch(e=>{console.error(e);process.exitCode=1})
