'use strict';
// Exercise the real inline scripts and the deferred loader with no network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8');
const html = read('index.html');
const canonical = 'https://djnaoyaman.github.io/sakanamushi/';
assert.equal(html.match(/mina-measure\.js/g)?.length, 1);
assert.match(html, /<script defer src="\.\/mina-measure\.js"><\/script>\s*<\/head>/);
assert.equal(html.match(/<div data-mina-consent>/g)?.length, 1);
assert.doesNotMatch(html, /NaoyamanAnalytics|\bgtag\s*\(|googletagmanager|quiz_answer|quiz_timeout/);
assert.doesNotMatch(read('404.html'), /<script|mina-measure|data-mina-consent/i);
assert.ok(html.includes('<link rel="canonical" href="'+canonical+'">'));
assert.ok(read('sitemap.xml').includes('<loc>'+canonical+'</loc>'));
assert.ok(read('robots.txt').includes('Sitemap: '+canonical+'sitemap.xml'));
const main = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => new vm.Script(match[1]));
const loader = new vm.Script(read('mina-measure.js'));
const key = 'mina:consent:sakanamushi:v1';
function node() {
  return {
    children: [], dataset: {}, style: {}, classList: {toggle(){}, add(){}, remove(){}}, handlers: {},
    append(...items) { this.children.push(...items); },
    appendChild(item) { this.append(item); },
    set innerHTML(value) { this.children = []; },
    setAttribute(name, value) { this[name] = value; },
    addEventListener(name, fn) { (this.handlers[name] ??= []).push(fn); },
    dispatchEvent(event) { return Promise.all((this.handlers[event.type] || []).map(fn => fn(event))); },
    click(isTrusted = true) { return this.dispatchEvent({type:'click', isTrusted}); },
    focus() {}
  };
}
function setup(url = canonical, overrides = {}, navigator = {}) {
  const values = new Map([[key, 'granted']]); // an old / other tab's consent is insufficient
  const localStorage = {getItem:k => values.get(k) ?? null, setItem:(k,v) => values.set(k,v)};
  const nodes = new Map(), panel = node();
  const get = id => { if (!nodes.has(id)) nodes.set(id, node()); return nodes.get(id); };
  const document = {...node(), head:node(), cookie:'', body:node(), createElement:node,
    querySelector:sel => sel === '[data-mina-consent]' ? panel : null, getElementById:get};
  document.body.dataset.view = 'splash';
  const window = {...node(), matchMedia:()=>({matches:true}), scrollTo(){}, ...overrides};
  window.self = window.top = window;
  const context = vm.createContext({window, document, navigator, localStorage, sessionStorage:{getItem:()=>null},
    location:new URL(url), URL, URLSearchParams, Event, console,
    setTimeout:()=>1, setInterval:()=>1, clearTimeout(){}, clearInterval(){}});
  for (const script of main) script.runInContext(context);
  loader.runInContext(context);
  loader.runInContext(context);
  const events = () => (window.dataLayer || []).filter(c=>c[0] === 'event');
  const names = () => events().map(c=>c[1]).join(',');
  return {context, window, navigator, document, panel, localStorage, get, events, names};
}

for (const url of [canonical+'404.html','http://localhost/sakanamushi/','https://djnaoyaman.github.io/']) {
  assert.equal(setup(url).window.minaTrack, undefined);
}
for (const f of [setup(canonical+'?preview=1'),setup(canonical+'?mina_no_track=1'),
    setup(canonical,{minaOptOut:true}),setup(canonical,{}, {globalPrivacyControl:true}),
    setup(canonical,{}, {webdriver:true}),setup(canonical,{'ga-disable-previous':true})]) {
  assert.equal(f.document.head.children.length,0);
  assert.equal(f.panel.children[1].children.find(c=>c?.type==='button').disabled,true);
}
async function exercise() {
  const f = setup(canonical+'index.html?term=secret#private');
  const {panel, document, window, navigator, events, names, get, context} = f;
  assert.equal(panel.children.length,2);
  const [toggle, details] = panel.children;
  const [yes, no] = details.children.filter(c => c?.type==='button');
  const adult = details.children.find(c => c?.children?.[0]?.type==='checkbox').children[0];
  await get('splashScreen').click();
  await get('pickUo').click();
  assert.equal(document.body.dataset.view,'deck');
  await get('deckBack').click();
  await toggle.click();
  await yes.click();
  assert.equal(yes.disabled,true);
  adult.checked=true;
  await adult.dispatchEvent({type:'change'});
  assert.equal(yes.disabled,false);
  await yes.click(false);
  assert.equal(document.head.children.length,0);
  assert.equal(names(),'');
  await yes.click();
  await window.dispatchEvent({type:'pageshow'});
  assert.equal(document.head.children.length,1);
  assert.equal(names(),'page_view,encyclopedia_open');
  const view=events()[0][2];
  assert.equal(view.page_location,canonical);
  assert.equal(view.page_referrer,'');
  assert.equal(view.site_id,'sakanamushi');
  assert.equal(view.site_category,'nature');
  assert.equal(events()[1][2].content_group,'encyclopedia');
  for(const name of ['page_view','quiz_answer','quiz_timeout','quiz_score','quiz_retry','input']) {
    assert.equal(window.minaTrack(name,{value:'secret'}),false);
  }
  await get('pickUo').click();
  await get('deckChoices').children[0].click();
  assert.equal(names(),'page_view,encyclopedia_open,quiz_start');
  vm.runInContext("timeoutAnswer(current.queue[1], document.getElementById('deckChoices'))", context);
  assert.equal(events().length,3);
  context.finishPass();
  context.finishPass();
  assert.equal(names(),'page_view,encyclopedia_open,quiz_start,quiz_complete');
  assert.equal(events()[2][2].content_group,'quiz');
  for (const index of [2,3]) assert.deepEqual(Object.keys(events()[index][2]).sort(), Object.keys(view).sort());
  get('retryMistakesBtn').onclick();
  assert.equal(events().at(-1)[1],'quiz_start');
  assert.equal(Object.hasOwn(events().at(-1)[2],'quiz_mode'),false);
  await get('deckBack').click();
  await get('openHistoryTitle').click();
  await get('backFromHistory').click();
  assert.equal(events().length,5);
  navigator.share = async () => { throw {name:'AbortError'}; };
  await get('shareSite').click();
  assert.equal(events().length,5);
  navigator.share = async () => {};
  navigator.clipboard = {writeText:async () => {}};
  await get('shareSite').click();
  await get('copySiteLink').click();
  assert.equal(events().slice(-2).map(e=>e[2].method).join(','),'native,copy_link');
  assert.equal(window.minaTrack('share',{method:'secret'}),false);
  assert.equal(window.minaTrack('quiz_complete',{score:100,answer:'secret',question:'private'}),true);
  assert.doesNotMatch(JSON.stringify(events()),/secret|private|score|answer|question/);
  await toggle.click();
  await no.click();
  assert.equal(f.localStorage.getItem(key),'denied');
  assert.equal(window.minaTrack('quiz_start'),false);
  await get('pickUo').click();
  assert.equal(events().length,8);
  assert.equal(document.head.children.length,1);
  console.log('MINA PASS: shared device, adult confirmation, one page view, guide vs quiz, no answer/score, share and withdrawal');
}
exercise().catch(error => { console.error(error); process.exitCode=1; });
