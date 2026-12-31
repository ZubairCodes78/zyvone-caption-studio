'use strict';
const $=id=>document.getElementById(id), ctx=$('preview').getContext('2d'), video=$('video'), canvas=$('preview'), poster=$('poster');
const W=1080,H=1920,LIME='#C8F500',PAPER='#F2F1EC';
let typographyReady=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const lowPower=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||navigator.connection?.saveData===true;
let scrolling=false,scrollTimer=0;
const fontPromises=new Map();
function loadFont(spec){if(!fontPromises.has(spec))fontPromises.set(spec,document.fonts.load(spec).catch(()=>[]));return fontPromises.get(spec)}
const styleFontPromises=new Map();
// Match the font faces used by each renderer, rather than preloading the entire library.
const studioFontSpecs={signature:[['Montserrat',700],['Great Vibes',400]],stack:[['Anton',400]],pop:[['Inter Tight',800]],journal:[['Poppins',600],['Playfair Display',700,true]],keyword:[['Montserrat',800],['Inter Tight',700]],karaoke:[['Poppins',700]],press:[['Poppins',700],['Anton',400]],glass:[['Inter Tight',650]],type:[['DM Mono',500]],signal:[['Outfit',700]],marker:[['Montserrat',800]],clean:[['Inter Tight',600]]};
function loadStyleFonts(style,custom='style'){
 if(!style)return Promise.resolve();
 const key=style.id+'|'+custom;if(styleFontPromises.has(key))return styleFontPromises.get(key);
 let specs;
 if(style.layout==='reference')specs=style.rows.flatMap(r=>[[r.font,r.weight,!!r.italic],...(r.activeFont?[[r.activeFont,r.weight,!!r.activeItalic]]:[])]);
 else if(style.layout==='forge')specs=style.rows.flatMap(r=>[[r.f,r.w],...(r.emF?[[r.emF,r.emW||r.w]]:[])]);
 else if(style.layout==='studio')specs=studioFontSpecs[style.mode]||[];
 else if(FEATURED_MOTION.has(style.layout))specs=[['Barlow Condensed',700],['Bebas Neue',700],['Cormorant Garamond',700],['Caveat',700],['DM Mono',500],['Manrope',650]];
 else specs=[['Manrope',400],['Manrope',800],['Space Grotesk',800],['Playfair Reel',400,true]];
 if(custom!=='style')specs=[...specs.map(([,w,i])=>[custom,w,i]),...(FEATURED_MOTION.has(style.layout)?[['Manrope',650]]:[])];
 const promise=Promise.all(specs.filter(([f])=>f).map(([f,w,i])=>loadFont(font(80,f,w,!!i))));styleFontPromises.set(key,promise);return promise;
}
let editorFontKey='',editorFontGeneration=0;
function ensureEditorFonts(){
 const key=conf.style+'|'+conf.font;if(editorFontKey===key)return;
 editorFontKey=key;typographyReady=false;const generation=++editorFontGeneration;
 loadStyleFonts(STYLES.find(s=>s.id===conf.style),conf.font).then(()=>{
  if(generation!==editorFontGeneration)return;typographyReady=true;lastFrame='';scheduleEditor();
 });
}
// Only one static canvas paint per frame; skip work during active scrolling.
const paintQueue=new Map();let paintRAF=0;
function queuePaint(key,fn){paintQueue.set(key,fn);schedulePaint()}
function schedulePaint(){if(paintRAF||scrolling||document.hidden||!paintQueue.size)return;paintRAF=requestAnimationFrame(()=>{paintRAF=0;if(scrolling||document.hidden)return;const [key,fn]=paintQueue.entries().next().value||[];if(fn){paintQueue.delete(key);fn()}schedulePaint()})}

