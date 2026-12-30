const assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const home=read('index.html'),guide=read('about/index.html'),css=read('glass.css'),js=read('glass-motion.js');
for(const html of [home,guide]){assert(html.includes('glass.css?v=2.5'));assert(html.includes('glass-motion.js?v=2.5'));assert(html.includes('theme.css?v=2.5'));assert(html.includes('class="social-icon"'));assert(html.includes('https://x.com/ZubairAttari37'));assert(html.includes('Muhammad Zubair'));}
assert(css.includes('backdrop-filter:blur'));assert(css.includes('prefers-reduced-motion'));assert(css.includes(':active'));assert(css.includes('max-width:760px'));assert(js.includes('IntersectionObserver'));assert(js.includes('MutationObserver'));assert(js.includes("addEventListener('scroll',scroll,{passive:true})"));assert(home.includes('id="preview"'));assert(home.includes('id="renderNumber"'));assert(home.includes('id="upload"'));
assert(home.includes('Make every'));assert(read('theme.css').includes('--cobalt:#3157d5'));assert(read('theme.css').includes('display:flex;flex-direction:column;align-items:center'));
console.log('Frosted UI assets, founder icons, responsive motion and editor controls verified.');
