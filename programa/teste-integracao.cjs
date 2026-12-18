const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
let load=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8')
for(let file of ['index.html','central.html','rebanho.html','indicadores.html']){
 let html=load(file)
 for(let m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(m[1])
 for(let m of html.matchAll(/<script src="([^"]+)"/g))if(!m[1].startsWith('https:'))new Function(load(m[1]))
}
const f={name:'Teste',animals:[{id:'0007',type:'Matriz',sex:'F',rfid:'00098',breed:'Nelore',lot:'A',events:[
 {kind:'D0',date:'2026-01-01',protocol:'5P',ecc:3},
 {kind:'IATF',date:'2026-01-10',bull:'T1'},
 {kind:'DG',date:'2026-02-11',result:'Vazia'},
 {kind:'IATF',date:'2026-03-01',bull:'T2'},
 {kind:'DG',date:'2026-04-11',result:'Prenha'}]},
 {id:'0008',type:'Bezerro',sex:'M',events:[]}]}
let c=load('central.html')
let ctx=vm.createContext({sessionStorage:{getItem:()=>f.name},localStorage:{getItem:k=>k==='rp-ciclo-v2'?JSON.stringify({farms:[f]}):null},store:{animals:{}},normalizeIATFRow:r=>r,normalizeMNRow:r=>r,farms:[f]})
vm.runInContext(c.slice(c.indexOf('var COLUMNS ='),c.indexOf('var renderCache ='))+load('central-ciclo.js')+';var projection=cicloRows(farms);'+load('campo-ciclo.js')+';RPField.setup(store)',ctx)
assert.equal(ctx.projection.ia.length,2)
assert.equal(ctx.projection.ia[0]['DG 30 a 60d'],'0')
assert.equal(ctx.projection.ia[1]['DG 30 a 60d'],'1')
assert.equal(ctx.projection.ia[0]['PROTOCOLO UTILIZADO'],'5P')
assert.equal(ctx.projection.ia[1]['NOME TOURO'],'T2')
assert.equal(Object.keys(ctx.store.animals).length,1)
assert.equal(ctx.store.animals['0007'].id_eletronico,'00098')
assert.equal(ctx.store.animals['0007'].dg.resultado,'prenha')
console.log('OK • Campo e Central • originais, vínculo de DG por serviço e seleção das matrizes')