const STYLES=[
{id:'signature',label:'Signature editorial',family:'editorial',y:71,desc:'Montserrat and expressive calligraphy',fontNames:'Montserrat · Alex Brush',words:4,layout:'forge',rows:[{f:'Montserrat',sz:1.07,w:700,color:'ink',entrance:'rise',case:'upper'},{f:'Alex Brush',sz:2.1,w:400,color:'accent',entrance:'write'}],build:true,preset:{scale:124,motion:'none',accent:'#C8F500'}},
{id:'quiet',label:'Quiet cinema',family:'editorial',y:74,desc:'Elegant sentence-case serif'},
{id:'keyword',label:'Keyword focus',family:'kinetic',y:68,desc:'One spoken word in lime'},
{id:'karaoke',label:'Karaoke fill',family:'kinetic',y:73,desc:'Color fills the spoken word progressively'},
{id:'pop',label:'Precision pop',family:'kinetic',y:68,desc:'One active word with a restrained impact'},
{id:'stack',label:'Bold stack',family:'kinetic',y:67,desc:'Two lines of decisive typography'},
{id:'type',label:'Type-on',family:'editorial',y:73,desc:'Quiet letter-by-letter reveal'},
{id:'clean',label:'Clean subtitles',family:'editorial',y:83,desc:'Simple, readable subtitles'},
{id:'hook',label:'Layered headline',family:'editorial',y:23,desc:'Oversized accent word and small supporting context; foreground only'},
{id:'marker',label:'Lime marker',family:'highlight',y:70,layout:'marker',desc:'Moving ink-on-lime word marker',preset:{accent:'#C8F500',motion:'rise',letterCase:'upper',scale:118}},
{id:'paper',label:'Paper cut',family:'editorial',y:68,layout:'paper',desc:'Tactile paper strips and italic type',preset:{accent:'#F2E7CD',ink:'#F2F1EC',motion:'slide',scale:125}},
{id:'underline',label:'Ink underline',family:'highlight',y:71,layout:'underline',desc:'Animated hand-drawn accent line',preset:{accent:'#F6CF77',motion:'fade',scale:120}},
{id:'outline',label:'Outline impact',family:'kinetic',y:68,layout:'outline',desc:'Oversized outlined spoken word',preset:{accent:'#F2F1EC',ink:'#F2F1EC',letterCase:'upper',motion:'punch',scale:120}},
{id:'focus',label:'Focus frame',family:'kinetic',y:70,layout:'focus',desc:'Live framing around each spoken word',preset:{accent:'#C8F500',motion:'spring',scale:110}},
{id:'build',label:'Word build',family:'kinetic',y:70,layout:'build',desc:'Words build progressively into a phrase',preset:{accent:'#F2F1EC',ink:'#F2F1EC',motion:'rise',scale:115}},
{id:'duotone',label:'Double take',family:'editorial',y:67,layout:'duotone',desc:'Architectural typography and flowing serif',preset:{accent:'#E7BC90',motion:'flip',scale:110}},
{id:'ribbon',label:'Black ribbon',family:'cinema',y:79,layout:'ribbon',desc:'Film subtitle band with spoken-word accent',preset:{accent:'#F1D695',motion:'fade',scale:90}},
{id:'ledger',label:'Studio ledger',family:'editorial',y:68,layout:'ledger',desc:'Staggered left-aligned editorial typography',preset:{accent:'#C8F500',motion:'slide',align:'left',x:50,width:85,scale:115}},
{id:'halo',label:'Soft halo',family:'kinetic',y:69,layout:'halo',desc:'A luminous active word, quietly accented',preset:{accent:'#F5D69A',motion:'blur',scale:115}},
{id:'line',label:'Line break',family:'editorial',y:68,layout:'line',desc:'Small spaced context and dramatic type',preset:{accent:'#F2F1EC',motion:'wipe',scale:125}},
{id:'label',label:'Signal tag',family:'highlight',y:70,layout:'label',desc:'A precise outlined accent tag',preset:{accent:'#A7DBFA',motion:'rise',scale:104}},
{id:'stackbuild',label:'Stacked reveal',family:'kinetic',y:68,layout:'stackbuild',desc:'Staggered lines reveal word by word',preset:{accent:'#E5B7A8',letterCase:'upper',motion:'rise',scale:117}},
{id:'classic',label:'Film title',family:'cinema',y:72,layout:'classic',desc:'Quiet italic cinematic title',preset:{accent:'#F2E6CD',motion:'fade',scale:120}},
{id:'noir',label:'Noir label',family:'highlight',y:71,layout:'noir',desc:'Contrast label glides between words',preset:{accent:'#F2F1EC',motion:'fade',scale:108}},
{id:'megaphone',label:'Megaphone',family:'kinetic',y:70,layout:'megaphone',desc:'Tall condensed words with a fast vertical snap',preset:{accent:'#D8F83D',motion:'none',letterCase:'upper',scale:135,width:90}},
{id:'handnotes',label:'Handwritten emphasis',family:'editorial',y:69,layout:'handnotes',desc:'Loose handwritten word over clean bold context, drawn underline',preset:{accent:'#FFD45D',motion:'rise',scale:132}},
{id:'afterimage',label:'Afterimage',family:'kinetic',y:70,layout:'afterimage',desc:'Bold dimensional text with an offset accent and compact line',preset:{accent:'#A5E9DB',motion:'none',scale:133,letterCase:'upper'}},
{id:'framecut',label:'Frame cut',family:'highlight',y:70,layout:'framecut',desc:'Large black-on-cream / lime word tiles with staggered reveals',preset:{accent:'#D1F42C',ink:'#F8F3E8',motion:'none',scale:125,letterCase:'upper'}},
{id:'silkprint',label:'Silk print',family:'editorial',y:68,layout:'silkprint',desc:'Magazine-style oversized serif word and condensed supporting type',preset:{accent:'#F6D4A5',motion:'fade',scale:135}},
{id:'ticker',label:'Ticker tape',family:'kinetic',y:72,layout:'ticker',desc:'Moving word rail with a center selection window',preset:{accent:'#FFE36B',motion:'none',scale:122,letterCase:'upper'}},
{id:'neonink',label:'Neon ink',family:'highlight',y:69,layout:'neonink',desc:'Luminous hand-drawn underline and double-stroke active word',preset:{accent:'#F4A8FF',motion:'none',scale:125,letterCase:'upper'}},
{id:'clapper',label:'Clapper',family:'cinema',y:73,layout:'clapper',desc:'Cinematic two-tier caption with a film-strip wipe',preset:{accent:'#F2F1EC',motion:'wipe',scale:122,letterCase:'upper'}},
{id:'editorialtype',label:'Editorial type',family:'editorial',y:69,layout:'editorialtype',desc:'Bold condensed cover words and live handwritten annotation',preset:{accent:'#C8F500',motion:'none',scale:130}},
{id:'velocity',label:'Velocity',family:'kinetic',y:70,layout:'velocity',desc:'Slanted words enter in a quick lateral kinetic sweep',preset:{accent:'#FCB57B',motion:'none',scale:132,letterCase:'upper'}},
{id:'terminal',label:'Terminal type',family:'editorial',y:74,layout:'terminal',desc:'Monospaced typewriter reveal with a live caret',preset:{accent:'#BDEB88',motion:'none',scale:117}},
{id:'highline',label:'Highline',family:'highlight',y:69,layout:'highline',desc:'Asymmetric oversized active word on a moving textured underline',preset:{accent:'#CAE970',motion:'none',scale:134,letterCase:'upper'}}
];
const FORGE_STYLES=[
 {id:'flourish',label:'Flourish',family:'editorial',y:72,desc:'Editorial sans meets sweeping calligraphy in a word-timed two-row composition',fontNames:'Montserrat · Great Vibes',words:4,rows:[{f:'Montserrat',sz:1.08,w:700,case:'upper',color:'ink',entrance:'rise'},{f:'Great Vibes',sz:2.04,w:400,color:'accent',entrance:'write',lift:-.12}],build:true,preset:{accent:'#D9EE77',ink:'#FFFDF5',scale:122,motion:'none',width:88}},
 {id:'socialpress',label:'Social press',family:'kinetic',y:73,desc:'A condensed headline, geometric supporting type and a small moving highlight',fontNames:'Anton · Poppins',words:4,rows:[{f:'Poppins',sz:.86,w:700,color:'ink',entrance:'rise'},{f:'Anton',sz:1.93,w:400,case:'upper',color:'accent',entrance:'snap'},{f:'Poppins',sz:.78,w:700,color:'ink',entrance:'slide',offset:.23,align:'right'}],build:true,preset:{accent:'#FFD56B',scale:119,motion:'none',width:92}},
 {id:'studiojournal',label:'Studio journal',family:'editorial',y:73,desc:'Elegant serif headline with a live calligraphic annotation',fontNames:'Playfair Display · Alex Brush',words:4,rows:[{f:'Playfair Display',sz:1.36,w:700,color:'ink',entrance:'fade'},{f:'Alex Brush',sz:1.9,w:400,color:'accent',entrance:'write',offset:.08}],build:true,preset:{accent:'#FFC0A5',scale:120,motion:'none',width:90}},
 {id:'loudtype',label:'Loud type',family:'kinetic',y:71,desc:'One emphatic word with thick ink stroke and a restrained overscale',fontNames:'Archivo Black',words:1,rows:[{f:'Archivo Black',sz:2.55,w:400,color:'accent',case:'upper',fx:'stroke',entrance:'snap'}],build:false,preset:{accent:'#DBF469',scale:138,motion:'none',width:91}},
 {id:'inkloop',label:'Ink loop',family:'highlight',y:73,desc:'Real handwritten lettering with a drawn circle around the key word',fontNames:'Caveat · Inter Tight',words:4,rows:[{f:'Inter Tight',sz:1.20,w:750,color:'ink',emF:'Caveat',emSz:1.74,emW:700,fx:'circle',entrance:'rise'},{f:'Inter Tight',sz:1.20,w:750,color:'ink',emF:'Caveat',emSz:1.74,emW:700,fx:'circle',entrance:'rise'}],build:true,preset:{accent:'#FFBBE0',scale:123,motion:'none',width:89}},
 {id:'slabwave',label:'Slab wave',family:'kinetic',y:74,desc:'Heavy slab lettering with an offset outline and sudden accent row',fontNames:'Alfa Slab One · Righteous',words:4,rows:[{f:'Righteous',sz:1.05,w:400,color:'ink',entrance:'slide',offset:-.12},{f:'Alfa Slab One',sz:1.58,w:400,color:'accent',fx:'depth',case:'upper',entrance:'snap'}],build:true,preset:{accent:'#C2EAF0',scale:123,motion:'none',width:90}},
 {id:'shortfilm',label:'Short film',family:'cinema',y:78,desc:'A film title in high-contrast serif with a subtle script payoff',fontNames:'Libre Bodoni · Allura',words:5,rows:[{f:'Libre Bodoni',sz:1.36,w:700,color:'ink',entrance:'fade'},{f:'Allura',sz:1.86,w:400,color:'accent',entrance:'rise'}],build:true,preset:{accent:'#F4D7A0',scale:118,motion:'none',width:86}},
 {id:'honeyprint',label:'Honey print',family:'editorial',y:72,desc:'Textured golden serif, small sans row and a subtle luminous fill',fontNames:'DM Serif Display · Poppins',words:4,rows:[{f:'DM Serif Display',sz:1.87,w:400,color:'accent',fx:'gradient',entrance:'rise'},{f:'Poppins',sz:.91,w:700,color:'ink',entrance:'fade',offset:.13}],build:true,preset:{accent:'#F9CF84',scale:125,motion:'none',width:90}},
 {id:'tilewave',label:'Tile wave',family:'highlight',y:73,desc:'A moving highlight tile that follows the spoken word across a short phrase',fontNames:'Outfit',words:3,rows:[{f:'Outfit',sz:1.6,w:800,color:'ink',fx:'chip',entrance:'snap'}],build:false,preset:{accent:'#D4F86E',scale:128,motion:'none',width:93}},
 {id:'offsetpress',label:'Offset press',family:'kinetic',y:72,desc:'Staggered two-sided typography with a bold anchored middle line',fontNames:'Inter Tight · Teko',words:4,rows:[{f:'Inter Tight',sz:.93,w:800,color:'ink',align:'left',offset:-.11,entrance:'slide'},{f:'Teko',sz:2.06,w:700,case:'upper',color:'accent',entrance:'snap'},{f:'Inter Tight',sz:.98,w:800,color:'ink',align:'right',offset:.11,entrance:'rise'}],build:true,preset:{accent:'#B7E6FF',scale:128,motion:'none',width:91}},
 {id:'paperpress',label:'Paper press',family:'highlight',y:72,desc:'Layered typographic tape with outlined heavy ink',fontNames:'Fjalla One · Montserrat',words:4,rows:[{f:'Montserrat',sz:1.03,w:700,color:'ink',entrance:'rise'},{f:'Fjalla One',sz:1.77,w:400,case:'upper',color:'accent',fx:'paper',entrance:'slide',tilt:-.035}],build:true,preset:{accent:'#FFE3C3',scale:122,motion:'none',width:89}},
 {id:'roundabout',label:'Roundabout',family:'highlight',y:73,desc:'Rounded dimensional word chips with a soft pop',fontNames:'Fredoka',words:4,rows:[{f:'Fredoka',sz:1.5,w:700,color:'ink',fx:'bubble',entrance:'snap'},{f:'Fredoka',sz:1.5,w:700,color:'ink',fx:'bubble',entrance:'snap'}],build:true,preset:{accent:'#DCD4FF',scale:122,motion:'none',width:90}},
 {id:'broadcast',label:'Broadcast',family:'cinema',y:77,desc:'Compact multi-row subtitle with a bright streaming highlight',fontNames:'Roboto Condensed · Zilla Slab',words:5,rows:[{f:'Roboto Condensed',sz:1.24,w:700,color:'ink',entrance:'fade',fx:'bar'},{f:'Zilla Slab',sz:1.49,w:700,color:'ink',entrance:'rise',fx:'highlight'}],build:false,preset:{accent:'#EBD261',scale:119,motion:'none',width:89}},
 {id:'letterspace',label:'Letterspace',family:'kinetic',y:71,desc:'Futuristic outlined display type with a shifting bright emphasis',fontNames:'Unbounded · Oswald',words:3,rows:[{f:'Unbounded',sz:1.33,w:800,color:'accent',fx:'outline',entrance:'slide'},{f:'Oswald',sz:1.33,w:700,color:'ink',entrance:'rise'}],build:true,preset:{accent:'#F8F3E7',scale:121,motion:'none',width:90}},
 {id:'colorfield',label:'Color field',family:'editorial',y:72,desc:'Bold geometrical type and a dramatic large handwritten word',fontNames:'Righteous · Dancing Script',words:4,rows:[{f:'Righteous',sz:1.27,w:400,color:'ink',entrance:'rise'},{f:'Dancing Script',sz:1.85,w:700,color:'accent',fx:'underline',entrance:'write'}],build:true,preset:{accent:'#B8E3BC',scale:129,motion:'none',width:90}},
 {id:'tallstack',label:'Tall stack',family:'kinetic',y:71,desc:'Strong compact vertical stack with three distinct size levels',fontNames:'Anton · Bebas Neue · Poppins',words:5,rows:[{f:'Bebas Neue',sz:1.1,w:400,case:'upper',color:'ink',entrance:'rise'},{f:'Anton',sz:1.78,w:400,case:'upper',color:'accent',fx:'stroke',entrance:'snap'},{f:'Poppins',sz:.88,w:700,color:'ink',entrance:'slide'}],build:true,preset:{accent:'#F7B6A1',scale:131,motion:'none',width:90}}
].map(s=>({...s,layout:'forge'}));
STYLES.push(...FORGE_STYLES);
// A curated library: each entry is a distinct motion/composition system, not a color variant.
// Existing IDs are retained so saved projects continue to load.
const STUDIO_PICKS=[
 {id:'signature',label:'Signature editorial',family:'editorial',fontNames:'Montserrat · Great Vibes',method:'Handwriting reveal',desc:'Small precise context with an oversized continuous calligraphic phrase',words:5,y:72,mode:'signature',preset:{scale:136,width:90,accent:'#D8EA94',ink:'#FFFDF7',motion:'none',shadow:true}},
 {id:'stack',label:'Impact stack',family:'kinetic',fontNames:'Anton',method:'Punch-in headline',desc:'Tight, oversized condensed headline rows with a strong accent on the final statement',words:4,y:70,mode:'stack',preset:{scale:148,width:91,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'pop',label:'One word impact',family:'kinetic',fontNames:'Inter Tight',method:'Word-by-word pop',desc:'A single large word replaces the previous word with an elastic settle',words:1,y:71,mode:'pop',preset:{scale:146,width:86,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'studiojournal',label:'Editorial journal',family:'editorial',fontNames:'Playfair Display · Poppins',method:'Mask + italic emphasis',desc:'A typographic magazine headline with smaller neutral context and a serif keyword',words:5,y:72,mode:'journal',preset:{scale:142,width:90,accent:'#F0D8A8',ink:'#FFFDF7',motion:'none',shadow:true}},
 {id:'keyword',label:'Focus word',family:'highlight',fontNames:'Inter Tight · Montserrat',method:'Semantic highlight',desc:'Readable sentence case, exactly one emphasized meaning word, smooth focus',words:6,y:72,mode:'keyword',preset:{scale:130,width:90,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'karaoke',label:'Karaoke sweep',family:'highlight',fontNames:'Poppins',method:'Progressive fill',desc:'White words with a continuous spoken-word color fill, not a jump-cut highlight',words:6,y:77,mode:'karaoke',preset:{scale:125,width:91,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'socialpress',label:'Social press',family:'kinetic',fontNames:'Poppins · Anton',method:'Staggered headline',desc:'Small opening, dominant condensed middle and final editorial punctuation',words:4,y:69,mode:'press',preset:{scale:142,width:90,accent:'#F4D776',ink:'#FFFDF7',motion:'none',shadow:true}},
 {id:'noir',label:'Glass caption',family:'cinema',fontNames:'Inter Tight',method:'Glass + word focus',desc:'Minimal translucent charcoal capsule with soft word focus and a moving progress track',words:5,y:76,mode:'glass',preset:{scale:122,width:88,accent:'#D8EAA1',ink:'#FFFDF7',motion:'none',shadow:false}},
 {id:'type',label:'Typewriter',family:'editorial',fontNames:'DM Mono',method:'Letter-by-letter',desc:'Timed letter reveal in a clean monospaced sans with a real blinking cursor',words:5,y:76,mode:'type',preset:{scale:120,width:90,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'label',label:'Context cue',family:'highlight',fontNames:'Outfit',method:'Contextual icon accent',desc:'Clean text with a hand-designed contextual symbol for an idea, warning, or action',words:5,y:76,mode:'signal',preset:{scale:125,width:88,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'marker',label:'Lime editorial',family:'highlight',fontNames:'Montserrat',method:'Moving ink highlighter',desc:'Bold crisp neutral text with a hand-swiped lime marker behind the important word',words:5,y:73,mode:'marker',preset:{scale:134,width:90,accent:'#C8F500',ink:'#FFFFFF',motion:'none',shadow:true}},
 {id:'clean',label:'Clean documentary',family:'cinema',fontNames:'Inter Tight',method:'Quiet whole-line fade',desc:'Centered readable subtitle lines with restrained fade, designed for interviews',words:8,y:81,mode:'clean',preset:{scale:114,width:90,accent:'#F2F1EC',ink:'#FFFFFF',motion:'none',shadow:true}}
].map(s=>({...s,layout:'studio'}));
for(const s of STUDIO_PICKS){const i=STYLES.findIndex(a=>a.id===s.id);if(i!==-1)STYLES[i]={...STYLES[i],...s};else STYLES.push(s)}
const PICK_IDS=STUDIO_PICKS.map(s=>s.id);
STYLES.push(...REFERENCE_STYLES);

const GALLERY_ORDER=[...new Set([...REFERENCE_IDS,...PICK_IDS,...FORGE_STYLES.map(s=>s.id),'megaphone','handnotes','framecut','silkprint','afterimage','editorialtype','ticker','neonink','velocity','clapper','highline','terminal','signature','marker','outline','paper','duotone','focus','ledger','classic','underline','stackbuild','halo','noir','label','line','ribbon','build','keyword','karaoke','pop','stack','hook','quiet','type','clean'])];
const MOTIONS=[
{id:'none',label:'Still',desc:'No entrance animation'},
{id:'rise',label:'Silk rise',desc:'Smooth upward entrance'},
{id:'fade',label:'Soft focus',desc:'Elegant opacity dissolve'},
{id:'spring',label:'Elastic pop',desc:'Soft spring and settle'},
{id:'slide',label:'Side sweep',desc:'Horizontal slide with ease'},
{id:'wipe',label:'Mask reveal',desc:'Text revealed from left to right'},
{id:'blur',label:'Focus pull',desc:'Soft blur resolves into crisp type'},
{id:'flip',label:'Vertical unfold',desc:'Subtle vertical unfold'},
{id:'punch',label:'Punch in',desc:'Impact from overscale'},
];
const defaults=()=>({language:'en',aspect:'9:16',smartHighlight:false,motion:'rise',speed:300,intensity:65,exitMotion:false,style:'signature',x:50,y:71,scale:100,width:88,wordLimit:0,lineSpacing:100,tracking:0,wordSpacing:100,font:'style',align:'center',letterCase:'original',ink:'#F2F1EC',accent:LIME,shadow:true});
const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number(n)||0));const fmt=n=>{n=Math.max(0,n||0);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')};
let conf={...defaults(),...REFERENCE_STYLES.find(s=>s.id==='ac-signature').preset,style:'ac-signature'},cues=[],duration=8,mediaReady=false,transcribing=false,sourceFile=null,sourceUrl=null,demo=true,local=false,localServer=false,filter='reference',selected=0,drag=null,recording=false,recorder=null,abort=false,audioCtx=null,audioSource=null,audioDest=null,noticeTimer,styleImages=[],samplePristine=true,replayUntil=null,romanData=null;
const font=(size,f='Manrope',weight=800,italic=false)=>`${italic?'italic ':''}${weight} ${size}px "${f}"`;
function configure(c,t,size,f,weight=800,italic=false){c.font=font(size,f,weight,italic);c.textBaseline='middle';c.textAlign='left';c.lineJoin='round';c.lineCap='round';if(t.shadow){c.shadowColor='#000b';c.shadowBlur=size*.14;c.shadowOffsetY=size*.04}else{c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0}}
function drawText(c,text,x,y,size,f,weight,italic,color,s,align='center'){configure(c,s,size,f,weight,italic);c.textAlign=align;c.fillStyle=color;c.fillText(text,x,y)}
function splitWords(text){return text.trim().split(/\s+/).filter(Boolean)}
async function romanize(text){
 if(!/[؀-ۿऀ-ॿ]/.test(text))return text;
 if(!romanData){const res=await fetch('roman-map.json');if(!res.ok)throw Error('Roman dictionary unavailable');romanData=await res.json();}
 return text.normalize('NFC').replace(/[\u0900-\u0963\u0966-\u097f]+|[\u0620-\u065f\u0660-\u0669\u0670-\u06d3\u06f0-\u06f9]+/g,token=>{
  const lang=/[ऀ-ॿ]/.test(token)?'hi':'ur',d=romanData[lang];if(d.words[token])return d.words[token];
  if(lang==='ur'){return Array.from(token).map(ch=>d.letters[ch]??ch).join('');}
  let out='',chars=Array.from(token);
  for(let i=0;i<chars.length;i++){let ch=chars[i],next=chars[i+1];if(ch==='्'||ch==='़')continue;if(d.consonants[ch]){out+=d.consonants[ch];if(next==='़'){i++;next=chars[i+1]}if(next&&next!=='्'&&!(next in d.marks))out+='a';}else out+=d.marks[ch]??d.letters[ch]??ch;}
  return out;
 }).replace(/[।॥]/g,'.').replace(/،/g,',').replace(/۔/g,'.').replace(/؟/g,'?');
}
async function romanizeCues(){
 for(const cue of cues){if(cue.words?.length&&cue.words.length===splitWords(cue.text).length){for(const w of cue.words)w.text=await romanize(w.text);cue.text=cue.words.map(w=>w.text).join(' ');}else cue.text=await romanize(cue.text);}
}
function normalizeWordTimes(c){const a=splitWords(c.text);const span=Math.max(.06,c.end-c.start);return a.map((text,i)=>({text,start:c.start+span*i/a.length,end:c.start+span*(i+1)/a.length}))}
function makeCue(text,start,end,words=null,emphasis=null){return {text:String(text||''),start:Number(start),end:Number(end),words:words?.length?words:null,emphasis:Number.isInteger(emphasis)?emphasis:null}}
function wordInfo(cue,t){const words=cue.words?.length===splitWords(cue.text).length?cue.words:normalizeWordTimes(cue);let i=0;for(let j=0;j<words.length;j++)if(t>=words[j].start)i=j;const w=words[i]||{start:cue.start,end:cue.end,text:''};return {words,i,p:clamp((t-w.start)/Math.max(.03,w.end-w.start),0,1)}}
const cased=(s,c)=>c.letterCase==='upper'?s.toUpperCase():c.letterCase==='lower'?s.toLowerCase():s;
function fitText(c,text,size,f,w,italic,limit){configure(c,{shadow:false},size,f,w,italic);return c.measureText(text).width>limit?size*limit/Math.max(1,c.measureText(text).width):size}
function wrap(c,words,size,f,w,italic,max){configure(c,{shadow:false},size,f,w,italic);let out=[],line=[];for(const word of words){const next=[...line,word];if(line.length&&c.measureText(next.map(x=>x.text).join(' ')).width>max){out.push(line);line=[word]}else line=next}if(line.length)out.push(line);return out}
function textAlign(c,x,max,s){return s.align==='left'?x-max/2:s.align==='right'?x+max/2:x}
function wordLine(c,line,x,y,size,f,w,italic,s,wi,mode,max){
 configure(c,s,size,f,w,italic);const spacing=c.measureText(' ').width, widths=line.map(a=>c.measureText(a.text).width),full=widths.reduce((a,b)=>a+b,0)+spacing*Math.max(0,line.length-1);let at=s.align==='left'?x-max/2:s.align==='right'?x+max/2-full:x-full/2;
 line.forEach((a,k)=>{const active=a.idx===wi.i;let color=s.ink;if(mode==='keyword'&&active)color=s.accent;if(mode==='karaoke'&&a.idx<wi.i)color=s.accent;c.fillStyle=color;c.fillText(a.text,at,y);if(mode==='karaoke'&&active){c.save();c.shadowColor='transparent';c.beginPath();c.rect(at,y-size,widths[k]*wi.p,size*2);c.clip();c.fillStyle=s.accent;c.fillText(a.text,at,y);c.restore()}at+=widths[k]+spacing});
}
function motionFrame(age,remaining,length,s){
 const d=Math.max(.08,Math.min((s.speed||300)/1000,length*.55)),p=clamp(age/d,0,1),e=1-Math.pow(1-p,3),i=clamp(s.intensity/100,0,1),a={alpha:1,dx:0,dy:0,sx:1,sy:1,blur:0,reveal:1,rotation:0};
 switch(s.motion){
  case 'rise': a.dy=(1-e)*90*i;a.alpha=.15+.85*e;break;
  case 'fade': a.alpha=e;break;
  case 'spring': {const b=1-Math.cos(p*Math.PI*2.4)*Math.exp(-p*6);a.sx=a.sy=p===1?1:1+(b-1)*.5*i;a.alpha=clamp(p*5,0,1);break;}
  case 'slide': a.dx=-(1-e)*190*i;a.alpha=.15+.85*e;break;
  case 'wipe': a.reveal=e;break;
  case 'blur': a.blur=(1-e)*17*i;a.alpha=.15+.85*e;break;
  case 'flip': a.sy=1-(1-e)*.94*i;a.alpha=.2+.8*e;break;
  case 'punch': a.sx=a.sy=1+(1-e)*.65*i;a.alpha=clamp(p*4,0,1);break;
 }
 if(s.exitMotion)a.alpha*=clamp(remaining/Math.min(.20,length*.25),0,1);
 return a;
}
const presetConfig=style=>({...defaults(),style:style.id,y:style.y,...style.preset});
function rounded(c,x,y,w,h,r,fill,stroke=null,lw=3){
 c.save();c.shadowColor='transparent';c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}c.restore();
}
function premiumLine(c,tokens,x,y,sz,f,weight,s,wi,kind,max){
 if(!tokens.length)return;const gap=sz*.24;configure(c,s,sz,f,weight,false);
 const raw=tokens.map(a=>c.measureText(a.text).width),length=raw.reduce((a,b)=>a+b,0)+gap*(tokens.length-1);
 const ratio=Math.min(1,(max-50)/Math.max(1,length));sz*=ratio;configure(c,s,sz,f,weight,false);const gaps=sz*.24,widths=tokens.map(a=>c.measureText(a.text).width),full=widths.reduce((a,b)=>a+b,0)+gaps*(tokens.length-1);
 let at=s.align==='left'?x-max/2:s.align==='right'?x+max/2-full:x-full/2;
 tokens.forEach((a,i)=>{
  const active=a.idx===wi.i,prior=a.idx<wi.i,p=1-Math.pow(1-wi.p,3),w=widths[i],m=sz*.12;
  c.save();
  if((kind==='build'||kind==='stackbuild')&&!prior&&!active){c.restore();at+=w+gaps;return}
  if(kind==='marker'&&active){rounded(c,at-m,y-sz*.59,w+m*2,sz*1.14,sz*.10,s.accent)}
  if(kind==='noir'&&active){rounded(c,at-m,y-sz*.65,w+2*m,sz*1.30,sz*.30,'#10110fe8',s.accent,sz*.025)}
  if(kind==='label'&&active){rounded(c,at-m,y-sz*.59,w+2*m,sz*1.18,sz*.09,'#141817c9',s.accent,sz*.04)}
  if(kind==='underline'&&active){c.save();c.shadowColor='transparent';c.strokeStyle=s.accent;c.lineWidth=sz*.07;c.beginPath();c.moveTo(at,y+sz*.54);c.quadraticCurveTo(at+w*p*.5,y+sz*.65,at+w*p,y+sz*.48);c.stroke();c.restore()}
  if(kind==='build'&&active){c.globalAlpha*=Math.min(1,.25+wi.p*4);c.translate(0,(1-p)*sz*.22)}
  if(kind==='stackbuild'&&active){c.translate(at+w/2,y);const sc=1+.10*Math.exp(-wi.p*7);c.scale(sc,sc);c.translate(-at-w/2,-y)}
  c.fillStyle=active?(kind==='marker'?'#171915':kind==='noir'?s.accent:kind==='underline'?s.ink:s.accent):s.ink;
  if(kind==='noir'&&!active)c.globalAlpha*=prior?.65:.82;
  if(kind==='marker'&&active)c.shadowColor='transparent';
  c.fillText(a.text,at,y);c.restore();at+=w+gaps;
 });
}
const FEATURED_MOTION=new Set(['megaphone','handnotes','afterimage','framecut','silkprint','ticker','neonink','clapper','editorialtype','velocity','terminal','highline']);
function paintFeatured(c,tokens,x,y,max,base,s,wi,kind){
 const word=tokens[wi.i]?.text||tokens[0].text,whole=tokens.map(a=>a.text).join(' '),before=tokens.slice(0,wi.i).map(a=>a.text).join(' '),after=tokens.slice(wi.i+1).map(a=>a.text).join(' ');
 const sans=s.font==='style'?'Barlow Condensed':s.font,tall=s.font==='style'?'Bebas Neue':s.font,serif=s.font==='style'?'Cormorant Garamond':s.font,hand=s.font==='style'?'Caveat':s.font,mono=s.font==='style'?'DM Mono':s.font;
 const timing=wi.words[wi.i],wordLength=Math.max(.05,(timing?.end||.3)-(timing?.start||0));const u=1-Math.pow(1-clamp(wi.p*wordLength/Math.min(wordLength*.85,Math.max(.08,s.speed/1000)),0,1),3),power=s.intensity/100,lim=max*.94;
 const wfit=(t,size,f,w=700,it=false)=>fitText(c,t,size,f,w,it,lim);
 const center=(t,dy,size,f,w=700,color=s.ink,italic=false)=>drawText(c,t,x,y+dy,wfit(t,size,f,w,italic),f,w,italic,color,s,'center');
 const drawn=(t,size,f,w=700,color=s.ink,stroke=null,st=0)=>{
   configure(c,s,size,f,w);c.textAlign='center';
   if(stroke){c.strokeStyle=stroke;c.lineWidth=st;c.strokeText(t,0,0)}
   c.fillStyle=color;c.fillText(t,0,0);
 };
 const context=(dy,sz=base*.69)=>center(whole,dy,sz,'Manrope',650,s.ink);
 if(kind==='megaphone'){
  const sz=wfit(word,base*2.55,tall,400);context(-sz*.85,base*.68);
  c.save();c.translate(x,y+(1-u)*sz*.32*power);c.scale(1,Math.max(.35,1-(1-u)*.42*power));c.globalAlpha*=.35+.65*u;
  drawn(word,sz,tall,400,s.accent,'#131511',sz*.045);c.restore();return;
 }
 if(kind==='handnotes'){
  const groups=[];for(let i=0;i<tokens.length;i+=2)groups.push(tokens.slice(i,i+2));
  const lineh=base*1.52,top=y-(groups.length-1)*lineh/2;
  groups.forEach((g,i)=>{
   const parts=g.map(a=>{const active=a.idx===wi.i,sz=base*(active?1.95:1.10),f=active?hand:sans;configure(c,{shadow:false},sz,f,700);return {a,active,sz,f,w:c.measureText(a.text).width}});
   const gap=base*.18,total=parts.reduce((a,b)=>a+b.w,0)+gap*(parts.length-1),sc=Math.min(1,max*.91/Math.max(1,total));let at=-total/2;
   c.save();c.translate(x,top+i*lineh);c.scale(sc,sc);
   parts.forEach(m=>{c.save();c.translate(at+m.w/2,0);if(m.active){c.rotate(-.06);c.scale(.92+.08*u,.92+.08*u)}drawn(m.a.text,m.sz,m.f,700,m.active?s.accent:s.ink);
    if(m.active){const prog=Math.min(1,wi.p*2.8);c.shadowColor='transparent';c.strokeStyle=s.accent;c.lineWidth=base*.045;c.beginPath();c.moveTo(-m.w*.48,m.sz*.37);c.quadraticCurveTo(m.w*(prog*.5-.48),m.sz*.46,m.w*(prog-.48),m.sz*.32);c.stroke()}
    c.restore();at+=m.w+gap;});c.restore();
  });return;
 }
 if(kind==='afterimage'){
  const sz=wfit(word,base*2.42,sans,700);context(-sz*.8,base*.72);
  c.save();c.translate(x,y+sz*.06);const off=(.13+.10*(1-u)*power)*sz;configure(c,{shadow:false},sz,sans,700);c.textAlign='center';c.strokeStyle='#101110';c.lineWidth=sz*.065;
  for(let i=5;i>=1;i--){c.fillStyle=s.accent;c.fillText(word,off*i/5,-off*i/5)}c.strokeText(word,0,0);c.fillStyle=s.ink;c.fillText(word,0,0);c.restore();return;
 }
 if(kind==='framecut'){
  const sz=base*1.22,groups=wrap(c,tokens,sz,sans,700,false,max*.80),lh=sz*1.5;
  groups.forEach((g,row)=>{
   const text=g.map(a=>a.text).join(' '),size=wfit(text,sz,sans,700);
   configure(c,{shadow:false},size,sans,700);const widths=g.map(a=>c.measureText(a.text).width),gap=size*.28,total=widths.reduce((a,b)=>a+b,0)+gap*(g.length-1)+size*.24*g.length;
   const ratio=Math.min(1,(max-20)/Math.max(1,total)),yy=y+(row-(groups.length-1)/2)*lh;
   c.save();c.translate(x,yy);c.scale(ratio,ratio);let at=-total/2;
   g.forEach((a,i)=>{const m=size*.12,w=widths[i]+m*2,active=a.idx===wi.i; c.save();if(a.idx>wi.i)c.globalAlpha*=.62; if(active){c.translate(0,-(1-u)*size*.09);c.rotate(-.025*(1-u)*power)}
    rounded(c,at,-size*.65,w,size*1.3,size*.06,active?s.accent:s.ink);drawText(c,a.text,at+w/2,0,size,sans,700,false,'#151712',{...s,shadow:false});c.restore();at+=w+gap;});c.restore();
  });return;
 }
 if(kind==='silkprint'){
  const split=Math.max(1,Math.ceil(tokens.length/2)),top=tokens.slice(0,split),bottom=tokens.slice(split);
  if(!bottom.length){premiumLine(c,top,x,y,base*1.95,serif,700,s,wi,'plain',max);return}
  premiumLine(c,top,x,y-base*.83,base*1.08,tall,400,s,wi,'plain',max);
  premiumLine(c,bottom,x,y+base*.47,base*1.8,serif,700,s,wi,'plain',max);
  c.save();c.shadowColor='transparent';c.strokeStyle=s.accent;c.lineWidth=3;c.beginPath();c.moveTo(x-max*.22,y+base*1.42);c.lineTo(x-max*.22+max*.44*clamp(wi.p*2,0,1),y+base*1.42);c.stroke();c.restore();return;
 }
 if(kind==='ticker'){
  const sz=wfit(word,base*1.95,tall,400),boxW=Math.min(max*.85,Math.max(sz*1.5,(()=>{configure(c,{shadow:false},sz,tall,400);return c.measureText(word).width+sz*.42})()));
  c.save();c.translate(x,y);c.beginPath();c.rect(-max/2,-sz*.7,max,sz*1.4);c.clip();
  const prev=tokens[wi.i-1]?.text||'',next=tokens[wi.i+1]?.text||'';
  if(prev){c.save();c.globalAlpha*=.38;drawText(c,prev,-boxW/2-sz*.18-(1-u)*sz*.20,0,sz*.64,tall,400,false,s.ink,s,'right');c.restore()}
  if(next){c.save();c.globalAlpha*=.38;drawText(c,next,boxW/2+sz*.18+(1-u)*sz*.20,0,sz*.64,tall,400,false,s.ink,s,'left');c.restore()}
  rounded(c,-boxW/2,-sz*.63,boxW,sz*1.26,8,'#141611df',s.accent,sz*.028);
  c.translate((1-u)*sz*.17*power,0);drawn(word,sz,tall,400,s.accent);c.restore();context(sz*.93,base*.58);return;
 }
 if(kind==='neonink'){
  const sz=wfit(word,base*2.1,sans,700);context(-sz*.80,base*.70);
  c.save();c.translate(x,y);configure(c,{shadow:false},sz,sans,700);c.textAlign='center';c.strokeStyle=s.accent;c.lineWidth=sz*.06;c.shadowColor=s.accent;c.shadowBlur=sz*.17;c.globalAlpha*=.7+.3*u;c.strokeText(word,0,0);c.shadowBlur=0;c.fillStyle=s.ink;c.fillText(word,0,0);const tw=c.measureText(word).width;c.strokeStyle=s.accent;c.lineWidth=sz*.045;c.beginPath();c.moveTo(-tw*.5,sz*.57);c.lineTo(-tw*.5+tw*Math.min(1,wi.p*2.5),sz*.57);c.stroke();c.restore();return;
 }
 if(kind==='clapper'){
  const sz=wfit(word,base*1.7,tall,400);
  c.save();c.translate(x,y);rounded(c,-max*.48,-sz*.8,max*.96,sz*1.72,5,'#0C0D0Bd9');c.shadowColor='transparent';c.fillStyle=s.accent;c.fillRect(-max*.48,-sz*.8,max*.96*Math.min(1,wi.p*2.8),sz*.055);drawn(word,sz,tall,400,s.ink);c.restore();context(sz*1.16,base*.58);return;
 }
 if(kind==='editorialtype'){
  const split=Math.max(1,Math.ceil(tokens.length/2)),first=tokens.slice(0,split).map(a=>a.text).join(' '),second=tokens.slice(split).map(a=>a.text).join(' ');
  center(first,-base*.85,base*1.52,tall,400,s.ink);if(second)center(second,base*.38,base*1.78,tall,400,s.ink);
  const sz=wfit(word,base*1.62,hand,700);c.save();c.translate(x+max*.09,y+base*.93);c.rotate(-.14);configure(c,s,sz,hand,700);const tw=c.measureText(word).width;rounded(c,-tw/2-12,-sz*.51,tw+24,sz*1.03,8,'#191b15e0');c.globalAlpha*=.55+.45*u;drawn(word,sz,hand,700,s.accent);c.restore();return;
 }
 if(kind==='velocity'){
  const sz=wfit(word,base*2.18,sans,700);context(-sz*.8,base*.65);
  c.save();c.translate(x+(1-u)*max*.20*power,y+(1-u)*sz*.19);c.transform(1,0,-.20,1,0,0);c.globalAlpha*=.25+.75*u;drawn(word,sz,sans,700,s.accent,'#1A1B16',sz*.04);c.restore();return;
 }
 if(kind==='terminal'){
  const sz=base*.91,cursor=word.slice(0,Math.max(1,Math.ceil(wi.p*word.length))),txt=(before?before+' ':'')+cursor+'▌',rows=wrap(c,splitWords(txt).map((text,idx)=>({text,idx})),sz,mono,400,false,max*.88);
  rows.forEach((r,i)=>{const str=r.map(a=>a.text).join(' '),sz2=wfit(str,sz,mono,400);configure(c,{shadow:false},sz2,mono,400);const tw=c.measureText(str).width;rounded(c,x-tw/2-19,y+(i-(rows.length-1)/2)*sz*1.43-sz*.65,tw+38,sz*1.3,5,'#111813e8');drawText(c,str,x,y+(i-(rows.length-1)/2)*sz*1.43,sz2,mono,400,false,s.accent,s)});return;
 }
 if(kind==='highline'){
  const sz=wfit(word,base*2.03,tall,400);
  context(-sz*.83,base*.66);c.save();c.translate(x,y);configure(c,{shadow:false},sz,tall,400);const tw=c.measureText(word).width,progress=Math.min(1,wi.p*3);
  c.rotate(-.028);c.fillStyle=s.accent;c.fillRect(-tw/2-12,sz*.20,(tw+24)*progress,sz*.38);drawn(word,sz,tall,400,s.ink,'#141612',sz*.042);c.restore();return;
 }
}

function paintPremium(c,tokens,x,y,max,base,face,serif,s,wi,kind){
 if(!tokens.length)return;
 const active=tokens[wi.i]?.text||tokens[0].text,other=tokens.map(a=>a.text).join(' '),ax=textAlign(c,x,max,s);
 const sans=s.font==='style'?'Space Grotesk':face;
 const fit=(t,sz,f=face,w=800,it=false)=>fitText(c,t,sz,f,w,it,max*.92);
 const line=(t,dy,sz,f=face,w=800,it=false,color=s.ink,align=s.align)=>drawText(c,t,align==='center'?x:ax,y+dy,fit(t,sz,f,w,it),f,w,it,color,s,align);
 const group=Math.max(1,Math.ceil(tokens.length/2)),first=tokens.slice(0,group).map(a=>a.text).join(' '),second=tokens.slice(group).map(a=>a.text).join(' ');
 if(['marker','noir','underline','label','build','stackbuild'].includes(kind)){
  const sz=base*(kind==='stackbuild'?1.37:kind==='build'?1.12:1.1),lines=wrap(c,tokens,sz,sans,800,false,max*.86),lh=sz*1.32;
  lines.forEach((a,i)=>premiumLine(c,a,x,y+(i-(lines.length-1)/2)*lh,sz,sans,800,s,wi,kind,max));return;
 }
 if(kind==='outline'||kind==='focus'||kind==='halo'){
  const f=kind==='halo'?serif:sans,italic=kind==='halo',weight=italic?400:800,sz=fit(active,base*(kind==='outline'?2.1:1.8),f,weight,italic),pulse=1+.06*Math.exp(-wi.p*8);
  line(other,-sz*.76,base*.59,face,650,false,s.ink,'center');
  c.save();c.translate(x,y+sz*.16);c.scale(pulse,pulse);configure(c,s,sz,f,weight,italic);c.textAlign='center';const aw=c.measureText(active).width;
  if(kind==='outline'){c.strokeStyle=s.accent;c.lineWidth=sz*.042;c.strokeText(active,0,0);c.globalAlpha*=.07;c.fillStyle=s.accent;c.fillText(active,0,0)}
  if(kind==='focus'){rounded(c,-aw/2-sz*.2,-sz*.65,aw+sz*.4,sz*1.3,sz*.08,null,s.accent,sz*.029);c.fillStyle=s.ink;c.fillText(active,0,0)}
  if(kind==='halo'){c.shadowColor=s.accent;c.shadowBlur=sz*.23;c.fillStyle=s.accent;c.fillText(active,0,0)}
  c.restore();return;
 }
 if(kind==='paper'){
  if(!second){line(first,0,base*1.5,serif,400,true,s.accent);return}
  const topSize=fit(first,base*.80,sans,800),botSize=fit(second||first,base*1.35,serif,400,true);
  line(first,-botSize*.78,topSize,sans,800);
  const text=second||first;configure(c,s,botSize,serif,400,true);const tw=c.measureText(text).width;
  c.save();c.translate(x,y+topSize*.42);c.rotate(-.028);rounded(c,-tw/2-24,-botSize*.66,tw+48,botSize*1.32,3,s.accent);drawText(c,text,0,0,botSize,serif,400,true,'#171915',{...s,shadow:false},'center');c.restore();return;
 }
 if(kind==='duotone'){if(!second){line(first,0,base*1.5,serif,400,true,s.accent);return}const fs=fit(first.toUpperCase(),base*.92,sans,800),bs=fit(second||first,base*1.65,serif,400,true);line(first.toUpperCase(),-bs*.51,fs,sans,800);line(second||first,fs*.55,bs,serif,400,true,s.accent);return}
 if(kind==='ribbon'){
  const sz=base*.93,lines=wrap(c,tokens,sz,face,650,false,max*.89),lh=sz*1.27;
  rounded(c,x-max/2,y-lh*lines.length/2-14,max,lh*lines.length+28,7,'#080a08c9');
  lines.forEach((a,i)=>premiumLine(c,a,x,y+(i-(lines.length-1)/2)*lh,sz,face,650,s,wi,'plain',max));return;
 }
 if(kind==='ledger'){
  if(!second){line(first,0,base*1.4,sans,800,false,s.accent);return}
  const fs=fit(first,base*.83,sans,800),bs=fit(second||first,base*1.32,sans,800),left=x-max/2;
  c.save();c.shadowColor='transparent';c.fillStyle=s.accent;c.fillRect(left,y-bs*.65,10,bs*1.4);c.restore();
  drawText(c,first,left+34,y-bs*.52,fitText(c,first,fs,sans,800,false,max-45),sans,800,false,s.ink,s,'left');drawText(c,second||first,left+34,y+fs*.61,fitText(c,second||first,bs,sans,800,false,max-45),sans,800,false,s.accent,s,'left');return;
 }
 if(kind==='line'||kind==='classic'){
  const prefix=tokens.slice(0,-1).map(a=>a.text).join(' '),end=tokens.at(-1).text,it=kind==='classic',f=it?serif:sans,w=it?400:800,bs=fit(end,base*(it?1.65:2.05),f,w,it);
  if(prefix)line(it?prefix:prefix.toUpperCase(),-bs*.76,base*.62,face,650,false,s.ink);
  if(!it&&prefix){c.save();c.shadowColor='transparent';c.fillStyle=s.accent;c.fillRect(x-max*.2,y-bs*.43,max*.4,3);c.restore()}
  line(end,bs*.19,bs,f,w,it,s.accent);return;
 }
}

function focusWord(tokens,cue){return ZyvoneCore.keyword(tokens,cue)}
// Build visual captions from source word timestamps without rewriting the transcript.
function visualCue(cue,t,s,preset){
 const limit=Number(s.wordLimit)||Number(preset?.words)||0;if(!limit)return cue;
 const words=cue.words?.length===splitWords(cue.text).length?cue.words:normalizeWordTimes(cue);if(words.length<=limit)return cue;
 const groups=[];let g=[],chars=0;for(let i=0;i<words.length;i++){const w=words[i],prev=g.at(-1);if(g.length&&(g.length>=limit||(preset?.layout!=='reference'&&chars+w.text.length+1>31)||w.start-prev.end>.38||/[.!?]$/.test(prev.text))){groups.push(g);g=[];chars=0}g.push({...w,idx:i});chars+=w.text.length+1}if(g.length)groups.push(g);
 const selected=groups.findLast(a=>t>=a[0].start)||groups[0];if(!selected)return cue;
 const j=groups.indexOf(selected),end=j+1<groups.length?Math.min(cue.end,groups[j+1][0].start):cue.end;
 const emphasis=Number.isInteger(cue.emphasis)?selected.findIndex(w=>w.idx===cue.emphasis):undefined;
 return {...cue,text:selected.map(w=>w.text).join(' '),start:Math.max(cue.start,selected[0].start),end,words:selected,emphasis:emphasis>=0?emphasis:undefined}
}
function forgeGroups(tokens,count){
 const n=Math.min(count,tokens.length);if(!n)return [];const groups=[];let at=0;
 for(let i=0;i<n;i++){let len=Math.ceil((tokens.length-at)/(n-i));if(n===3&&tokens.length===4)len=i===1?2:1;groups.push(tokens.slice(at,at+len));at+=len}return groups;
}
function rowTypeface(spec,s){return s.font==='style'?spec.f:s.font}
function forgeColor(c,s,spec,active,em,sz){
 const normal=spec.color==='accent'?s.accent:s.ink;
 if(spec.fx==='highlight'&&active)return s.accent;
 if(spec.fx==='gradient'){const g=c.createLinearGradient(0,-sz*.55,0,sz*.55);g.addColorStop(0,s.ink);g.addColorStop(.35,s.accent);g.addColorStop(1,s.accent);return g}
 if(spec.fx==='outline')return '#0000';
 if((spec.fx==='circle'||spec.fx==='underline')&&em)return s.accent;
 return normal;
}
function paintForge(c,cue,tokens,wi,s,style,x,y,max,base,still,t){
 const groups=forgeGroups(tokens,style.rows.length),em=focusWord(tokens,cue),spacing=clamp(s.lineSpacing??100,70,160)/100,tracking=Number(s.tracking||0),gapFactor=(Number(s.wordSpacing??100)/100);
 const rows=groups.map((g,i)=>{let spec=style.rows[i]||style.rows[0];if(groups.length===1&&style.rows.length>1)spec=style.rows.reduce((a,b)=>a.sz>b.sz?a:b);
  const parts=g.map(a=>{const selected=a.idx===em,custom=s.font!=='style',f=!custom&&selected&&spec.emF?spec.emF:rowTypeface(spec,s),w=selected&&spec.emW&&!custom?spec.emW:spec.w,size=base*(selected&&spec.emSz&&!custom?spec.emSz:spec.sz),text=spec.case==='upper'?a.text.toUpperCase():a.text;configure(c,{shadow:false},size,f,w);if('letterSpacing'in c)c.letterSpacing=(tracking*size/100)+'px';const width=c.measureText(text).width;return {a,text,f,w,size,width,selected}});
  const biggest=Math.max(...parts.map(p=>p.size)),gap=biggest*.20*gapFactor,extra=spec.fx==='chip'||spec.fx==='bubble'?biggest*.24:0,full=parts.reduce((sum,p)=>sum+p.width+extra,0)+gap*(parts.length-1),scale=Math.min(1,(max*.95)/Math.max(1,full));return {spec,parts,gap,extra,full,scale,height:biggest*scale*(spec.f==='Great Vibes'||spec.f==='Alex Brush'||spec.f==='Allura'?.92:1.10)*spacing}
 });
 const totalH=rows.reduce((sum,r)=>sum+r.height,0);let top=y-totalH/2;
 for(const row of rows){const {spec,parts,full,scale,gap,extra,height}=row;const yy=top+height/2;top+=height;
  let dx=0,al=s.align==='center'?(spec.align||'center'):s.align;
  if(al==='left')dx=-(max-full*scale)/2;else if(al==='right')dx=(max-full*scale)/2;
  dx+=max*(spec.offset||0); // bounded by the editable text width
  dx=clamp(dx,-Math.max(0,(max-full*scale)/2),Math.max(0,(max-full*scale)/2));
  c.save();c.translate(x+dx,yy+base*(spec.lift||0));c.rotate(spec.tilt||0);c.scale(scale,scale);
  let at=-full/2;
  if(spec.fx==='bar')rounded(c,-full/2-18,-height/scale*.53,full+36,height/scale*1.06,7,'#11150fe5');
  for(const p of parts){const {a,text,f,w,size,width,selected}=p,active=a.idx===wi.i,prior=a.idx<wi.i,tokenW=width+extra,px=at+tokenW/2;at+=tokenW+gap;
   if(style.build&&a.idx>wi.i&&!still)continue;
   // Styles are laid out once at full size; words animate independently within that stable layout.
   const wt=wi.words[a.idx],age=wt?t-wt.start:0,span=Math.max(.07,Math.min((s.speed||250)/1000,wt?Math.max(.07,(wt.end-wt.start)*.9):.2)),p0=still||prior?1:clamp(age/span,0,1),e=1-Math.pow(1-p0,3),intensity=s.intensity/100;
   c.save();c.translate(px,0);if(active&&!still){switch(spec.entrance){case 'rise':c.translate(0,(1-e)*size*.36*intensity);c.globalAlpha*=.2+.8*e;break;case 'slide':c.translate(-(1-e)*size*.5*intensity,0);c.globalAlpha*=.25+.75*e;break;case 'snap':{const v=1+.13*Math.sin(p0*Math.PI)*intensity-.12*(1-e)*intensity;c.scale(v,v);break}case 'write':c.beginPath();c.rect(-width/2-size*.12,-size*1.5,(width+size*.24)*Math.max(.05,e),size*3);c.clip();break;case 'fade':c.globalAlpha*=.25+.75*e;break}}
   configure(c,s,size,f,w);if('letterSpacing'in c)c.letterSpacing=(tracking*size/100)+'px';c.textAlign='center';let color=forgeColor(c,s,spec,active,selected||active,size);
   if(spec.fx==='chip'&&active){rounded(c,-tokenW/2,-size*.63,tokenW,size*1.26,Math.max(5,size*.14),s.accent);color='#15180F';c.shadowColor='transparent'}
   if(spec.fx==='bubble'){rounded(c,-tokenW/2,-size*.66,tokenW,size*1.32,size*.25,active?s.accent:s.ink);color='#20211B';c.shadowColor='transparent'}
   if(spec.fx==='paper'){rounded(c,-width/2-size*.16,-size*.68,width+size*.32,size*1.36,size*.035,active?s.accent:'#F2F1EC');color='#1B1C17';c.shadowColor='transparent'}
   if(spec.fx==='stroke'||spec.fx==='depth'){c.save();c.shadowColor='transparent';if(spec.fx==='depth'){for(let j=5;j>0;j--){c.fillStyle='#151812';c.fillText(text,j*size*.018,j*size*.026)}}c.strokeStyle='#13150F';c.lineWidth=size*.065;c.strokeText(text,0,0);c.restore()}
   if(spec.fx==='outline'){c.strokeStyle=s.accent;c.lineWidth=size*.039;c.strokeText(text,0,0);if(active){c.fillStyle=s.accent;c.fillText(text,0,0)}}else{c.fillStyle=color;c.fillText(text,0,0)}
   if((spec.fx==='underline'&&(selected||active))||(spec.fx==='circle'&&(selected||active))){c.save();c.shadowColor='transparent';c.strokeStyle=s.accent;c.lineWidth=Math.max(3,size*.035);c.beginPath();const p1=still||prior?1:Math.max(.03,clamp(wi.p*2.7,0,1));if(spec.fx==='circle'){c.ellipse(0,0,width*.57,size*.58,-.12,Math.PI*.20,Math.PI*.20+2*Math.PI*p1)}else{c.moveTo(-width*.49,size*.48);c.quadraticCurveTo(-width*.49+width*p1*.5,size*.62,-width*.49+width*p1,size*.40)}c.stroke();c.restore()}
   c.restore()
  }
  c.restore()
 }
}

// Measured, word-timed typography: one shared renderer for preview, thumbnail and export.
// No reference artwork, proprietary preset data, or screenshot is used.
function paintStudio(c,cue,tokens,wi,s,style,x,y,max,base,still,t){
 if(!tokens.length)return;
 const mode=style.mode,selected=focusWord(tokens,cue),n=tokens.length,accent=s.accent,ink=s.ink,activity=clamp(s.intensity/100,0,1),lineSpacing=(s.lineSpacing??100)/100,track=Number(s.tracking||0)/100,wordSpace=(s.wordSpacing??100)/100;
 const f=(face)=>s.font==='style'?face:s.font;
 const ease=p=>1-Math.pow(1-clamp(p,0,1),3);
 const wordPhase=i=>{const w=wi.words[i];if(still||i<wi.i)return 1;if(i>wi.i||!w)return 0;return clamp((t-w.start)/Math.max(.05,Math.min((s.speed||300)/1000,(w.end-w.start)*.82)),0,1)};
 const casing=(text,upper)=>s.letterCase==='lower'?text.toLowerCase():s.letterCase==='upper'||upper?text.toUpperCase():text;
 function run(a,face,size,weight,opt={}){return {text:casing(a.text,opt.upper),idx:a.idx,ids:opt.ids||[a.idx],face:f(face),size,weight,italic:!!opt.italic,color:opt.color||ink,...opt}}
 const rr=(arr,face,size,w,opt={})=>arr.map(a=>run(a,face,size,w,opt));
 function measure(r){
  configure(c,{shadow:false},r.size,r.face,r.weight,r.italic);if('letterSpacing'in c)c.letterSpacing=track*r.size+'px';
  const m=c.measureText(r.text);return m.width+Math.max(0,-m.actualBoundingBoxLeft||0)*.15+Math.max(0,(m.actualBoundingBoxRight||m.width)-m.width);
 }
 function rowData(runs){
  const widths=runs.map(measure),size=Math.max(...runs.map(r=>r.size)),gap=size*.18*wordSpace,extra=runs.map((r,i)=>r.box?Math.max(size*.23,r.size*.27):0),total=widths.reduce((a,b)=>a+b,0)+gap*Math.max(0,runs.length-1)+extra.reduce((a,b)=>a+b,0);
  return {runs,widths,size,gap,extra,total,scale:Math.min(1,max*.96/Math.max(1,total))};
 }
 function wrapRuns(runs,cap=2){
  const result=[];let group=[];
  for(const r of runs){if(group.length&&rowData([...group,r]).total>max*.95&&result.length<cap-1){result.push(group);group=[]}group.push(r)}
  if(group.length)result.push(group);return result;
 }
 function line(runs,yy,opts={}){
  if(!runs.length)return;const d=rowData(runs),z=d.scale,ww=d.total*z,origin=s.align==='left'?x-max/2+ww/2:s.align==='right'?x+max/2-ww/2:x;
  c.save();c.translate(origin,yy);c.scale(z,z);let at=-d.total/2;
  if(opts.panel){const pad=d.size*.28,hh=d.size*1.58;rounded(c,-d.total/2-pad,-hh/2,d.total+pad*2,hh,opts.panel==='glass'?hh*.39:10,opts.panel==='glass'?'#141812D9':'#080A09C5',opts.panel==='glass'?'#FFFFFF35':null,2);
   if(opts.panel==='glass'){rounded(c,-d.total/2,-hh/2+hh*.88,d.total,4,2,'#FFFFFF34');rounded(c,-d.total/2,-hh/2+hh*.88,d.total*clamp((t-cue.start)/Math.max(.05,cue.end-cue.start),0,1),4,2,accent)}
  }
  for(let j=0;j<runs.length;j++){
   const r=runs[j],width=d.widths[j],extra=d.extra[j],px=at+(width+extra)/2;at+=width+extra+d.gap;
   const p=wordPhase(r.idx),lastId=r.ids.at(-1),isFuture=wi.i<r.idx&&!still,active=r.ids.includes(wi.i),spoken=wi.i>lastId||still;
   if((r.build||r.motion==='type')&&isFuture)continue;
   c.save();c.translate(px,0);
   const a=still?1:ease(p);
   if(r.motion==='pop'&&active&&!still){const z=1+(Math.sin(p*Math.PI)*.17-.12*(1-a))*activity;c.scale(z,z)}
   if(r.motion==='rise'&&active&&!still){c.translate(0,(1-a)*r.size*.48*activity);c.globalAlpha*=.3+.7*a}
   if(r.motion==='fade'&&active&&!still)c.globalAlpha*=.3+.7*a;
   // Joined script phrases remain typographically connected as the writing mask advances.
   if(r.motion==='write'&&!spoken){const k=r.ids.indexOf(wi.i);if(k<0){c.restore();continue}const prog=(k+ease(wi.p))/r.ids.length;c.beginPath();c.rect(-width/2-r.size*.26,-r.size*1.2,(width+r.size*.52)*prog,r.size*2.4);c.clip()}
   if(r.box){c.save();c.shadowColor='transparent';const k=active&&!still?Math.max(.08,a):1;
    if(r.box==='marker'){c.rotate(-.035);rounded(c,-(width+extra)/2,-r.size*.49,(width+extra)*k,r.size*.98,r.size*.08,accent)}
    else rounded(c,-(width+extra)/2,-r.size*.60,(width+extra)*k,r.size*1.20,r.size*.13,accent);
    c.restore();
   }
   configure(c,s,r.size,r.face,r.weight,r.italic);if('letterSpacing'in c)c.letterSpacing=track*r.size+'px';c.textAlign='center';
   if(r.stroke){c.save();c.shadowColor='transparent';c.strokeStyle='#10110DE8';c.lineWidth=r.size*.065;c.strokeText(r.text,0,0);c.restore()}
   c.fillStyle=r.box?'#15180E':r.color;
   if(r.motion==='type'&&active&&!still){const visible=Array.from(r.text).slice(0,Math.max(1,Math.ceil(Array.from(r.text).length*wi.p))).join('');c.textAlign='left';c.fillText(visible,-width/2,0);const vw=c.measureText(visible).width;if(Math.floor(t*5)%2===0){c.save();c.shadowColor='transparent';c.fillStyle=accent;c.fillRect(-width/2+vw+2,-r.size*.49,Math.max(2,r.size*.045),r.size*.98);c.restore()}}
   else c.fillText(r.text,0,0);
   if(r.karaoke&&(wi.i>lastId||active)){const fill=wi.i>lastId?1:wi.p;c.save();c.shadowColor='transparent';c.beginPath();c.rect(-width/2-r.size*.04,-r.size*1.2,(width+r.size*.08)*fill,r.size*2.4);c.clip();c.fillStyle=accent;c.fillText(r.text,0,0);c.restore()}
   c.restore();
  }
  c.restore();
 }
 function rows(groups,opts={}){
  groups=groups.filter(g=>g.length);if(!groups.length)return;
  const dims=groups.map(g=>rowData(g)),flow=dims.map(d=>d.size*d.scale*(opts.tight?.90:1.16)*lineSpacing);
  const height=flow.reduce((a,b)=>a+b,0);let top=y-height/2;
  if(opts.panel){const wide=Math.max(...dims.map(d=>d.total*d.scale)),sz=Math.max(...dims.map(d=>d.size*d.scale)),pad=sz*.32,mid=s.align==='left'?x-max/2+wide/2:s.align==='right'?x+max/2-wide/2:x,hh=height+sz*.32,ww=wide+2*pad;
   let surface='#080A09C5';
   if(opts.panel==='glass'){surface=c.createLinearGradient(mid-ww/2,y-hh/2,mid+ww/2,y+hh/2);const warning=/\b(stop|don't|never|avoid|warning|risk|galat|mat|beware)\b/i.test(cue.text);surface.addColorStop(0,warning?'#31191CEE':'#1E2822EE');surface.addColorStop(1,'#111610D8')}
   rounded(c,mid-ww/2,y-hh/2,ww,hh,opts.panel==='glass'?Math.min(hh*.34,32):12,surface,opts.panel==='glass'?'#FFFFFF35':null,2);
   if(opts.panel==='glass'){rounded(c,mid-wide/2,y+hh/2-sz*.12,wide,4,2,'#FFFFFF35');rounded(c,mid-wide/2,y+hh/2-sz*.12,wide*clamp((t-cue.start)/Math.max(.05,cue.end-cue.start),0,1),4,2,accent)}
  }
  groups.forEach((g,i)=>{line(g,top+flow[i]/2,{...opts,panel:null});top+=flow[i]});
 }
 const first=Tokens=>Tokens.slice(0,Math.max(1,Math.ceil(Tokens.length/2))),last=Tokens=>Tokens.slice(Math.max(1,Math.ceil(Tokens.length/2)));
 const current=tokens[Math.min(wi.i,n-1)]||tokens[0],one=(a,face,size,w,opt={})=>[run(a,face,base*size,w,opt)];
 switch(mode){
 case 'signature':{
  const split=n===1?0:Math.max(1,n-2),before=tokens.slice(0,split),tail=tokens.slice(split),phrase={text:tail.map(a=>a.text).join(' '),idx:tail[0].idx};
  const g1=rr(before,'Montserrat',base*.96,700,{upper:true,build:true,motion:'rise'}),g2=[run(phrase,'Great Vibes',base*2.50,400,{ids:tail.map(a=>a.idx),color:accent,motion:'write',build:true})];
  rows([g1,g2],{tight:true});break}
 case 'stack':{
  const top=first(tokens),bottom=last(tokens);rows([rr(top,'Anton',base*1.75,400,{upper:true,build:true,motion:'pop',stroke:true}),rr(bottom,'Anton',base*2.25,400,{upper:true,color:accent,build:true,motion:'pop',stroke:true})],{tight:true});break}
 case 'pop':{
  line(one(current,'Inter Tight',2.90,800,{upper:true,color:accent,motion:'pop',stroke:true}),y);break}
 case 'journal':{
  const m=Math.max(0,selected),prior=tokens.slice(0,m),after=tokens.slice(m+1);
  rows([rr(prior,'Poppins',base*.82,600,{build:true,motion:'fade'}),one(tokens[m],'Playfair Display',2.25,700,{italic:true,color:accent,motion:'rise',build:true}),rr(after,'Poppins',base*.84,600,{build:true,motion:'fade'})],{tight:true});break}
 case 'keyword':{
  const runs=tokens.map(a=>run(a,a.idx===selected?'Montserrat':'Inter Tight',base*(a.idx===selected?1.28:1.13),a.idx===selected?800:700,{color:a.idx===selected?accent:ink,motion:a.idx===selected?'pop':'fade'}));rows(wrapRuns(runs));break}
 case 'karaoke':{
  rows(wrapRuns(rr(tokens,'Poppins',base*1.06,700,{karaoke:true})));break}
 case 'press':{
  const mid=n>2?tokens.slice(1,n-1):tokens.slice(1);
  rows([rr(tokens.slice(0,1),'Poppins',base*.88,700,{build:true,motion:'rise'}),rr(mid,'Anton',base*2.22,400,{upper:true,color:accent,build:true,motion:'pop',stroke:true}),n>2?rr(tokens.slice(-1),'Poppins',base*.83,700,{build:true,motion:'rise'}):[]]);break}
 case 'glass':{
  const runs=tokens.map(a=>run(a,'Inter Tight',base*.96,650,{color:a.idx===wi.i?accent:ink,motion:'fade'}));rows(wrapRuns(runs),{panel:'glass'});break}
 case 'type':{
  // Advance letters using real word timing; preserve the full layout width and line breaks.
  const runs=rr(tokens,'DM Mono',base*.88,500,{motion:'type'});
  rows(wrapRuns(runs));break}
 case 'signal':{
  const content=tokens.map(a=>a.text.toLowerCase()).join(' '),kind=/\b(stop|don't|never|avoid|warning|risk|galat|mat|beware)\b/.test(content)?'alert':/\b(idea|think|smart|learn|socho|seekho|smarter)\b/.test(content)?'idea':/\b(build|start|create|make|banao|karna|action|go|grow|growth)\b/.test(content)?'action':null;
  const runs=rr(tokens,'Outfit',base*1.06,700,{motion:'fade'}),groups=wrapRuns(runs);if(kind){
    const h=groups.map(g=>{const d=rowData(g);return d.size*d.scale*1.16*lineSpacing}).reduce((a,b)=>a+b,0);const r=base*.38,cy=y-h/2-base*.67,cx=x,phase=still?1:ease(clamp((t-cue.start)/.25,0,1));c.save();c.globalAlpha*=phase;c.translate(cx,cy);c.scale(phase,phase);rounded(c,-r*1.23,-r*1.23,r*2.46,r*2.46,r*.55,accent);
    c.strokeStyle='#15180E';c.fillStyle='#15180E';c.lineWidth=r*.13;c.lineCap='round';c.lineJoin='round';c.beginPath();
    if(kind==='alert'){c.moveTo(0,-r*.63);c.lineTo(0,r*.16);c.stroke();c.beginPath();c.arc(0,r*.53,r*.09,0,2*Math.PI);c.fill()}
    else if(kind==='idea'){c.arc(0,-r*.15,r*.55,Math.PI*.13,Math.PI*.87,true);c.lineTo(-r*.22,r*.35);c.lineTo(r*.22,r*.35);c.closePath();c.stroke();c.beginPath();c.moveTo(-r*.16,r*.60);c.lineTo(r*.16,r*.60);c.stroke()}
    else{c.moveTo(-r*.63,r*.02);c.lineTo(-r*.13,r*.46);c.lineTo(r*.63,-r*.53);c.stroke()}c.restore();
   }
   rows(groups);break}
 case 'marker':{
  const runs=tokens.map(a=>run(a,'Montserrat',base*1.13,800,{box:a.idx===selected?'marker':null,motion:a.idx===selected?'pop':'rise',build:true}));rows(wrapRuns(runs));break}
 case 'clean':{
  c.save();if(!still)c.globalAlpha*=.25+.75*ease(clamp((t-cue.start)/.16,0,1));rows(wrapRuns(rr(tokens,'Inter Tight',base*.83,600),2),{panel:'clean'});c.restore();break}
 }
}

// The same measured reference renderer is used for live previews and burned-in exports.
function paintReference(c,cue,tokens,wi,s,style,x,y,max,base,still,t){
 if(!tokens.length)return;
 const mult=s.scale/100,spacing=(s.lineSpacing??100)/100,extraTrack=(s.tracking??0)/100,wordSpace=(s.wordSpacing??100)/100,energy=(s.intensity??65)/100;
 const resolveColor=v=>v===style.preset.accent?s.accent:v===style.preset.ink?s.ink:v;
 const alignText=(a,r)=>s.letterCase==='lower'?a.toLowerCase():s.letterCase==='upper'||r.upper?a.toUpperCase():a;
 const smooth=p=>1-Math.pow(1-clamp(p,0,1),3);
 function phase(i){const w=wi.words[i];return still||i<wi.i?1:!w||i>wi.i?0:clamp((t-w.start)/Math.max(.055,Math.min((s.speed||300)/1000,Math.max(.055,(w.end-w.start)*.82))),0,1)}
 const rows=style.rows;const keyword=s.smartHighlight?focusWord(tokens,cue):-1;
 let groups=[];
 if(style.solo){groups=[{r:rows[0],ts:[tokens[wi.i]||tokens[0]]}]}
 else if(tokens.length===1){groups=[{r:rows.reduce((a,b)=>b.size>a.size?b:a),ts:tokens}]}
 else{
  let specs=rows;
  if(tokens.length<rows.length){const strongest=rows.reduce((best,r,i)=>r.size>rows[best].size?i:best,0);const keep=new Set([strongest]);for(let i=0;i<rows.length&&keep.size<tokens.length;i++)keep.add(i);specs=rows.filter((r,i)=>keep.has(i))}
  let at=0;
  specs.forEach((r,i)=>{const remain=specs.slice(i).reduce((a,b)=>a+b.n,0),size=i===specs.length-1?tokens.length-at:Math.max(1,Math.min(tokens.length-at-(specs.length-i-1),Math.round((tokens.length-at)*r.n/remain)));groups.push({r,ts:tokens.slice(at,at+size)});at+=size});
 }
 function fontSpec(r,size,f,italic){configure(c,{shadow:false},size,f,r.weight,italic);c.textAlign='center';if('letterSpacing'in c)c.letterSpacing=((r.track||0)+extraTrack)*size+'px'}
 function getRow(g){
  const r=g.r,size=r.size*mult,gap=size*.22*wordSpace,face=s.font==='style'?r.font:s.font;
  const words=g.ts.map(a=>{const txt=alignText(a.text,r),active=a.idx===wi.i,alt=active&&r.activeFont&&s.font==='style'?r.activeFont:face,italic=!!r.italic||(active&&!!r.activeItalic);
   fontSpec(r,size,face,!!r.italic);let width=c.measureText(txt).width;
   if(r.activeFont&&s.font==='style'){fontSpec(r,size,r.activeFont,italic);width=Math.max(width,c.measureText(txt).width)}
   const padx=r.activeBg?(style.solo?size*.38:size*.19):0;return {a,txt,active,alt,italic,width,padx};
  });
  const full=words.reduce((a,w)=>a+w.width+2*w.padx,0)+Math.max(0,words.length-1)*gap,rowPad=r.bg?size*.13:0,z=Math.min(1,max*.96/Math.max(1,full+2*rowPad));
  return {...g,size,gap,words,full,z,rowPad,height:size*z*(r.stretch||1)*1.04*spacing}
 }
 const layout=groups.filter(g=>g.ts.length).map(getRow);
 let atY=y-layout.reduce((v,a)=>v+a.height,0)/2;
 for(const row of layout){
  const {r,size,words,gap,full,z,rowPad,height}=row;
  const offset=style.offset&&layout.length>1,dy=offset?(r.dy||0)*mult*spacing:atY+height/2-y;atY+=height;
  const drawn=full*z,dx=s.align==='left'?-max/2+drawn/2:s.align==='right'?max/2-drawn/2:offset?clamp((r.dx||0)*mult,-Math.max(0,(max-drawn)/2),Math.max(0,(max-drawn)/2)):0;
  c.save();c.translate(x+dx,y+dy);c.scale(z,z);c.rotate((r.angle||0)*Math.PI/180);
  const bg=resolveColor(r.bg),single=style.solo,visible=still||words.some(w=>w.a.idx<=wi.i);
  if(bg&&visible){const pad=single?size*.27:size*.15,hh=size*(single?1.36:1.16),rad=size*(r.pill??.055);rounded(c,-full/2-pad,-hh/2,full+2*pad,hh,Math.min(hh/2,rad),bg)}
  let left=-full/2;
  for(const w of words){
   const {a,txt,active,alt,italic,width,padx}=w,slot=width+padx*2,p=phase(a.idx),e=smooth(p),mid=left+slot/2;left+=slot+gap;
   if(!still&&!single&&a.idx>wi.i)continue;
   c.save();c.translate(mid,0);
   // Preserve the measured font, position and color; reconstruct public visible movement.
   if(active&&!still){const kind=r.entrance|| (single?'pop':'rise'),amp=.25*energy;
    if(kind==='pop'||kind==='bounce'||kind==='pulse'){const bump=1+(Math.sin(p*Math.PI)*(kind==='pulse'?.26:.15)-(1-e)*.12)*energy;c.scale(bump,bump)}
    else if(kind==='slide'){c.translate(-(1-e)*size*.44*energy,0);c.globalAlpha*=.25+.75*e}
    else if(kind==='float'){c.rotate((1-e)*-2.4*Math.PI/180);c.translate(0,(1-e)*size*.10);c.globalAlpha*=.4+.6*e}
    else if(kind==='rise'){c.translate(0,(1-e)*size*amp);c.globalAlpha*=.35+.65*e}
    else if(kind==='fade')c.globalAlpha*=.35+.65*e;
    else if(kind==='write'||kind==='type'){c.beginPath();c.rect(-width/2-size*.25,-2*size,(width+size*.5)*Math.max(.03,kind==='type'?Math.ceil(wi.p*txt.length)/Math.max(1,txt.length):e),4*size);c.clip()}
   }
   if(r.stretch)c.scale(1,r.stretch);
   if(active&&r.activeBg){rounded(c,-width/2-size*.22,-size*.62,width+size*.44,size*1.24,size*.15,resolveColor(r.activeBg))}
   fontSpec(r,size,alt,italic);
   let fill=keyword===a.idx&&!(active&&r.activeBg)?s.accent:resolveColor(active&&r.active?r.active:r.color),glow=s.shadow?resolveColor(active&&r.activeGlow?r.activeGlow:r.glow):null;
   if(r.gradient&&(keyword!==a.idx||active&&r.activeBg)){const gg=c.createLinearGradient(0,-size*.60,0,size*.60);gg.addColorStop(0,resolveColor(r.gradient[0]));gg.addColorStop(1,resolveColor(r.gradient[1]));fill=gg}
   if(s.shadow&&r.shadow){const sh=r.shadow;c.shadowColor=sh==='warm'?'#1E140A8C':sh==='pixel'?'#00553B':'#000000A3';c.shadowBlur=sh==='pixel'?0:sh==='hard'?size*.16:size*.09;c.shadowOffsetX=sh==='pixel'?size*.03:0;c.shadowOffsetY=sh==='hard'?size*.12:size*.046}
   if(glow){
     c.save();c.fillStyle=typeof fill==='string'?fill:r.color;c.shadowColor=glow;c.shadowOffsetX=0;c.shadowOffsetY=0;
     for(const v of [.31,.13,.04]){c.shadowBlur=size*v;if(r.hollow){c.strokeStyle=resolveColor(r.outline||r.color);c.lineWidth=size*.038;c.strokeText(txt,0,0)}else c.fillText(txt,0,0)}c.restore();
   }
   if(r.outline){c.save();c.shadowColor='transparent';c.strokeStyle=resolveColor(r.outline);c.lineWidth=size*(r.hollow?.035:.075);c.lineJoin='round';c.strokeText(txt,0,0);c.restore()}
   if(!r.hollow){c.fillStyle=fill;c.fillText(txt,0,0)}
   if(r.underline&&active){c.save();c.shadowColor='transparent';c.strokeStyle=s.accent;c.lineWidth=size*.035;c.beginPath();c.moveTo(-width/2,size*.46);c.lineTo(-width/2+width*(still?1:e),size*.46);c.stroke();c.restore()}
   c.restore();
  }
  c.restore();
 }
}

function paintCaption(c,cue,t,s,still=false,frameW=W,frameH=H){
 if(!cue||!cue.text.trim())return;const style=s.style,preset=STYLES.find(a=>a.id===style);cue=visualCue(cue,t,s,preset);const wi=wordInfo(cue,t),tokens=splitWords(cased(cue.text,s)).map((text,idx)=>({text,idx})),x=frameW*s.x/100,y=frameH*s.y/100,max=frameW*s.width/100,scale=s.scale/100*Math.min(frameW,frameH)/1080,base=68*scale,face=s.font==='style'?'Manrope':s.font,serif=s.font==='style'?'Playfair Reel':s.font;
 c.save();
 const motion=still?motionFrame(1e3,1e3,1e3,{...s,exitMotion:false}):motionFrame(Math.max(0,t-cue.start),Math.max(0,cue.end-t),Math.max(.05,cue.end-cue.start),s);
 c.globalAlpha=motion.alpha;
 c.translate(x+motion.dx,y+motion.dy);c.scale(motion.sx,motion.sy);c.translate(-x,-y);
 if(motion.blur>.1&&'filter' in c)c.filter='blur('+motion.blur+'px)';
 if(motion.reveal<1){c.beginPath();c.rect(x-max/2-45,0,(max+90)*motion.reveal,frameH);c.clip();}
 const yy=y;
 const premium=STYLES.find(a=>a.id===style)?.layout;
 if(premium==='reference'){paintReference(c,cue,tokens,wi,s,preset,x,yy,max,base,still,t)}
 else if(premium==='studio'){paintStudio(c,cue,tokens,wi,s,preset,x,yy,max,base,still,t)}
 else if(premium==='forge'){paintForge(c,cue,tokens,wi,s,preset,x,yy,max,base,still,t)}
 else if(FEATURED_MOTION.has(premium)){paintFeatured(c,tokens,x,yy,max,base,s,wi,premium)}
 else if(premium){paintPremium(c,tokens,x,yy,max,base,face,serif,s,wi,premium)}
 else if(['signature','stack','hook'].includes(style)){
  let split=Math.max(1,Math.ceil(tokens.length/2));if(style==='hook'){split=Math.max(1,tokens.length-1)}
  const one=tokens.slice(0,split).map(a=>a.text).join(' '),two=tokens.slice(split).map(a=>a.text).join(' ');
  const a=style==='signature'?base*.79:style==='hook'?base*.65:base*1.02,b=style==='signature'?base*1.33:style==='hook'?base*2.05:base*1.42,fa=face,fb=style==='signature'?serif:(s.font==='style'?'Space Grotesk':s.font),it=style==='signature',w2=it?400:800;
  const upper=style==='stack'?one.toUpperCase():one,lower=style==='stack'?two.toUpperCase():two;
  const aFit=fitText(c,upper,a,fa,750,false,max),bFit=fitText(c,lower,b,fb,w2,it,max);const ax=textAlign(c,x,max,s),al=s.align;
  if(!lower){drawText(c,upper,ax,yy,aFit,fa,750,false,s.ink,s,al)}else{drawText(c,upper,ax,yy-bFit*.52-8,aFit,fa,750,false,s.ink,s,al);drawText(c,lower,ax,yy+aFit*.49+8,bFit,fb,w2,it,s.accent,s,al)}
 }else if(style==='pop'){
  const token=tokens[wi.i]?.text||tokens[0]?.text;const size=fitText(c,token,base*1.6,face,800,false,max),p=1-.08*Math.exp(-wi.p*8);c.save();c.translate(x,yy);c.scale(p,p);drawText(c,token,0,0,size,face,800,false,s.accent,s,'center');c.restore();
 }else if(style==='quiet'||style==='type'){
  let text=tokens.map(a=>a.text).join(' ');if(style==='type'){const n=tokens.slice(0,wi.i).join(' ').length;text=tokens.slice(0,wi.i).map(a=>a.text).join(' ')+(wi.i?' ':'')+(tokens[wi.i]?.text||'').slice(0,Math.max(1,Math.ceil((tokens[wi.i]?.text.length||1)*wi.p)))+'▏'}
  const f=style==='quiet'?serif:face,italic=style==='quiet',sz=base*(style==='quiet'?1.0:.79),w=style==='quiet'?400:650,lines=wrap(c,splitWords(text).map((text,i)=>({text,idx:i})),sz,f,w,italic,max);
  lines.forEach((line,i)=>{const str=line.map(a=>a.text).join(' ');const size=fitText(c,str,sz,f,w,italic,max);drawText(c,str,textAlign(c,x,max,s),yy+(i-(lines.length-1)/2)*sz*1.26,size,f,w,italic,s.ink,s,s.align)})
 }else{
  const sz=base*(style==='clean'?.78:1.0),f=face,w=style==='clean'?600:800,lines=wrap(c,tokens,sz,f,w,false,max*.95),lineH=sz*1.24,top=yy-(lines.length-1)*lineH/2;
  if(style==='clean'){configure(c,s,sz,f,w,false);const widest=Math.max(...lines.map(a=>c.measureText(a.map(b=>b.text).join(' ')).width));const pad=sz*.32,boxW=Math.min(max,widest+pad*2),boxX=s.align==='left'?x-max/2:s.align==='right'?x+max/2-boxW:x-boxW/2;c.shadowColor='transparent';c.fillStyle='#11130fba';c.beginPath();c.roundRect(boxX,top-lineH/2-pad*.35,boxW,lines.length*lineH+pad*.7,10);c.fill()}
  lines.forEach((line,i)=>wordLine(c,line,x,top+i*lineH,sz,f,w,false,s,wi,style,max));
 }
 c.restore();
}
function cover(c,img,w=W,h=H){const iw=img.videoWidth||img.naturalWidth,ih=img.videoHeight||img.naturalHeight;if(!iw||!ih)return false;const f=Math.max(w/iw,h/ih),dw=iw*f,dh=ih*f;c.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);return true}
function cueAt(t){return cues.find(c=>t>=c.start&&t<c.end)||null}
let lastFrame='',lastDraw=0,lastActiveCue=-2,editorRAF=0;
function scheduleEditor(){if(!editorRAF&&(!$('editorView').hidden||recording)&&(!document.hidden||recording))editorRAF=requestAnimationFrame(draw)}
function draw(now=performance.now()){
 editorRAF=0;if(($('editorView').hidden&&!recording)||(document.hidden&&!recording))return;scheduleEditor();
 if(now-lastDraw<(recording?30:lowPower?40:30))return;lastDraw=now;
 ensureEditorFonts();if(!typographyReady&&!recording)return;
 const t=video.currentTime||0; if(replayUntil!==null&&t>=replayUntil&&!recording){video.pause();replayUntil=null;} const cue=cueAt(t), state=JSON.stringify([t,conf,cue,video.readyState,video.paused,video.src,demo]);
 if(video.paused&&!recording&&state===lastFrame)return;lastFrame=state;
 ctx.clearRect(0,0,canvas.width,canvas.height);if(!demo){ctx.fillStyle='#191c17';ctx.fillRect(0,0,canvas.width,canvas.height);if(video.readyState>=2)cover(ctx,video,canvas.width,canvas.height);}
 paintCaption(ctx,cue,t,conf,video.paused&&!recording,canvas.width,canvas.height);
 if(!recording){$('seek').value=t;$('time').textContent=fmt(t)+' / '+fmt(duration);const i=cues.findIndex(c=>t>=c.start&&t<c.end);if(i!==lastActiveCue){lastActiveCue=i;document.querySelectorAll('.cue,.timeline button').forEach(el=>{const active=Number(el.dataset.index)===i;el.classList.toggle('active',active);if(el.tagName==='BUTTON'){if(active)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')}});if(!video.paused&&i>=0){const rail=$('timeline'),item=rail.querySelector('[data-index="'+i+'"]');if(item){const r=rail.getBoundingClientRect(),b=item.getBoundingClientRect();if(b.left<r.left||b.right>r.right)rail.scrollBy({left:b.left-r.left-8,behavior:reducedMotion.matches?'instant':'smooth'})}}}$('play').textContent=video.paused?'▶':'Ⅱ';}
}
let editorInitialized=false,styleListKey='';
const thumbEntries=new WeakMap();
const thumbObserver='IntersectionObserver'in window?new IntersectionObserver(entries=>{for(const e of entries){const a=thumbEntries.get(e.target);if(a&&e.isIntersecting){a.near=true;requestThumb(a)}else if(a)a.near=false}},{rootMargin:'160px'}):null;
function requestThumb(a){
 if(!a.near||a.loading||a.painted===conf.language)return;a.loading=true;
 loadStyleFonts(a.style).then(()=>{a.loading=false;if(!a.cv.isConnected||!a.near)return;queuePaint(a.cv,()=>{if(!a.cv.isConnected||!a.near||$('editorView').hidden)return;const c=a.cv.getContext('2d');c.clearRect(0,0,a.cv.width,a.cv.height);c.save();c.scale(a.cv.width/W,a.cv.width/W);const st=presetConfig(a.style);st.y=50;const cue=makeCue(conf.language==='en'?'Build a better system.':'Apna system better banao.',0,3);paintCaption(c,cue,1.9,st,true);c.restore();a.painted=conf.language})});
}
function drawThumbs(){for(const a of styleImages){a.painted=null;requestThumb(a)}}
function styleCards(){
 if(!editorInitialized)return;
 const items=GALLERY_ORDER.map(id=>STYLES.find(s=>s.id===id)).filter(s=>filter==='reference'?(REFERENCE_IDS.includes(s.id)||s.id===conf.style):filter==='picks'?(PICK_IDS.includes(s.id)||s.id===conf.style):filter==='all'||s.family===filter);
 const key=items.map(s=>s.id).join('|');
 if(key===styleListKey){for(const b of $('styles').children){const on=conf.style===b.dataset.style;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))}return}
 styleListKey=key;thumbObserver?.disconnect();$('styles').replaceChildren();styleImages=[];const fragment=document.createDocumentFragment();
 for(const s of items){const b=document.createElement('button');b.className='style-card'+(conf.style===s.id?' selected':'')+(s.id==='signature'?' hero':'');b.title=s.desc;b.dataset.style=s.id;b.setAttribute('aria-pressed',String(conf.style===s.id));const cv=document.createElement('canvas');cv.width=s.layout==='reference'?180:270;cv.height=s.layout==='reference'?320:480;cv.style.objectPosition='50% '+s.y+'%';cv.setAttribute('aria-hidden','true');const title=document.createElement('b');title.textContent=s.label;b.append(cv,title);fragment.append(b);const a={style:s,cv,near:!thumbObserver};styleImages.push(a);thumbEntries.set(b,a)}
 $('styles').append(fragment);for(const b of $('styles').children)thumbObserver?.observe(b);if(!thumbObserver)drawThumbs();
}
function notice(msg){clearTimeout(noticeTimer);$('notice').textContent=msg;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,4200)}
function languageUI(){
 $('language').value=conf.language;
 $('romanize').hidden=conf.language==='en';
 $('languageHint').textContent=conf.language==='en'?'English speech and captions.':'Roman English letters, with Hindi/Urdu and English words. Review spellings after generation.';
}
function motionUI(){
 $('speed').value=conf.speed; $('intensity').value=conf.intensity; $('exitMotion').checked=conf.exitMotion;
 $('speedVal').textContent=conf.speed+' ms'; $('intensityVal').textContent=conf.intensity+'%';
 for(const b of $('motions').querySelectorAll('button')){b.classList.toggle('selected',b.dataset.motion===conf.motion);b.setAttribute('aria-pressed',String(b.dataset.motion===conf.motion));}
}
function motionCards(){
 $('motions').replaceChildren();
 for(const m of MOTIONS){const b=document.createElement('button');b.className='motion-card';b.dataset.motion=m.id;b.title=m.desc;const box=document.createElement('span');box.className='motion-tile';const preview=document.createElement('span');preview.className='motion-word';preview.textContent='Aa';box.append(preview);const name=document.createElement('b');name.textContent=m.label;b.append(box,name);$('motions').append(b);}motionUI();
}
function propertyUI(){languageUI();motionUI();syncFrame();for(const k of ['x','y','scale','width','font','align','letterCase','ink','accent','wordLimit','lineSpacing','tracking','wordSpacing'])$(k).value=conf[k];$('spacingVal').textContent=conf.lineSpacing+'%';$('trackingVal').textContent=conf.tracking+'%';$('wordSpacingVal').textContent=conf.wordSpacing+'%';$('typefacePair').textContent=conf.font==='style'?((STYLES.find(s=>s.id===conf.style)?.fontNames||'Template default typeface')+(STYLES.find(s=>s.id===conf.style)?.fontSubstitutions?.length?' · Licensed substitute: '+STYLES.find(s=>s.id===conf.style).fontSubstitutions.join(', '):'')):conf.font;$('shadow').checked=conf.shadow;$('scaleVal').textContent=conf.scale+'%';$('widthVal').textContent=conf.width+'%';$('selectedStyle').textContent=STYLES.find(s=>s.id===conf.style).label;window.ZyvoneEditor?.changed()}
function syncFrame(){const [w,h]=ZyvoneCore.geometry(conf.aspect);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;lastFrame=''}canvas.dataset.aspect=conf.aspect||'9:16';$('frameRatio').value=conf.aspect||'9:16';$('frameSize').textContent=w+' × '+h;$('smartHighlight').checked=!!conf.smartHighlight;}
function updateTiming(){ $('projectStats').textContent=(demo?'Sample':cues.length+' captions')+' · '+fmt(duration); $('timingStatus').textContent=demo?'Illustrative sample timings':!cues.length?'No captions yet':cues.every(c=>c.words?.length)?'Word-timed transcription':cues.some(c=>c.words?.length)?'Mixed word timing':'Estimated word timing';}
function cleanCues(list){
 const out=[];for(const c of list){if(!c||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end<=c.start||!c.text.trim())continue;
 if(mediaReady&&c.start>=duration)continue;
 if(mediaReady&&c.end>duration){c.end=duration;if(c.words)c.words=c.words.filter(w=>w.end<=duration)}
 if(c.words?.length!==splitWords(c.text).length||c.words?.some(w=>!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.end<=w.start||w.start<c.start-.02||w.end>c.end+.02))c.words=null;
 out.push(c);
 }return out;
}
function cueTimestamp(seconds){
 const ms=Math.max(0,Math.round(seconds*1000)),minutes=Math.floor(ms/60000),sec=Math.floor(ms/1000)%60;
 return String(minutes).padStart(2,'0')+':'+String(sec).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
}
function listCues(){
 lastActiveCue=-2;lastFrame='';cues=cleanCues(cues);cues.sort((a,b)=>a.start-b.start);
 const cueList=$('cueList'),timeline=$('timeline'),scrollTop=cueList.scrollTop,scrollLeft=timeline.scrollLeft;
 const cards=document.createDocumentFragment(),tiles=document.createDocumentFragment();
 cues.forEach((cue,i)=>{
  const div=document.createElement('div');div.className='cue';div.dataset.index=i;
  const head=document.createElement('div');head.className='cue-head';
  const number=document.createElement('strong');number.className='cue-number';number.textContent='Caption '+String(i+1).padStart(2,'0');
  const stamp=document.createElement('span');stamp.className='cue-duration';stamp.textContent=(cue.end-cue.start).toFixed(2)+'s';
  const jump=document.createElement('button');jump.type='button';jump.className='cue-jump';jump.textContent='↗';jump.title='Go to caption';jump.setAttribute('aria-label','Go to caption '+(i+1));jump.onclick=e=>{e.stopPropagation();video.currentTime=cue.start+.001};
  const del=document.createElement('button');del.type='button';del.className='cue-delete';del.textContent='×';del.title='Remove caption';del.setAttribute('aria-label','Remove caption '+(i+1));del.onclick=e=>{e.stopPropagation();samplePristine=false;cues.splice(i,1);listCues()};
  head.append(number,stamp,jump,del);
  const timing=document.createElement('div');timing.className='cue-timing';
  const makeTime=(name,value)=>{
   const label=document.createElement('label');label.className='cue-time-field';
   const caption=document.createElement('span');caption.className='cue-time-label';caption.textContent=name+' (seconds)';
   const input=document.createElement('input');input.type='number';input.inputMode='decimal';input.min='0';input.max=duration;input.step='.001';input.value=value.toFixed(3);input.setAttribute('aria-label','Caption '+(i+1)+' '+name.toLowerCase()+' seconds');input.title=cueTimestamp(value);
   label.append(caption,input);timing.append(label);return input;
  };
  const st=makeTime('Start',cue.start),en=makeTime('End',cue.end);
  const txt=document.createElement('textarea');txt.value=cue.text;txt.rows=2;txt.maxLength=ZyvoneInputGuard.LIMITS.cueText;txt.setAttribute('aria-label','Caption '+(i+1)+' text');
  const change=()=>{
   if(st.value===''||en.value===''||!Number.isFinite(st.valueAsNumber)||!Number.isFinite(en.valueAsNumber)){st.value=cue.start.toFixed(3);en.value=cue.end.toFixed(3);return}
   samplePristine=false;const start=clamp(st.value,0,Math.max(0,duration-.05)),end=clamp(en.value,start+.05,duration);
   cue.start=start;cue.end=end;cue.words=null;lastFrame='';listCues()
  };
  st.onchange=change;en.onchange=change;
  txt.onchange=()=>{samplePristine=false;const newWords=splitWords(txt.value);if(cue.words?.length===newWords.length){cue.words=cue.words.map((w,i)=>({...w,text:newWords[i]}))}else cue.words=null;cue.text=txt.value;cue.emphasis=null;lastFrame='';listCues()};
  div.onclick=e=>{if(e.target.closest('textarea,input,button,select,option,label'))return;video.currentTime=cue.start+.001};
  const em=document.createElement('label');em.className='cue-emphasis';em.textContent='Emphasis';
  const pick=document.createElement('select');pick.setAttribute('aria-label','Caption '+(i+1)+' emphasis');
  const auto=document.createElement('option');auto.value='auto';auto.textContent='Auto';pick.append(auto);
  splitWords(cue.text).forEach((word,j)=>{const option=document.createElement('option');option.value=j;option.textContent=word;pick.append(option)});
  pick.value=Number.isInteger(cue.emphasis)?String(cue.emphasis):'auto';pick.onchange=()=>{cue.emphasis=pick.value==='auto'?null:Number(pick.value);lastFrame='';samplePristine=false;window.ZyvoneEditor?.changed()};em.append(pick);
  div.append(head,timing,txt,em);cards.append(div);
  const b=document.createElement('button');b.type='button';b.dataset.index=i;b.style.flexBasis=Math.max(124,Math.min(300,(cue.end-cue.start)*52))+'px';
  const time=document.createElement('span');time.className='timeline-stamp';time.textContent=cueTimestamp(cue.start);
  const name=document.createElement('span');name.className='timeline-caption';name.textContent=cue.text;
  b.append(time,name);b.title=cueTimestamp(cue.start)+' – '+cueTimestamp(cue.end)+' · '+cue.text;b.setAttribute('aria-label','Go to caption '+(i+1)+': '+b.title);b.onclick=()=>video.currentTime=cue.start+.001;tiles.append(b)
 });
 cueList.replaceChildren(cards);timeline.replaceChildren(tiles);cueList.scrollTop=scrollTop;timeline.scrollLeft=scrollLeft;updateTiming();window.ZyvoneEditor?.changed();
}
function showDialog(title,msg,prog=false){stopASRLoading();resetRenderPanel();$('dialogTitle').textContent=title;$('dialogText').textContent=msg;$('progress').hidden=!prog;$('cancelExport').hidden=true;$('cancelASR').hidden=true;$('closeDialog').disabled=false;if(!$('dialog').open)$('dialog').showModal()}
function sample(){if(recording||transcribing)return;mediaReady=false;samplePristine=true;replayUntil=null;if(sourceUrl)URL.revokeObjectURL(sourceUrl);sourceUrl=null;sourceFile=null;demo=true;video.src='sample-clock.mp4';duration=8;const sampleText=conf.language==='en'?['Build a better system.','Stop chasing more tools.','Make every word matter.']:['Apna system better banao.','Har tool use mat karo.','Smart kaam karo, hard nahi.'];cues=sampleText.map((text,i)=>makeCue(text,[0,2.6,5.2][i],[2.6,5.2,8][i]));canvas.classList.add('transparent-preview');$('projectName').textContent=(conf.language==='en'?'English':'Hinglish')+' · Transparent caption demo';listCues()}
function upload(file){if(!file)return;if(recording||transcribing)return notice('Wait for the current operation.');try{ZyvoneInputGuard.checkFile(file,'video')}catch(e){return notice(e.message)}mediaReady=false;if(sourceUrl)URL.revokeObjectURL(sourceUrl);sourceUrl=URL.createObjectURL(file);sourceFile=file;demo=false;canvas.classList.remove('transparent-preview');samplePristine=false;replayUntil=null;cues=[];video.src=sourceUrl;$('projectName').textContent=file.name;listCues();notice('Loading video…')}
video.onloadeddata=()=>{if(sourceFile)notice('Video loaded. Generate or import captions.')};
video.onloadedmetadata=()=>{duration=Number.isFinite(video.duration)?video.duration:0;mediaReady=duration>0;$('seek').max=duration;listCues()};
video.onerror=()=>{mediaReady=false;notice('This browser cannot play the selected video. Try H.264 MP4.')};
$('upload').onchange=e=>{upload(e.target.files[0]);e.target.value=''};$('sample').onclick=sample;
$('filters').onclick=e=>{const b=e.target.closest('button');if(b){filter=b.dataset.filter;[...$('filters').children].forEach(x=>x.classList.toggle('on',x===b));styleCards()}};
function applyStyle(id){if(recording||transcribing)return false;const style=STYLES.find(s=>s.id===id);if(!style)return false;const d=presetConfig(style);for(const k of ['style','x','y','scale','width','font','align','letterCase','ink','accent','shadow','motion','speed','intensity','exitMotion','wordLimit','lineSpacing','tracking','wordSpacing'])conf[k]=d[k];propertyUI();styleCards();lastFrame='';return true}
$('styles').onclick=e=>{const b=e.target.closest('button[data-style]');if(b&&applyStyle(b.dataset.style)&&matchMedia('(max-width: 680px)').matches){editorTab('preview');window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'})}};

function editorTab(tab){if(!['preview','transcript','properties','motion','templates'].includes(tab))return;
 $('editorView').dataset.mobileTab=tab;
 for(const b of document.querySelectorAll('[data-mobile-tab]')){b.classList.toggle('on',b.dataset.mobileTab===tab);b.setAttribute('aria-pressed',String(b.dataset.mobileTab===tab))}
 if(tab==='templates'||tab==='preview')return;
 document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 for(const id of ['transcript','properties','motion'])$(id).hidden=id!==tab;
}
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)editorTab(b.dataset.tab)};
$('mobileTabs').onclick=e=>{const b=e.target.closest('[data-mobile-tab]');if(!b)return;const tab=b.dataset.mobileTab;editorTab(tab);if(tab==='preview')window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});else requestAnimationFrame(()=>document.querySelector(tab==='templates'?'.workspace .library':'.workspace .inspector').scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'}))};
editorTab('transcript');

for(const k of ['x','y','scale','width','font','align','letterCase','ink','accent','shadow','wordLimit','lineSpacing','tracking','wordSpacing'])$(k).addEventListener('input',()=>{let v=$(k).type==='checkbox'?$(k).checked:$(k).value;if(['x','y','scale','width','lineSpacing','tracking','wordSpacing'].includes(k))v=clamp(v,Number($(k).min),Number($(k).max));conf[k]=k==='wordLimit'?Number(v):v;propertyUI()});
document.querySelector('.swatches').onclick=e=>{const b=e.target.closest('[data-color]');if(b){conf.accent=b.dataset.color;propertyUI()}};
$('resetPos').onclick=()=>{conf.x=50;conf.y=STYLES.find(s=>s.id===conf.style).y;propertyUI()};
canvas.onpointerdown=e=>{if(recording)return;video.pause();canvas.setPointerCapture(e.pointerId);const r=canvas.getBoundingClientRect();drag={id:e.pointerId,dx:e.clientX-(r.left+r.width*conf.x/100),dy:e.clientY-(r.top+r.height*conf.y/100)};canvas.classList.add('drag')};
canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const r=canvas.getBoundingClientRect();conf.x=Math.round(clamp((e.clientX-r.left-drag.dx)*100/r.width,0,100));conf.y=Math.round(clamp((e.clientY-r.top-drag.dy)*100/r.height,0,100));propertyUI()};
const stopDrag=()=>{drag=null;canvas.classList.remove('drag')};canvas.onpointerup=stopDrag;canvas.onpointercancel=stopDrag;canvas.onlostpointercapture=stopDrag;canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const n=e.shiftKey?5:1;conf.x=clamp(conf.x+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0),0,100);conf.y=clamp(conf.y+(e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0),0,100);propertyUI()};
$('play').onclick=()=>video.paused?video.play().catch(()=>notice('Playback unavailable')):video.pause();$('restart').onclick=()=>{video.currentTime=0};$('seek').oninput=()=>{video.currentTime=Number($('seek').value)};
$('paste').onclick=()=>$('manual').hidden=!$('manual').hidden;
$('applyScript').onclick=async()=>{let text;try{text=ZyvoneInputGuard.script($('script').value)}catch(e){return notice(e.message)}try{if(conf.language!=='en')text=await romanize(text)}catch(e){notice('Roman conversion unavailable; original text kept.')}const words=splitWords(text);if(!words.length)return notice('Paste your script first.');if(words.length>ZyvoneInputGuard.LIMITS.cues*5)return notice('Use a shorter script.');const groups=[];for(let i=0;i<words.length;i+=5)groups.push(words.slice(i,i+5));samplePristine=false;let cursor=0;cues=groups.map(group=>{const start=cursor;cursor+=duration*group.length/words.length;return makeCue(group.join(' '),start,cursor)});$('manual').hidden=true;listCues();notice('Cues created with estimated timings. Review before exporting.')};
function parseSubs(text){const result=ZyvoneCore.parseSubtitles(text);if(result.errors.length)throw Error(result.errors[0]);return result.cues.map(c=>makeCue(c.text.replace(/\s*\n\s*/g,' '),c.start,c.end))}
$('subtitle').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(recording||transcribing){e.target.value='';return notice('Wait for the current operation.')}try{ZyvoneInputGuard.checkFile(f,'subtitle');const text=await f.text(),parsed=/\.json$/i.test(f.name)?JSON.parse(text):parseSubs(text);const arr=ZyvoneInputGuard.cues(Array.isArray(parsed)?parsed:parsed?.cues);cues=arr.map(c=>makeCue(c.text,c.start,c.end,c.words,c.emphasis));samplePristine=false;if(conf.language!=='en')await romanizeCues();listCues();notice(cues.length?cues.length+' caption cues imported':'No imported cues overlap this video.')}catch(err){notice('Could not read subtitles: '+err.message)}e.target.value=''};
$('addCue').onclick=()=>{samplePristine=false;const start=clamp(video.currentTime,0,Math.max(0,duration-.1));cues.push(makeCue('Edit this caption',start,Math.min(duration,start+2)));listCues()};
function srtTime(t){const m=Math.round(t*1000),h=Math.floor(m/3600000),mi=Math.floor(m/60000)%60,s=Math.floor(m/1000)%60;return [h,mi,s].map(x=>String(x).padStart(2,'0')).join(':')+','+String(m%1000).padStart(3,'0')}
function download(data,name,type){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
$('downloadSrt').onclick=()=>{if(!cues.length)return notice('No captions to export');download(cues.map((c,i)=>`${i+1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n'),'captions.srt','text/plain')};
$('saveProject').onclick=()=>download(JSON.stringify({version:1,style:conf,cues},null,2),'caption-project.json','application/json');
$('loadProject').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(recording||transcribing){e.target.value='';return notice('Wait for the current operation.')}try{ZyvoneInputGuard.checkFile(file,'project');const allowed={style:STYLES.map(s=>s.id),font:[...$('font').options].map(o=>o.value),motion:MOTIONS.map(m=>m.id),language:['en','hinglish','hi','ur'],aspect:['9:16','4:5','1:1','16:9'],align:['center','left','right'],letterCase:['original','upper','lower']};const x=ZyvoneInputGuard.project(JSON.parse(await file.text()),defaults(),allowed);samplePristine=false;conf=x.style;cues=x.cues.map(c=>makeCue(c.text,c.start,c.end,c.words,c.emphasis));propertyUI();styleCards();listCues();notice('Project restored. Keep the original video loaded; upload it before restoring another project.') }catch(err){notice('Could not restore project: '+err.message)}finally{e.target.value=''}};
let asrController=null;
async function detect(){
 $('mode').textContent='ZYVONE AI · v2.7';
 // Prefer the existing loopback Faster Whisper engine when actually available.
 if(!['127.0.0.1','localhost'].includes(location.hostname))return;
 try{const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok||!(r.headers.get('content-type')||'').includes('application/json'))return;const a=await r.json();localServer=a.local===true;local=localServer&&a.whisper===true;if(local){$('mode').textContent='ZYVONE AI · v2.7';$('speechModel').disabled=true;$('runtimeHint').textContent='Free, private caption generation. First use may take a little longer.'}}catch(_){}
}
const ASR_JOKES=[
 'Your filler words have nowhere to hide.',
 'Giving your words their main character moment.',
 'These subtitles are putting on their fancy clothes.',
 'Taking notes like the friend who remembers everything.',
 'Turning “wait, what did they say?” into “ohhh, right.”',
 'Your captions are getting a glow-up.',
 'No editing intern was harmed in the making of these captions.',
 'Making every word a little more scroll-stopping.',
 'Even the awkward pauses are getting VIP treatment.',
 'Plot twist: the captions are actually doing the work.'
];
let asrJokeTimer=null,asrJokeIndex=0,asrPhase='',asrProgressTimer=null,asrPhaseAt=0,asrPct=0,asrBytes=0,asrTotal=0,asrEngine='base';
function renderASRProgress(value){
 asrPct=Math.max(asrPct,Math.min(100,Math.floor(value)));
 $('progress').value=asrPct/100;$('asrProgressFill').style.width=asrPct+'%';
 $('asrProgressNumber').textContent=asrPct+'%';
 $('progress').setAttribute('aria-valuetext',asrPct+' percent; estimated progress');
}
function tickASRProgress(){
 if(!asrPhase||asrPhase==='cancel'||asrPhase==='complete')return;
 const target=CaptionProgress.estimate({phase:asrPhase,elapsed:(performance.now()-asrPhaseAt)/1000,duration,engine:asrEngine,bytes:asrBytes,total:asrTotal,previous:asrPct});
 // Increment smoothly. Observed stage changes and download bytes anchor the estimate.
 renderASRProgress(Math.min(target,asrPct+3));
}
async function finishASRProgress(){
 setASRPhase('complete');renderASRProgress(100);$('cancelASR').disabled=true;
 await new Promise(resolve=>setTimeout(resolve,350));
}
function setASRPhase(phase){
 if(asrPhase===phase)return;
 asrPhase=phase;asrPhaseAt=performance.now();
 const text={prepare:'Getting things ready. The first run may take a little longer.',read:'Listening to your video. Keep this tab open.',recognize:'Finding the right words and their timing.',roman:'Adding the finishing touches to your captions.',complete:'Your captions are ready!',cancel:'Cancelling…'}[phase];
 if(text)$('dialogText').textContent=text;
}
function startASRLoading(engine){
 stopASRLoading();
 $('dialog').classList.add('asr-dialog');$('asrLoading').hidden=false;
 asrJokeIndex=Math.floor(Math.random()*ASR_JOKES.length);
 const next=()=>{const el=$('asrJoke');el.textContent=ASR_JOKES[asrJokeIndex];asrJokeIndex=(asrJokeIndex+1)%ASR_JOKES.length;el.classList.remove('joke-enter');void el.offsetWidth;el.classList.add('joke-enter');};
 next();asrJokeTimer=setInterval(next,4800);asrPct=0;asrBytes=0;asrTotal=0;asrEngine=engine||'base';$('asrProgressMeta').hidden=false;$('asrProgressTrack').hidden=false;setASRPhase('read');renderASRProgress(1);asrProgressTimer=setInterval(tickASRProgress,120);
}
function stopASRLoading(){
 if(asrJokeTimer!==null)clearInterval(asrJokeTimer);
 asrJokeTimer=null;if(asrProgressTimer!==null)clearInterval(asrProgressTimer);asrProgressTimer=null;asrPhase='';$('asrProgressMeta').hidden=true;$('asrProgressTrack').hidden=true;$('progress').removeAttribute('aria-valuetext');$('asrLoading').hidden=true;$('dialog').classList.remove('asr-dialog');
}
function asrStatus(msg){
 if(asrController?.signal.aborted)return;
 const text=String(msg||'').toLowerCase();
 if(/roman|converting recognized/.test(text))setASRPhase('roman');
 else if(/recognizing|timestamp|alignment|timed speech/.test(text))setASRPhase('recognize');
 else if(/audio|extracting|reading/.test(text))setASRPhase('read');
 else setASRPhase('prepare');
 tickASRProgress();
}
function asrDownload(d){
 if(asrController?.signal.aborted)return;
 setASRPhase('prepare');
 // No model names or transfer sizes appear in the interface; observed bytes guide the estimate.
 asrBytes=Math.max(asrBytes,Number(d.bytes)||0);asrTotal=Math.max(asrTotal,Number(d.total)||0);tickASRProgress();
}
$('cancelASR').onclick=()=>{asrController?.abort();setASRPhase('cancel');$('cancelASR').disabled=true;};
$('generate').onclick=async()=>{
 if(transcribing||recording)return;if(!sourceFile){notice('Upload a video containing speech first.');return}if(!mediaReady)return notice('Wait for the video to load or choose a supported MP4.');if(sourceFile.size>512*1024*1024)return notice('Use a clip under 512 MB.');if(!local&&duration>600)return notice('Browser AI supports clips up to 10 minutes. Trim longer clips or use local Studio.');
 const mode=conf.language,model=$('speechModel').value,old=cues;asrController=new AbortController();const signal=asrController.signal;transcribing=true;video.pause();$('generate').disabled=true;$('language').disabled=true;$('speechModel').disabled=true;showDialog('Creating your captions','Getting things ready…',true);startASRLoading(model);$('closeDialog').disabled=true;$('cancelASR').hidden=false;$('cancelASR').disabled=false;
 try{
  let generated=[],estimated=false;
  if(local){setASRPhase('recognize');const r=await fetch('/api/transcribe?language='+encodeURIComponent(mode),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:sourceFile,signal});const a=await r.json();if(!r.ok)throw Error(a.error||'Transcription failed');generated=a.cues||[];}
  else{const pcm=await BrowserASR.decode(sourceFile,signal,asrStatus);window.ZyvoneEditor?.setPCM(pcm,sourceFile);const result=await BrowserASR.recognize(pcm,model,mode,signal,d=>d.type==='download'?asrDownload(d):asrStatus(d.message));const n=BrowserASR.normalize(result,duration);estimated=n.estimated;if(mode!=='en'){asrStatus('Converting recognized Hindi and Urdu words to Roman text…');for(const w of n.words){if(signal.aborted)throw new DOMException('Cancelled','AbortError');w.text=await romanize(w.text);}}generated=BrowserASR.group(n.words);}
  if(signal.aborted)throw new DOMException('Cancelled','AbortError');if(!generated.length)throw Error('No timed speech detected. Check the recording or try ZYVONE Precision.');cues=generated.map(c=>makeCue(c.text,c.start,c.end,c.words,c.emphasis));samplePristine=false;listCues();if(estimated)$('timingStatus').textContent='Speech timestamps · some words estimated';await finishASRProgress();$('dialog').close();notice('Captions generated. Review text, spelling and timing before export.');
 }catch(e){cues=old;if(e.name==='AbortError'){$('dialog').close();notice('Caption generation cancelled.')}else{let msg=e.message||'Unknown error';if(/fetch|download|network|imported module|failed to load|CORS|Unauthorized|Forbidden/i.test(msg))msg='We couldn’t get ZYVONE AI ready. Check your internet connection, then try again.';else if(/whisper|onnx|hugging|xenova|transformers|model|runtime|wasm/i.test(msg))msg='ZYVONE AI could not complete this clip. Try the Fast mode or a shorter video.';showDialog('Could not generate captions',msg);}}
 finally{stopASRLoading();asrController=null;transcribing=false;$('generate').disabled=false;$('language').disabled=false;$('speechModel').disabled=local;$('closeDialog').disabled=false;$('cancelASR').hidden=true;$('cancelASR').disabled=false;}
};
$('closeDialog').onclick=()=>{if(!recording)$('dialog').close()};$('dialog').addEventListener('cancel',e=>{if(recording||$('closeDialog').disabled)e.preventDefault()});
const VIDEO_TYPES={mp4:['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4'],webm:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']};
let lastExport=null,renderPct=0,renderStage='',renderStarted=0,conversionController=null;
function typesFor(kind){return (VIDEO_TYPES[kind]||[]).filter(t=>typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported(t))}
function exportReady(){
 ensureEditorFonts();
 if(demo){notice('Upload your own video before exporting. This is a transparent caption demo.');return false}
 if(!typographyReady){notice('Loading typography. Try again in a moment.');return false}
 if(recording||transcribing){notice('Wait for the current operation.');return false}
 if(!cues.length){notice('Add captions before exporting.');return false}
 if(!mediaReady||video.readyState<2||!Number.isFinite(duration)||duration<=0){notice('Load your video first.');return false}
 if(!canvas.captureStream||!window.MediaRecorder){showDialog('Export unavailable','Use Chrome or Edge. This browser does not support canvas recording.');return false}
 return true;
}
function updateExportEstimate(){
 const profile=ZyvoneRender.profiles[$('exportQuality').value]||ZyvoneRender.profiles.balanced;
 const approx=(profile.video+profile.audio)*duration/8/1000000;
 $('exportEstimate').textContent='Estimated size: '+(approx<1?'< 1':Math.round(approx))+' MB. Actual file size may vary.';
}
function openExportSettings(){
 if(!exportReady())return;
 const mp4=typesFor('mp4'),webm=typesFor('webm');
 if(!mp4.length&&!webm.length)return showDialog('Export unavailable','This browser does not support a compatible recording format.');
 $('exportFormat').querySelector('[value="mp4"]').disabled=!mp4.length&&!(localServer&&webm.length);
 $('exportFormat').querySelector('[value="webm"]').disabled=!webm.length;
 if($('exportFormat').selectedOptions[0].disabled)$('exportFormat').value='auto';
 $('exportFilename').value=(sourceFile?.name||'ZYVONE').replace(/\.[^.]+$/,'').slice(0,65)+'-captioned';
 $('exportFrameSize').textContent=canvas.width+' × '+canvas.height;$('exportFrameRatio').textContent=conf.aspect+' · 30 FPS';$('exportDuration').textContent=ZyvoneRender.clock(duration);$('exportCueCount').textContent=cues.length+' captions';
 updateExportEstimate();$('exportSetup').showModal();
}
$('exportQuality').onchange=updateExportEstimate;
$('closeExportSetup').onclick=()=>$('exportSetup').close();
function resetRenderPanel(){
 $('renderPanel').hidden=true;$('dialog').classList.remove('render-dialog');$('downloadAgain').hidden=true;$('renderOutput').textContent='';$('progress').removeAttribute('aria-valuetext');$('progress').setAttribute('aria-label','Processing progress');
}
function renderMetrics(phase,position=video.currentTime){
 const metrics=ZyvoneRender.calculate({phase,current:position,duration,elapsed:(performance.now()-renderStarted)/1000,previous:renderPct});renderPct=metrics.percent;
 $('renderNumber').firstChild.textContent=String(metrics.percent);$('renderFill').style.width=metrics.percent+'%';
 $('progress').value=metrics.percent/100;$('progress').setAttribute('aria-valuetext',metrics.percent+' percent');$('progress').setAttribute('aria-label','Video rendering progress');
 $('renderMedia').textContent=ZyvoneRender.clock(metrics.processed)+' / '+ZyvoneRender.clock(metrics.total);
 $('renderElapsed').textContent=ZyvoneRender.clock(metrics.elapsed);$('renderEta').textContent=phase==='complete'?'Done':metrics.remaining===null?'—':'~'+ZyvoneRender.clock(metrics.remaining);
 if(renderStage!==phase){
  renderStage=phase;const names={prepare:'Preparing export',render:'Rendering frames',finalize:'Finalizing file',convert:'Converting to MP4',complete:'Video ready'};
  $('renderPhase').textContent=names[phase];
  const stage=phase==='prepare'?0:phase==='render'?1:2;
  document.querySelectorAll('.render-steps li').forEach((el,i)=>{el.classList.toggle('active',i===stage&&phase!=='complete');el.classList.toggle('done',i<stage||phase==='complete');if(i===stage&&phase!=='complete')el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
  const messages={prepare:'Starting the recording engine and audio track.',render:'Keep this tab active while the video renders in real time.',finalize:'Creating the downloadable video file.',convert:'Finishing the local MP4 conversion. This stage has no measured percentage.',complete:'Your file is ready. The browser download has been started.'};
  $('dialogText').textContent=messages[phase];
 }
}
$('downloadAgain').onclick=()=>{if(lastExport)download(lastExport.blob,lastExport.name,lastExport.blob.type)};
async function exportVideo(options){
 if(!exportReady())return;
 const profile=ZyvoneRender.profiles[options.quality]||ZyvoneRender.profiles.balanced;
 const mp4Types=typesFor('mp4'),webmTypes=typesFor('webm');
 const desired=options.format==='webm'?webmTypes:options.format==='mp4'?(mp4Types.length?mp4Types:localServer?webmTypes:[]):[...mp4Types,...webmTypes];
 if(!desired.length)return showDialog('Export unavailable','Choose a supported container or try another browser.');
 const mime=desired[0];recording=true;abort=false;replayUntil=null;video.pause();$('export').disabled=true;
 let stream=null,interval=null,activeRecorder=null;lastExport=null;renderPct=0;renderStage='';renderStarted=performance.now();
 try{
  showDialog('Rendering your video','Preparing the recording engine…',true);$('dialog').classList.add('render-dialog');$('renderPanel').hidden=false;$('closeDialog').disabled=true;$('cancelExport').hidden=false;$('cancelExport').disabled=false;renderMetrics('prepare',0);
  $('cancelExport').onclick=()=>{abort=true;$('cancelExport').disabled=true;$('dialogText').textContent='Cancelling…';video.pause();conversionController?.abort();if(activeRecorder?.state==='recording'||activeRecorder?.state==='paused')activeRecorder.stop()};
  if(!audioCtx){audioCtx=new AudioContext();audioSource=audioCtx.createMediaElementSource(video);audioDest=audioCtx.createMediaStreamDestination();audioSource.connect(audioDest);audioSource.connect(audioCtx.destination)}
  await audioCtx.resume();
  if(video.currentTime>.015||video.seeking){await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{video.removeEventListener('seeked',done);reject(Error('Could not seek to the beginning of the video.'))},5000);function done(){clearTimeout(timer);resolve()}video.addEventListener('seeked',done,{once:true});video.currentTime=0})}
  if(abort)throw new DOMException('Cancelled','AbortError');
  ctx.fillStyle='#191c17';ctx.fillRect(0,0,canvas.width,canvas.height);cover(ctx,video,canvas.width,canvas.height);paintCaption(ctx,cueAt(0),0,conf,false,canvas.width,canvas.height);
  stream=canvas.captureStream(30);for(const track of audioDest.stream.getAudioTracks())stream.addTrack(track);
  const chunks=[];activeRecorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:profile.video,audioBitsPerSecond:profile.audio});recorder=activeRecorder;
  const result=new Promise((resolve,reject)=>{activeRecorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};activeRecorder.onerror=e=>reject(e.error||Error('Recorder error'));activeRecorder.onstop=()=>resolve(new Blob(chunks,{type:activeRecorder.mimeType||mime}))});result.catch(()=>{});
  video.onended=()=>{if(activeRecorder.state==='recording'||activeRecorder.state==='paused'){renderMetrics('finalize',duration);activeRecorder.stop()}};
  activeRecorder.start(400);renderMetrics('render',0);await video.play();interval=setInterval(()=>{if(!abort&&renderStage==='render')renderMetrics('render',video.currentTime)},100);
  let blob=await result;
  if(abort)throw new DOMException('Cancelled','AbortError');
  if(!blob.size)throw Error('The recording is empty. Please try again.');
  renderMetrics('finalize',duration);
  let mp4=blob.type.includes('mp4');
  if(!mp4&&localServer&&options.format!=='webm'){
   conversionController=new AbortController();renderMetrics('convert',duration);
   const r=await fetch('/api/convert',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:blob,signal:conversionController.signal});
   if(!r.ok)throw Error('MP4 conversion failed.');blob=await r.blob();if(!blob.size)throw Error('Converted video is empty.');mp4=true;
  }
  if(abort)throw new DOMException('Cancelled','AbortError');
  const name=ZyvoneRender.filename(options.name,mp4?'mp4':'webm');lastExport={blob,name};
  download(blob,name,blob.type);renderMetrics('complete',duration);$('dialogTitle').textContent='Video exported';$('renderOutput').textContent=name+' · '+(blob.size/1000000).toFixed(1)+' MB · '+canvas.width+' × '+canvas.height;$('downloadAgain').hidden=false;$('cancelExport').hidden=true;
  notice(mp4?'MP4 ready.':'WebM ready.');
 }catch(e){
  if(abort||e.name==='AbortError'){$('dialog').close();resetRenderPanel();notice('Export cancelled.')}
  else showDialog('Export failed',e.message||'Please try again.');
 }finally{
  if(interval)clearInterval(interval);video.pause();video.onended=null;if(activeRecorder?.state==='recording'||activeRecorder?.state==='paused')activeRecorder.stop();stream?.getVideoTracks().forEach(t=>t.stop());recording=false;$('export').disabled=false;$('closeDialog').disabled=false;$('cancelExport').hidden=true;$('cancelExport').disabled=false;recorder=null;conversionController=null;
 }
}
$('export').onclick=openExportSettings;
$('startExport').onclick=()=>{const options={quality:$('exportQuality').value,format:$('exportFormat').value,name:$('exportFilename').value};$('exportSetup').close();exportVideo(options)};
$('language').onchange=()=>{conf.language=$('language').value;languageUI();if(demo&&samplePristine)sample();drawThumbs()};
$('motions').onclick=e=>{const b=e.target.closest('[data-motion]');if(!b)return;conf.motion=b.dataset.motion;motionUI();window.ZyvoneEditor?.changed();replayMotion()};
for(const k of ['speed','intensity','exitMotion'])$(k).oninput=()=>{conf[k]=k==='exitMotion'?$(k).checked:Number($(k).value);motionUI();window.ZyvoneEditor?.changed()};
function replayMotion(){if(recording)return;if(!cues.length)return notice('Add a caption to preview animation.');const c=cueAt(video.currentTime)||cues[0];video.currentTime=c.start;replayUntil=Math.max(c.start+.1,c.end-.06);video.play().catch(()=>notice('Playback unavailable'))}
$('replayMotion').onclick=replayMotion;
$('romanize').onclick=async()=>{try{await romanizeCues();samplePristine=false;listCues();notice('Roman text ready. Review spellings.')}catch(e){notice('Roman conversion unavailable: '+e.message)}};
let galleryLanguage='en',galleryFamily='reference',galleryLimit=24,galleryTotal=0,galleryCards=[],hoverCard=null,pinnedCard=null,galleryTick=0,heroLast=0,viewInitialized=false;
const galleryVideo=$('galleryVideo'),galleryEntries=new WeakMap();
let heroSelected='ac-signature',heroPlaying=!reducedMotion.matches&&!navigator.connection?.saveData,heroClock=1.15,heroTick=null,heroVisible=false,heroFontReady=false,galleryRAF=0;
const supportsIO='IntersectionObserver'in window;
const galleryObserver=supportsIO?new IntersectionObserver(entries=>{for(const v of entries){const a=galleryEntries.get(v.target);if(!a)continue;a.visible=v.isIntersecting;if(a.visible)requestGalleryStill(a)}syncGalleryLoop()},{threshold:.02}):null;
const galleryNearObserver=supportsIO?new IntersectionObserver(entries=>{for(const v of entries){const a=galleryEntries.get(v.target);if(!a)continue;a.near=v.isIntersecting;if(a.near)requestGalleryStill(a)}},{rootMargin:'250px'}):null;
function heroStyle(){return STYLES.find(s=>s.id===heroSelected)||STYLES.find(s=>s.id==='ac-signature')}
function prepareHero(){const id=heroSelected;heroFontReady=false;loadStyleFonts(heroStyle()).then(()=>{if(id!==heroSelected)return;heroFontReady=true;paintHero();syncGalleryLoop()})}
function paintHero(t=heroClock,moving=false){if(!heroFontReady)return;galleryPaint($('heroSignature'),heroStyle(),t,moving);$('heroProgress').value=t;const time='00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:08';if($('heroTime').textContent!==time)$('heroTime').textContent=time}
function syncHeroControl(){const b=$('heroPlay');b.textContent=heroPlaying?'Ⅱ':'▶';b.setAttribute('aria-pressed',String(heroPlaying));b.setAttribute('aria-label',heroPlaying?'Pause demo':'Play demo')}
$('heroStyles').onclick=e=>{const b=e.target.closest('button[data-style]');if(!b||!STYLES.some(s=>s.id===b.dataset.style))return;heroSelected=b.dataset.style;for(const item of $('heroStyles').children)item.setAttribute('aria-pressed',String(item===b));heroClock=1.15;heroTick=null;prepareHero();};
$('heroPlay').onclick=()=>{heroPlaying=!heroPlaying;heroTick=null;syncHeroControl();syncGalleryLoop()};syncHeroControl();
if(supportsIO){new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;heroTick=null;syncGalleryLoop()},{threshold:.02}).observe($('heroSignature'))}else heroVisible=true;
function galleryPaint(cv,style,t,moving=false){
 const c=cv.getContext('2d'),z=cv.width/W;c.clearRect(0,0,cv.width,cv.height);c.save();c.scale(z,z);c.fillStyle='#23281f';c.fillRect(0,0,W,H);
 if(moving&&galleryVideo.readyState>=2)cover(c,galleryVideo);else if(poster.complete)cover(c,poster);
 const g=c.createLinearGradient(0,650,0,H);g.addColorStop(0,'#0000');g.addColorStop(1,'#0007');c.fillStyle=g;c.fillRect(0,0,W,H);
 const texts=style.layout==='reference'?(galleryLanguage==='en'?['One idea can change your day.','Stop wasting time and start now.','Make every word worth watching.']:['Aik idea sab kuch badal de.','Har word ka apna impact hai.','Apna best kaam aaj hi karo.']):(galleryLanguage==='en'?['Make every word matter.','Stop chasing more tools.','Build something worth watching.']:['Har word ka impact.','Random tools mat chalao.','Kuch valuable banao.']);const starts=[0,2.7,5.4],idx=t<2.7?0:t<5.4?1:2;const cue=makeCue(texts[idx],starts[idx],idx===2?8:starts[idx+1]);
 const renderT=!moving&&style.solo?1.55:!moving&&style.layout==='reference'?Math.min(t,1.15):!moving&&style.mode==='karaoke'?1.05:t;paintCaption(c,cue,renderT,presetConfig(style),!moving);c.restore();
}
function requestGalleryStill(a){
 if(!a.near&&!a.visible||a.loading||a.painted===galleryLanguage)return;a.loading=true;
 loadStyleFonts(a.style).then(()=>{a.loading=false;if(!a.wrapper.isConnected)return;a.fontReady=true;
 queuePaint(a.cv,()=>{if(!a.wrapper.isConnected||(!a.near&&!a.visible)||$('landing').hidden)return;if(hoverCard!==a||!a.visible)galleryPaint(a.cv,a.style,2.3);a.painted=galleryLanguage;syncGalleryLoop()})});
}
function paintGalleryStill(){for(const a of galleryCards){a.painted=null;requestGalleryStill(a)}paintHero()}
function chooseGalleryStyle(style){if(recording||transcribing||!style)return;filter=REFERENCE_IDS.includes(style.id)?'reference':PICK_IDS.includes(style.id)?'picks':style.family;for(const b of $('filters').children)b.classList.toggle('on',b.dataset.filter===filter);if(!applyStyle(style.id))return;if(demo&&samplePristine&&conf.language!==galleryLanguage){conf.language=galleryLanguage;propertyUI();sample();drawThumbs()}location.hash='#editor';setView();}
$('heroMainButton').onclick=()=>chooseGalleryStyle(heroStyle());
function stopGalleryPreview(entry){
 if(!entry)return;if(hoverCard===entry)hoverCard=null;if(pinnedCard===entry)pinnedCard=null;entry.play.textContent='▶';entry.play.setAttribute('aria-pressed','false');entry.play.setAttribute('aria-label','Play '+entry.style.label+' preview');entry.wrapper.classList.remove('playing');entry.painted=null;requestGalleryStill(entry);syncGalleryLoop();
}
function playGalleryPreview(entry,pin=false){
 if(hoverCard&&hoverCard!==entry)stopGalleryPreview(hoverCard);if(pinnedCard&&pinnedCard!==entry)stopGalleryPreview(pinnedCard);
 if(pin)pinnedCard=entry;hoverCard=entry;entry.start=performance.now();entry.play.textContent='Ⅱ';entry.play.setAttribute('aria-pressed','true');entry.play.setAttribute('aria-label','Pause '+entry.style.label+' preview');entry.wrapper.classList.add('playing');
 requestGalleryStill(entry);syncGalleryLoop();
}
function renderGallery(){
 hoverCard=null;pinnedCard=null;galleryObserver?.disconnect();galleryNearObserver?.disconnect();const query=$('gallerySearch').value.trim().toLowerCase(),items=GALLERY_ORDER.map(id=>STYLES.find(s=>s.id===id)).filter(s=>(galleryFamily==='reference'?REFERENCE_IDS.includes(s.id):galleryFamily==='picks'?(query?true:PICK_IDS.includes(s.id)):galleryFamily==='all'||s.family===galleryFamily)&&(!query||[s.label,s.desc,s.family,s.fontNames||'',s.method||'',(s.fontSubstitutions||[]).join(' ')].join(' ').toLowerCase().includes(query)));
 $('galleryGrid').replaceChildren();galleryCards=[];galleryTotal=items.length;const shown=items.slice(0,galleryLimit);$('galleryCount').textContent=shown.length<items.length?shown.length+' of '+items.length+' templates':items.length+' '+(items.length===1?'template':'templates');$('galleryEmpty').hidden=items.length>0;$('galleryMore').hidden=shown.length>=items.length;
 for(const style of shown){
  const wrapper=document.createElement('article');wrapper.className='gallery-item';
  const b=document.createElement('button');b.className='gallery-card';b.dataset.template=style.id;b.dataset.forge=String(style.layout==='forge'||style.layout==='studio'||style.layout==='reference');b.setAttribute('aria-label','Use '+style.label+' template');
  const f=document.createElement('span');f.className='gallery-frame';const cv=document.createElement('canvas');cv.width=(PICK_IDS.includes(style.id)||REFERENCE_IDS.includes(style.id))?360:288;cv.height=(PICK_IDS.includes(style.id)||REFERENCE_IDS.includes(style.id))?640:512;cv.setAttribute('aria-hidden','true');
  const use=document.createElement('span');use.className='gallery-use';use.textContent='Use template';f.append(cv,use);
  const title=document.createElement('span');title.className='gallery-title';title.textContent=style.label;const family=document.createElement('span');family.className='gallery-family';family.textContent=style.method||style.family;b.append(f,title,family);if(style.fontNames){const fonts=document.createElement('span');fonts.className='gallery-fonts';fonts.textContent=style.fontNames;b.append(fonts);if(style.fontSubstitutions?.length){const note=document.createElement('span');note.className='gallery-font-note';note.textContent='Font substitute: '+style.fontSubstitutions.join(', ');b.append(note)}}
  const play=document.createElement('button');play.type='button';play.className='gallery-play';play.textContent='▶';play.setAttribute('aria-label','Play '+style.label+' preview');play.setAttribute('aria-pressed','false');
  const entry={cv,style,b,play,wrapper,near:!galleryNearObserver,visible:!galleryObserver};galleryCards.push(entry);wrapper.append(b,play);$('galleryGrid').append(wrapper);galleryEntries.set(wrapper,entry);galleryObserver?.observe(wrapper);galleryNearObserver?.observe(wrapper);
  wrapper.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!scrolling&&!reducedMotion.matches&&!pinnedCard)playGalleryPreview(entry)});wrapper.addEventListener('pointerleave',()=>{if(pinnedCard!==entry&&hoverCard===entry)stopGalleryPreview(entry)});
  play.onclick=e=>{e.stopPropagation();if(pinnedCard===entry){stopGalleryPreview(entry)}else{playGalleryPreview(entry,true)}};
  b.onclick=()=>chooseGalleryStyle(style);
  if(!galleryNearObserver)requestGalleryStill(entry);
 }
 syncGalleryLoop();
}
$('galleryLang').onclick=e=>{const b=e.target.closest('button[data-lang]');if(!b)return;galleryLanguage=b.dataset.lang;for(const a of $('galleryLang').children){a.classList.toggle('on',a===b);a.setAttribute('aria-pressed',String(a===b))}paintGalleryStill()};
$('galleryFilters').onclick=e=>{const b=e.target.closest('button[data-family]');if(!b)return;galleryFamily=b.dataset.family;galleryLimit=24;for(const a of $('galleryFilters').children){a.classList.toggle('on',a===b);a.setAttribute('aria-pressed',String(a===b))}renderGallery()};
let searchTimer=0;$('gallerySearch').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{galleryLimit=24;renderGallery()},110)};$('galleryMore').onclick=()=>{galleryLimit+=24;renderGallery()};
function setView(){
 const editing=location.hash==='#editor';
 if(editing&&window.ZyvoneAnalytics?.enterEditor()){
  try{sessionStorage.setItem('zyvone-studio-preset',JSON.stringify({style:conf.style,language:conf.language}))}catch{}
  location.reload();return;
 }
 if(!editing&&(recording||transcribing)){location.hash='#editor';return}
 const wasEditing=!$('editorView').hidden;$('editorView').hidden=!editing;$('editorActions').hidden=!editing;$('landing').hidden=editing;$('openEditor').hidden=editing;document.body.classList.toggle('editing',editing);
 document.querySelectorAll('.chrome-nav a').forEach(a=>{if(!editing&&a.hash===(location.hash||'#home'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});heroTick=null;
 if(editing){galleryVideo.pause();if(hoverCard)stopGalleryPreview(hoverCard);pinnedCard=null;lastFrame='';if(!editorInitialized){editorInitialized=true;motionCards();propertyUI();if(!cues.length&&!sourceFile)sample();styleCards();detect()}ensureEditorFonts();scheduleEditor();if(!wasEditing||!viewInitialized){if(matchMedia('(max-width: 680px)').matches)editorTab('preview');window.scrollTo({top:0,behavior:'instant'});}}
 else{video.pause();if(editorRAF){cancelAnimationFrame(editorRAF);editorRAF=0;}paintGalleryStill();if(location.hash==='#templates')requestAnimationFrame(()=>$('templates').scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth'}));else if(['#workflow','#features','#faq','#privacy'].includes(location.hash))location.replace({'#workflow':'/how-it-works/','#features':'/features/','#faq':'/help/','#privacy':'/privacy/'}[location.hash]);else if(wasEditing||location.hash==='#home')window.scrollTo({top:0,behavior:'instant'});}
 viewInitialized=true;syncGalleryLoop();
}
window.addEventListener('hashchange',setView);
function canAnimateGallery(){return !$('landing').hidden&&!document.hidden&&!scrolling&&((heroVisible&&heroPlaying&&heroFontReady)||(hoverCard?.visible&&hoverCard.fontReady))}
function syncGalleryLoop(){
 if(canAnimateGallery()){
  if(galleryVideo.paused)galleryVideo.play().catch(()=>{});
  if(!galleryRAF)galleryRAF=requestAnimationFrame(animateGallery);
 }else{
  if(galleryRAF)cancelAnimationFrame(galleryRAF);galleryRAF=0;heroTick=null;
  if(!galleryVideo.paused)galleryVideo.pause();
 }
}
function animateGallery(now){
 galleryRAF=0;if(!canAnimateGallery()){syncGalleryLoop();return}
 galleryRAF=requestAnimationFrame(animateGallery);
 if(now-galleryTick<(lowPower?50:33))return;galleryTick=now;
 // One live preview at a time; video decode pauses outside the viewport and during scroll.
 if(hoverCard?.visible&&hoverCard.fontReady){galleryPaint(hoverCard.cv,hoverCard.style,((now-hoverCard.start)/1000)%8,true);heroTick=null;return}
 if(heroVisible&&heroPlaying&&heroFontReady){if(heroTick===null)heroTick=now;if(now-heroLast>(lowPower?66:40)){heroClock=(heroClock+Math.min(.2,(now-heroTick)/1000))%8;heroTick=now;heroLast=now;paintHero(heroClock,true)}}else heroTick=null;
}
addEventListener('scroll',()=>{if(!scrolling){scrolling=true;syncGalleryLoop()}clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{scrolling=false;schedulePaint();syncGalleryLoop()},120)},{passive:true});
document.addEventListener('visibilitychange',()=>{syncGalleryLoop();if(!document.hidden){schedulePaint();scheduleEditor()}});
reducedMotion.addEventListener?.('change',()=>{if(reducedMotion.matches){heroPlaying=false;syncHeroControl();if(hoverCard&&!pinnedCard)stopGalleryPreview(hoverCard)}syncGalleryLoop()});
poster.addEventListener('load',paintGalleryStill);
for(const f of [...new Set(REFERENCE_STYLES.flatMap(p=>p.rows.map(r=>r.font)))]){if(![...$('font').options].some(o=>o.value===f)){const o=document.createElement('option');o.value=f;o.textContent=f;$('font').append(o)}}
if(location.hash==='#editor'){
 try{const raw=sessionStorage.getItem('zyvone-studio-preset');sessionStorage.removeItem('zyvone-studio-preset');if(raw){const p=JSON.parse(raw),style=STYLES.find(s=>s.id===p.style);if(style){conf={...presetConfig(style),language:['en','hinglish','hi','ur'].includes(p.language)?p.language:'en'};filter=REFERENCE_IDS.includes(style.id)?'reference':PICK_IDS.includes(style.id)?'picks':style.family;for(const b of $('filters').children)b.classList.toggle('on',b.dataset.filter===filter)}}}catch{}
}
renderGallery();prepareHero();setView();
