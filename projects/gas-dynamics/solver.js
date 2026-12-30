// A separate worker runs the 2.2.1 calculation modules without a server.
async function createSolver(){
  const offline=location.protocol==='file:'
  // Local files can't be imported from a worker with an opaque origin.
  if(offline)await Promise.all(['python-runtime.js','calculator.js?v=221'].map(src=>new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    Object.assign(script,{src,onload:resolve,onerror:reject})
    document.head.append(script)
  })))
  const source='self.onmessage=({data})=>('+boot.toString()+')(data)'
  const entry=offline?'data:text/javascript,'+encodeURIComponent(source):
    URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  const worker=new Worker(entry,{type:'module'})
  try{
    await new Promise((resolve,reject)=>{
      worker.onerror=reject
      worker.onmessage=({data})=>data.ready?resolve():reject()
      worker.postMessage(offline?{...window.localPython,models:window.gasLibrary}:{baseURL:new URL('.',location.href).href})
    })
    return worker
  }catch(error){
    worker.terminate()
    throw error
  }finally{if(!offline)URL.revokeObjectURL(entry)}
}

function boot({loader,asm,wasm,stdlib,lock,models,baseURL}){
  // Local workers have an opaque origin and WebKit blocks their blob imports.
  const asModule=text=>self.location.protocol==='data:'
    ?'data:text/javascript;charset=utf-8,'+encodeURIComponent(text)
    :URL.createObjectURL(new Blob([text],{type:'text/javascript'}))
  const bytes=raw=>Uint8Array.fromBase64?Uint8Array.fromBase64(raw):Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
  async function init(){
    if(baseURL){
      // Both bundles assign to window. Parse them here to avoid copying 17 MB from the UI.
      self.window={}
      await Promise.all([import(baseURL+'python-runtime.js'),import(baseURL+'calculator.js?v=221')])
      ;({loader,asm,wasm,stdlib,lock}=self.window.localPython)
      models=self.window.gasLibrary
      delete self.window
    }
    // The two runtime files are bundled so double-clicking the HTML works offline.
    const base='https://runtime.invalid/'
    const assets={
      'pyodide.asm.wasm':[wasm,'application/wasm'],
      'python_stdlib.zip':[stdlib,'application/zip']
    }
    const get=self.fetch
    self.fetch=async (url,options)=>{
      const file=assets[String(url).slice(base.length)]
      if(!file)return get(url,options)
      return new Response(bytes(file[0]),{headers:{'Content-Type':file[1]}})
    }
    const [,module]=await Promise.all([import(asModule(loader)),import(asModule(asm))])
    const py=await loadPyodide({indexURL:base,createPyodideModule:module.default,lockFileContents:lock})
    self.fetch=get
    py.FS.writeFile('/gas.zip',bytes(models))
    py.runPython(`
import sys, math, json, runpy, io, contextlib
from dataclasses import asdict
sys.path.insert(0,'/gas.zip')
from ui.details import details
from ui.models import SOLVERS, number, core, GasError

def clean(x):
    if isinstance(x, float) and not math.isfinite(x):
        return '∞' if x>0 else '−∞' if x<0 else None
    if isinstance(x, (tuple,list)):
        return [clean(v) for v in x]
    if isinstance(x, dict):
        return {k:clean(v) for k,v in x.items()}
    return x

def calculate(raw):
    req=json.loads(raw)
    if req.get('check'):
        log=io.StringIO()
        with contextlib.redirect_stdout(log):
            try:
                runpy.run_module('tests.自检',run_name='__main__')
            except SystemExit:
                pass
        return json.dumps({'log':log.getvalue()})
    try:
        page,mode=req['page'],req['mode']
        k=core.check_k(number(req['k'],'绝热指数 k'))
        data={}
        for key,value in req['params'].items():
            angular=key in ('angle','a','b') or page==1 and mode==2
            data[key]=number(value,req.get('labels',{}).get(key,key),angular)
        result=SOLVERS[page](k,mode,data,req['pick'])
        out=asdict(result)
        if page==0:
            out["details"]=details(result,mode,k)
        return json.dumps(clean(out),ensure_ascii=False,allow_nan=False)
    except GasError as error:
        return json.dumps({'error':str(error)})
`)
    return py.globals.get('calculate')
  }
  init().then(solve=>{
    self.onmessage=({data})=>{
      try{
        const result=JSON.parse(solve(JSON.stringify(data)))
        self.postMessage({...result,id:data.id})
      }catch(error){
        console.error(String(error),error.stack)
        self.postMessage({id:data.id,error:'计算未完成，请核对输入或重新载入网页版。'})
      }
    }
    self.postMessage({ready:true})
  },error=>{
    console.error(String(error))
    self.postMessage({ready:false})
  })
}
