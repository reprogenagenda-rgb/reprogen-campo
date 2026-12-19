from pathlib import Path
s=Path('index.html').read_text()
s=s.replace('function dlBlob(blob,name){',"""function dlBlob(blob,name){
  const reader=new FileReader();
  reader.onload=()=>{prompt('CAMPO:'+name,reader.result.split(',')[1]);};
  reader.onerror=()=>alert('Falha ao preparar o arquivo.');
  reader.readAsDataURL(blob);
}
function dlBrowser(blob,name){""")
s=s.replace("if('serviceWorker' in navigator){","if(false){")
s=s.replace('</head>',"""<style>html,body{box-sizing:border-box}body{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}</style></head>""")
s=s.replace('window.print();',"prompt('IMPRIMIR','');")
s=s.replace('JSON exportado:', 'Arquivo preparado:')
Path('out/assets/index.html').write_text(s)
s=s.replace('    /* Backup padrão (animals é objeto) */',"""    if(obj && obj._schema==='REPROGEN_CAMPO' && obj.animals && typeof obj.animals==='object' && !Array.isArray(obj.animals)){
      const rows=Object.entries(obj.animals);
      if(!rows.length)throw Error('Backup sem animais.');
      if(rows.some(([k,a])=>!k||k in Object.prototype||!a||typeof a!=='object'||Array.isArray(a)))throw Error('Confira a identificação das matrizes.');
      const exists=rows.filter(([k])=>Object.hasOwnProperty.call(store.animals,k)).length;
      if(exists)throw Error(exists+' matrizes já existem neste aparelho. A restauração foi interrompida para preservar a base.');
      const farms=new Set(rows.map(([,a])=>getPropAnimal(a)||'Sem propriedade'));
      if(!confirm('Importar '+rows.length+' matrizes de '+farms.size+' propriedade(s) para o Campo?'))return;
      const old=store,first=!Object.keys(store.animals).length;
      store={...store,animals:{...store.animals,...obj.animals},events:[...store.events,...(Array.isArray(obj.events)?obj.events:[])]};
      if(first){
        if(Array.isArray(obj.touros))store.touros=obj.touros;
        if(Array.isArray(obj.protocolos))store.protocolos=obj.protocolos;
        if(obj.meta)store.meta={...store.meta,...obj.meta,pendingLink:null};
        if(obj.protocoloObs)store.protocoloObs=obj.protocoloObs;
      }
      if(!saveStore(true)){store=old;throw Error('Sem espaço para restaurar o backup.');}
      navTo('base');alert('Importação concluída. '+rows.length+' matrizes. Confira a Consulta rápida.');return;
    }
    /* Backup padrão (animals é objeto) */""")
s=s.replace("    _version:'10.20',","    _version:'1.1.0-android',protocoloObs:store.protocoloObs,")
s=s.replace('events:(store.events||[]).slice(-200)','events:(store.events||[])')
s=s.replace('if(c.history&&c.history.length>3)c.history=c.history.slice(-3);','')
s=s.replace('if(c.editHistory&&c.editHistory.length>30)c.editHistory=c.editHistory.slice(-30);','')
s=s.replace('if(store.events.length>500)store.events=store.events.slice(-500);','')
s=s.replace('<div class="cp row"><button id="cpRead">','''<div id="cpStart" hidden style="margin:8px 12px;padding:12px;background:#142635;border-radius:12px;color:#def;font:14px/1.4 system-ui">
<strong>Reprogen Campo · Android 1.1</strong>
<p style="margin:6px 0 10px">Já usa o Campo? No aplicativo anterior, abra Base e exporte o JSON. Selecione esse arquivo aqui.</p>
<button type="button" style="border:none;border-radius:8px;background:#71e7af;color:#08291d;font-weight:700;padding:12px" onclick="document.getElementById('fileInput').click()">Importar base do Campo</button>
</div><div class="cp row"><button id="cpRead">''')
s=s.replace('function renderAll(){','function renderAll(){byId("cpStart").hidden=Object.keys(store.animals).length>0;')
s=s.replace('function saveStore(strict){','function saveStore(strict){')
Path('out/assets/index.html').write_text(s)
