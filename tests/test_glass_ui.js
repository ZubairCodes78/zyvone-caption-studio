const assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const home=read('index.html'),guide=read('about/index.html'),css=read('glass.css'),js=read('glass-motion.js');
for(const html of [home,guide]){assert(html.includes('glass.css?v=2.6'));assert(html.includes('glass-motion.js?v=2.6'));assert(html.includes('theme.css?v=2.6'));assert(html.includes('class="social-icon"'));assert(html.includes('https://x.com/ZubairAttari37'));assert(html.includes('Muhammad Zubair'));}
assert(css.includes('backdrop-filter:blur'));assert(css.includes('prefers-reduced-motion'));assert(css.includes(':active'));assert(css.includes('max-width:760px'));assert(js.includes('IntersectionObserver'));assert(js.includes('MutationObserver'));assert(js.includes("addEventListener('scroll',scroll,{passive:true})"));assert(home.includes('id="preview"'));assert(home.includes('id="renderNumber"'));assert(home.includes('id="upload"'));
assert(home.includes('Make your words'));assert(read('theme.css').includes('--wine:#793b51'));assert(read('theme.css').includes('display:flex;flex-direction:column;align-items:center'));
assert(home.includes('class="demo-action-panel"'));assert(home.includes('href="/how-it-works/"'));assert(home.includes('href="/features/"'));assert(!home.includes('id="workflow"'));assert(!home.includes('id="features"'));assert.equal((read('how-it-works/index.html').match(/class="special-card"/g)||[]).length,4);assert.equal((read('features/index.html').match(/class="special-card"/g)||[]).length,6);assert(read('caption-guides/index.html').includes('class="guide-tile"'));
assert(js.includes('animation-timeline: scroll()'));assert(js.includes('motion-lite'));assert(read('theme.css').includes('@keyframes zyvone-reveal'));assert(home.includes('preload="none" hidden'));const app=read('app.js');assert(app.includes('loadStyleFonts'));assert(app.includes('function canAnimateGallery()'));assert(app.includes('if(!editorInitialized)'));assert(app.includes("rootMargin:'250px'"));
assert(app.includes('cue-time-field'));assert(app.includes('cueTimestamp'));assert(read('theme.css').includes('overflow-x:auto;overflow-y:hidden'));assert(read('analytics.js').includes('editorDocument'));assert(read('analytics.js').includes('GTM-MJLKVCQC'));
const chromeCSS=read('site-chrome.css'),chromeJS=read('site-chrome.js');
for(const file of ['index.html',...fs.readdirSync('dist',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync('dist/'+d.name+'/index.html')).map(d=>d.name+'/index.html')]){
 const html=read(file);
 for(const marker of ['premium-header','premium-footer','site-chrome.css','site-chrome.js','aria-expanded="false"','chrome-nav','chrome-socials']) assert(html.includes(marker),file+' missing '+marker);
}
assert(home.includes('workspace-footer'));assert(home.includes('id="saveProject"'));assert(home.includes('id="loadProject"'));assert(home.includes('id="export"'));
assert(chromeCSS.includes('max-width:880px'));assert(chromeCSS.includes('prefers-reduced-motion'));assert(chromeJS.includes('Escape'));assert(chromeJS.includes('aria-expanded'));
console.log('Frosted UI assets, founder icons, responsive motion and editor controls verified.');
