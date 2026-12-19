// node teste.cjs • simula DOM, armazenamento e servidor. Sem dados reais.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>new vm.Script(s));
const main=scripts.find(s=>s.includes('var LS_KEY='));
const ids={},db=new Map(),noop=()=>{};
class Element{
 constructor(){this.options=[];this.appendChild=noop;this.style={};this.children=[];this.value='';this.dataset={};this.classList={add:noop,remove:noop,toggle:noop,contains:()=>false};}
 replaceChildren(...kids){this.children=kids;}
 append(k){this.children.push(k)}
 add(k){this.append(k)}
 showModal(){} close(){} focus(){} reset(){} scrollIntoView(){} addEventListener(){} setAttribute(){} getAttribute(){return ''} querySelectorAll(){return []}
}
function el(k){return ids[k]??=new Element()}
const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const data={animals:{},events:[],meta:{}};
for(const [i,f] of ['ALFA','BETA'].entries()){
 const id=f+'|001';
 data.animals[id]={id,id_visual:'001',id_eletronico:'12300'+i,context:{propriedade:f},iatf:{dataIATF:'2024-01-01',lote:'L12'},dg:{resultado:'prenha',dataDG:'2024-03-01'},history:[]};
}
db.set('reprogen_v10',JSON.stringify(data));
const env={document:{getElementById:el,createElement:()=>new Element(),querySelector:el,querySelectorAll:()=>[],addEventListener:noop,body:new Element()},localStorage:storage,Option:Element,addEventListener:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,navigator:{},confirm:()=>true,alert:noop,console,AbortSignal};
env.window=env;
vm.runInNewContext(main.replace('var LS_KEY=',"window.restore=importJSON;window.liveImport=x=>importJSON(x);window.current=()=>store;window.d0test=()=>_doSaveD0();var LS_KEY="),env);
function set(k,v){el(k).value=v}
const state=()=>JSON.parse(db.get('reprogen_v10'));
const before=db.get('reprogen_v10');
el('cpRead').onclick();set('cpQ','123001');el('cpQ').oninput();
assert.equal(el('cpList').children.length,1);
el('cpList').children[0].onclick();assert.match(el('cpInfo').textContent,/BETA/);assert(el('cpForm').hidden);assert.equal(before,db.get('reprogen_v10'));
el('cpNew').onclick();set('cpFarm','BETA');el('cpFarm').onchange();el('cpList').children[0].onclick();
set('cpN','2');set('cpTag0','100');set('cpTag1','100');set('cpDay','2024-10-13');
const submit=()=>el('cpForm').onsubmit({preventDefault:noop});
submit();assert.match(el('cpMsg').textContent,/Brinco/);
set('cpTag1','101');set('cpDay','2023-01-01');submit();assert.match(el('cpMsg').textContent,/data/);
set('cpDay','2024-10-13');const write=storage.setItem;storage.setItem=()=>{throw Error('Quota')};submit();
assert.equal(before,db.get('reprogen_v10'));assert(!env.current().animals['BETA|001'].parto);
storage.setItem=write;submit();assert.equal(state().events.at(-1).tipo,'PARTO');
assert.equal(state().animals['BETA|001'].parto.crias.length,2);assert(!state().animals['ALFA|001'].parto);
el('cpList').children[0].onclick();assert(el('cpForm').hidden);
vm.runInNewContext(scripts.find(s=>s.includes('function resumoDia()')),env);
env.resumoDoDia();assert.match(el('printArea').innerHTML,/Partos/);assert.match(el('printArea').innerHTML,/gemelar/);
console.log('Consulta, separação, validações, falha de gravação, gêmeos, evento e duplicidade OK');
async function cloud(){
 const backup=JSON.stringify({_schema:"REPROGEN_CAMPO",animals:{"NOVA|1":{id:"1",context:{propriedade:"NOVA"},history:[]}},events:[{tipo:"DG",animalId:"NOVA|1"}]}); env.liveImport(backup);assert.equal(state().animals["NOVA|1"].id,"1");assert.equal(state().events.at(-1).tipo,"DG");const saved=getSaved();function getSaved(){return db.get("reprogen_v10")};env.liveImport(backup);assert.equal(saved,getSaved());console.log("Backup importado com eventos e reimportação bloqueada OK");
 let rows=[];
 env.fetch=async(path,opts)=>{
  let body;
  if(path.includes('/auth/'))body={access_token:'fake',user:{id:'id'}};
  else if(opts.body){rows=[JSON.parse(opts.body)];return {ok:true,status:201}}
  else body=rows;
  return {ok:true,status:200,json:async()=>body};
 };
 set('cloud-key','sb_publishable_test');set('cpEmail','teste@example.org');set('cpPass','demo');set('cpProperty','BETA');
 await el('cpUpload').onclick();assert.deepEqual(Object.keys(rows[0].animais),['BETA|001']);
 delete env.current().animals['BETA|001'];const s=state();delete s.animals['BETA|001'];db.set('reprogen_v10',JSON.stringify(s));
 set('cpPass','demo');await el('cpDownload').onclick();assert.equal(state().animals['BETA|001'].parto.crias.length,2);
 rows[0].animais['BETA|001'].parto.obs='outro';set('cpPass','demo');await el('cpDownload').onclick();assert.match(el('cpStatus').textContent,/Conflito/);
 console.log('Cópia, restauração e conflito simulados OK');
 set('d0Id','123001');set('d0Data','2025-04-10');set('d0Prop','BETA');set('d0Lote','L13');env.d0test();
 assert.equal(state().animals['BETA|001'].partosAnteriores.length,1);assert.equal(state().animals['BETA|001'].state,'D0');
 console.log('Novo ciclo D0 OK');
}
cloud();
