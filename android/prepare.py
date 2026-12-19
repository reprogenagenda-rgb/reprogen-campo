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
