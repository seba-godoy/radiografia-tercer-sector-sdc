#!/usr/bin/env python3
"""Exporta la edición descriptiva a un HTML autónomo con datos intactos."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
ENTRY='preview/descriptiva/app.mjs'
DATA=[
 'analisis/px-r1-2b-attribution-31p-147links-v1.json',
 'preview/h0/h1-data.json',
 'analisis/mf1-banco-26-fuentes-v1.json',
 'analisis/mf1-metodos-contrato-HM-v1.json',
]
IMPORT=re.compile(r'import\s*\{([^}]+)\}\s*from\s*[\"\']([^\"\']+)[\"\'];?')

RUNTIME=r'''
const editionBase='/preview/descriptiva/index.html';
function editionSearch(){return location.hash.startsWith('#?')?location.hash.slice(1):'?scope=tercer_sector';}
function editionHref(){return 'https://sdc.local'+editionBase+editionSearch();}
function editionHash(url){const parsed=new URL(url,'https://sdc.local');return '#'+(parsed.search||'?scope=tercer_sector');}
const editionHistory={
 pushState:(state,title,url)=>history.pushState(state,title,editionHash(url)),
 replaceState:(state,title,url)=>history.replaceState(state,title,editionHash(url))
};
const editionData=JSON.parse(document.getElementById('edition-data').textContent);
async function editionFetch(url){
 if(!Object.prototype.hasOwnProperty.call(editionData,url))throw new Error('Recurso no integrado: '+url);
 return {ok:true,status:200,json:async()=>JSON.parse(JSON.stringify(editionData[url]))};
}
// Mantiene las anclas de lectura separadas de la navegación de la aplicación.
document.addEventListener('click',event=>{
 const anchor=event.target.closest('a[href^="#"]');
 if(!anchor)return;
 const href=anchor.getAttribute('href');
 if(href.startsWith('#?'))return;
 const id=decodeURIComponent(href.slice(1));
 const target=document.getElementById(id);
 if(target){event.preventDefault();target.scrollIntoView({block:'start',behavior:'instant'});}
},true);
function editionLinks(){
 for(const anchor of document.querySelectorAll('a[href^="'+editionBase+'"]'))anchor.setAttribute('href',editionHash(anchor.getAttribute('href')));
}
new MutationObserver(editionLinks).observe(document.getElementById('app'),{childList:true,subtree:true});
editionLinks();
const editionModules={};
'''

def js_string(value):
    return json.dumps(value,ensure_ascii=False).replace('<','\\u003c')

def build():
    html=(ROOT/'preview/descriptiva/index.html').read_text(encoding='utf8')
    loaded=set();chunks=[]
    def module(path):
        path=Path(path).as_posix()
        if path in loaded:return
        code=(ROOT/path).read_text(encoding='utf8')
        imports=list(IMPORT.finditer(code))
        for match in imports:
            target=match.group(2)
            dependency=target.lstrip('/') if target.startswith('/') else (Path(path).parent/target).as_posix()
            module(dependency)
        def replace_import(match):
            target=match.group(2)
            dependency=target.lstrip('/') if target.startswith('/') else (Path(path).parent/target).as_posix()
            names=re.sub(r'\s+as\s+',':',match.group(1))
            return 'const {'+names+'}=editionModules['+js_string(dependency)+'];'
        code=IMPORT.sub(replace_import,code)
        exports=re.findall(r'export\s+(?:const|let|var|function)\s+(\w+)',code)
        code=re.sub(r'\bexport\s+(?=(?:const|let|var|function)\b)','',code)
        if re.search(r'^\s*(?:import|export)\b',code,re.M):raise ValueError('ES module no soportado: '+path)
        code=code.replace('location.search','editionSearch()').replace('location.href','editionHref()')
        if path==ENTRY:
            code=re.sub(r'\bhistory\b','editionHistory',code)
            code=re.sub(r'\bfetch\(','editionFetch(',code)
        chunks.append('editionModules['+js_string(path)+']=(function(){\n'+code+'\nreturn {'+','.join(exports)+'};\n})();')
        loaded.add(path)
    module(ENTRY)
    html=re.sub(r'<link\b[^>]*href="https://fonts\.[^>]*>','',html)
    def css(match):
        href=re.search(r'href="([^"]+)"',match.group(0)).group(1)
        if not href.startswith('/'):raise ValueError('CSS externo no integrado')
        return '<style>\n'+(ROOT/href.lstrip('/')).read_text(encoding='utf8')+'\n</style>'
    html=re.sub(r'<link\b[^>]*rel="stylesheet"[^>]*>',css,html)
    html=re.sub(r'<script type="module"[^>]*></script>','',html)
    def asset(match):
        path=match.group(1);raw=(ROOT/path.lstrip('/')).read_bytes()
        return 'src="data:image/png;base64,'+base64.b64encode(raw).decode()+'"'
    html=re.sub(r'src="(/[^\"]+\.png)"',asset,html)
    payload={}
    for path in DATA:
        original=json.loads((ROOT/path).read_text(encoding='utf8'))
        payload['/'+path]=original
    raw_data=json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    if json.loads(raw_data)!=payload:raise ValueError('Datos integrados diferentes')
    script='(function(){\n'+RUNTIME+'\n'+'\n'.join(chunks)+'\n})();'
    script=re.sub(r'</script',r'<\\/script',script,flags=re.I)
    html=html.replace('</body>','<script type="application/json" id="edition-data">'+raw_data+'</script>\n<script>'+script+'</script>\n</body>')
    html=html.replace('href="/preview/descriptiva/index.html?vista=fuentes&amp;scope=tercer_sector"','href="#?vista=fuentes&amp;scope=tercer_sector"')
    html=html.replace('href="/preview/descriptiva/index.html"','href="#?scope=tercer_sector"')
    if re.search(r'<(?:script|img|link)\b[^>]*(?:src|href)="/(?!/)',html):raise ValueError('Dependencia local pendiente')
    return html.encode('utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=ROOT/'dist/Radiografia_Tercer_Sector.html')
    args=parser.parse_args();raw=build()
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_bytes(raw)
    print(json.dumps({'file':str(args.output),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}))
