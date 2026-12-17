const assert=require('node:assert/strict')
const html=require('fs').readFileSync(__dirname+'/index.html','utf8')
const elements={},document={getElementById(id){return elements[id]??={value:id==='filter'?'Todos':'',firstChild:{},querySelector:()=>({}),showModal(){},close(){}}}}
let saved
const localStorage={getItem(){},setItem(k,v){saved=JSON.parse(v)}}
eval(html.split('<script>')[1].split('</script>')[0]+ '\n;('+ tests.toString()+')()')
function tests(){
 let submit
 modal=(title,body,fn)=>{submit=fn}
 eventForm('Parto')
 let data={id:'035',date:'2026-11-01',kind:'Parto',calf:'001',sex:'F',outcome:'Nascido vivo'}
 assert.throws(()=>submit({...data}),/repetido/)
 assert.equal(animals().length,4)
 submit({...data,calf:'002'})
 assert.equal(situacao(animals()[2]),'Pós-parto')
 eventForm('Desmama')
 assert.throws(()=>submit({id:'002',date:'2026-10-01',kind:'Desmama',kg:'180'}),/nascimento/)
 submit({id:'002',date:'2026-12-10',kind:'Desmama',kg:'180'})
 eventForm('IATF')
 submit({id:'035',date:'2026-12-11',kind:'IATF'})
 assert.equal(situacao(saved[0].animals[2]),'Aguardando DG')
 assert.equal(situacao(saved[0].animals[4]),'Desmamado')
 card(2);card(4)
 let back={_schema:'REPROGEN_CAMPO', animals:{'010':{context:{propriedade:'Teste'},iatf:{dataIATF:'03/05/2026'},dg:{dataDG:'2026-06-10',resultado:'prenha',dgFinal:'0'}}}}
 preview(back);submit()
 assert.equal(situacao(animals()[0]),'Vazia')
 preview(back);assert.equal(submit,null)
 preview({schema:'REPROGEN_DATA_CORE',animals:[{id:'010',propriedade:'Outra',iatf:{data:'2026-08-10'}}]});submit()
 assert.equal(db.length,3)
 preview(pack(cur()));assert.equal(submit,null)
 assert.throws(()=>preview({...pack(cur()),farms:[{name:'Outra',animals:[{...animals()[0],lot:'XX'}]}]}),/Conflito/)
 preview(JSON.parse(require('fs').readFileSync(__dirname+'/exemplo.json','utf8')));submit();assert.equal(situacao(animals()[1]),'Desmamado')
 console.log('OK')
}
