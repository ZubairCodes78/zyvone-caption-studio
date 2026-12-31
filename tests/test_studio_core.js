const assert=require('node:assert/strict'),fs=require('node:fs'),C=require('../dist/studio-core.js');
assert.deepEqual(C.geometry('9:16'),[1080,1920]);assert.deepEqual(C.geometry('16:9'),[1920,1080]);assert.deepEqual(C.geometry('bad'),[1080,1920]);
assert.equal(C.keyword(['This','AI','tool'].map(text=>({text}))),1);
assert.equal(C.keyword([{text:'stop'},{text:'the'}],{emphasis:1}),1);
const input='1\n00:00:00,100 --> 00:00:02,100\nMake every word count.\n\n2\n00:00:02,200 --> 00:00:04,000\nHello world.';
const parsed=C.parseSubtitles(input);assert.equal(parsed.errors.length,0);assert.equal(parsed.cues.length,2);
assert.equal(parsed.cues[0].start,.1);assert.deepEqual(C.parseSubtitles(C.toSubtitles(parsed.cues,'vtt')).cues,parsed.cues);
assert.deepEqual(C.parseSubtitles(C.toSubtitles(parsed.cues,'srt')).cues,parsed.cues);
assert.equal(C.parseTime('00:99:10,001'),NaN);assert.equal(C.parseSubtitles('1\n00:00:03,000 --> 00:00:01,000\nHi').errors.length,1);
assert.equal(C.toSubtitles(parsed.cues,'txt'),'Make every word count.\nHello world.');
const cues=[{text:'A.b A.B',start:0,end:1,words:[{text:'A.b',start:0,end:.5},{text:'A.B',start:.5,end:1}]}];
const r=C.replaceText(cues,'A.b','Tool');assert.equal(r.count,2);assert.equal(r.cues[0].words[1].text,'Tool');assert.equal(cues[0].text,'A.b A.B');assert.throws(()=>C.replaceText(cues,'A.b',''));
assert(C.issues([{text:'x'.repeat(90),start:0,end:.1},{text:'Hi',start:.05,end:1}]).some(x=>x.kind==='Overlap'));
assert.deepEqual([...C.peaks(new Float32Array([.2,-.8,.4,-.1]),2)].map(x=>+x.toFixed(1)),[.8,.4]);
for(const p of ['subtitle-converter','subtitle-to-text','subtitle-checker','audio-video-to-text']){const h=fs.readFileSync('dist/'+p+'/index.html','utf8');assert(h.includes('data-tool='));assert(h.includes('/free-tools.js?v=1'));assert(h.includes('toolRun'))}
console.log('Keyword scoring, aspect ratios, subtitle conversion, timing checks, literal replacement, waveform peaks and private utility pages verified.');
