const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createStore, KEY, LIMIT } = require('../js/decoder-history');
const read = file=>readFileSync(require('node:path').join(__dirname,'..',file),'utf8');

function memory() {
  const data = new Map();
  return {getItem:k=>data.get(k) ?? null, setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k)};
}

test('Seven OEMs record only on the successful result path, independent of counter uploads',()=>{
  const source = read('js/decoder-history.js');
  assert.ok(read('index.html').includes('src="/js/decoder-history.js"'));
  for (const brand of ['parker','htms','eaton','trelleborg','jetseal','garlock','technetics']) {
    const html = read(brand+'.html');
    assert.ok(html.includes('src="/js/decoder-history.js"'));
    assert.match(html,/if \(shouldRecord[^)]*\) \{\s+saveQueryToDatabase/);
    assert.match(html,/async function saveQueryToDatabase[^{}]*\{\s+window\.SealHistory\?\.save\(decoderType, partNumber\)/);
    const fn = html.match(/function (decode\w+)\(options\)/)[1];
    assert.ok(source.includes(brand+":'"+fn+"'"));
  }
  assert.match(source,/\(\{record:false\}\)/);
  assert.doesNotMatch(source,/\bfetch\(/);
});
test('Keeps distinct part numbers newest first across pages, even after a reload',()=>{
  const storage = memory();
  const a = createStore(()=>storage);
  const b = createStore(()=>storage);
  a.save('parker',' eci-003160-12-14-6-cpc ');
  b.save('htms','CI-009931-3.96M-2/0-1-SN50');
  a.save('parker','ECI-003160-12-14-6-CPC');
  const restored = createStore(()=>storage).read();
  assert.deepEqual(restored.map(r=>r.brand),['parker','htms']);
  assert.equal(restored[0].code,'ECI-003160-12-14-6-CPC');
  assert.deepEqual(Object.keys(restored[0]),['brand','code','at']);
  b.save('jetseal','JCI 02707-030101-SSA');
  a.save('jetseal','jci02707-030101-ssa');
  assert.equal(a.read().length,3);
  assert.equal(createStore(()=>memory()).read().length,0);
});
test('Bounded history, single removal, and clear preserve language and counter settings',()=>{
  const storage = memory(), s = createStore(()=>storage);
  storage.setItem('selectedLanguage','zh');
  for(let n=1;n<=LIMIT+2;n++) s.save('eaton','614A91-'+String(n).padStart(4,'0')+'-C');
  assert.equal(s.read().length,LIMIT);
  assert.equal(s.read().at(-1).code,'614A91-0003-C');
  const removed = s.read()[4];
  s.remove(removed.at);
  assert.equal(s.read().length,LIMIT-1);
  assert.ok(!s.read().some(r=>r.code===removed.code));
  s.clear();
  assert.equal(storage.getItem(KEY),null);
  assert.equal(storage.getItem('selectedLanguage'),'zh');
});
test('Malformed rows, unknown brands and markup are ignored',()=>{
  const storage=memory(), s=createStore(()=>storage);
  storage.setItem(KEY,'broken');
  assert.deepEqual(s.read(),[]);
  storage.setItem(KEY,JSON.stringify([null,{}, {brand:'__proto__',code:'ABC-1',at:1},{brand:'parker',code:'<SPAN>1',at:1}]));
  assert.deepEqual(s.read(),[]);
  s.save('parker','');
  s.save('parker','<img src=x onerror=1>');
  s.save('random','ABC-1');
  assert.deepEqual(s.read(),[]);
  s.save('technetics','9200-187-10250-12 08-(T)');
  assert.equal(s.read()[0].code,'9200-187-10250-12 08-(T)');
});
test('Blocked browser storage and quota errors fall back to page memory',()=>{
  for(const getStorage of [()=>{throw Error('disabled')},()=>({getItem:()=>null,setItem:()=>{throw Error('quota')}})]){
    const s=createStore(getStorage);
    s.save('garlock','U2312-03625SEA');
    assert.equal(s.temporary,true);
    assert.equal(s.read()[0].code,'U2312-03625SEA');
    s.clear();
    assert.equal(s.read().length,0);
  }
});
