// On-device Whisper inference. No media is sent to external services; only model and runtime files are downloaded.
const MODULE='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const MODELS={tiny:'Xenova/whisper-tiny',base:'Xenova/whisper-base'};
let recognizer=null,loaded=null,library=null,busy=false;
function send(id,type,data={}){self.postMessage({id,type,...data})}
async function engine(id,key){
 if(recognizer&&loaded===key)return recognizer;
 if(recognizer){await recognizer.dispose();recognizer=null;loaded=null}
 send(id,'status',{message:'Loading the speech engine…'});
 if(!library){
  library=await import(MODULE);
  const {env}=library;env.allowLocalModels=false;env.useBrowserCache=true;
  // Cross-origin-isolated threads are not available on all hosted browsers.
  if(env.backends?.onnx?.wasm){env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,self.navigator.hardwareConcurrency||2)):1;env.backends.onnx.wasm.proxy=false;}
 }
 const files=new Map();
 recognizer=await library.pipeline('automatic-speech-recognition',MODELS[key],{device:'wasm',dtype:'q8',progress_callback:p=>{
   if(p.status==='progress'&&p.file){files.set(p.file,{loaded:Number(p.loaded)||0,total:Number(p.total)||0});const values=[...files.values()];const bytes=values.reduce((n,v)=>n+v.loaded,0),total=values.reduce((n,v)=>n+v.total,0);send(id,'download',{bytes,total,file:p.file,pct:Math.round(p.progress||0)})}
   else if(p.status==='initiate')send(id,'status',{message:'Preparing model files…'});
  }});
 loaded=key;return recognizer;
}
self.onmessage=async({data:d})=>{
 if(d?.type!=='transcribe'||busy)return;const {id,key,language,audio}=d;busy=true;
 try{
  if(!MODELS[key]||!(audio instanceof Float32Array)||!audio.length)throw Error('No valid audio supplied.');
  const run=await engine(id,key);send(id,'status',{message:'Recognizing speech and generating word timestamps…'});
  const opts={task:'transcribe',return_timestamps:'word',chunk_length_s:25,stride_length_s:4};
  if(language&&language!=='hinglish')opts.language=({en:'english',hi:'hindi',ur:'urdu'})[language];
  let result;try{result=await run(audio,opts);}catch(e){if(!/cross attention|cross_attentions|alignment.heads|timestamps/i.test(e.message||''))throw e;send(id,'status',{message:'Word alignment unavailable; extracting timed speech segments…'});result=await run(audio,{...opts,return_timestamps:true});result.estimatedWordTiming=true;}send(id,'complete',{result});
 }catch(error){send(id,'error',{message:error?.message||String(error)});}finally{busy=false;}
};
