// Run after node build.js. No server or installed browser needed.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=(file,encoding='utf8')=>fs.readFileSync(path.resolve(__dirname,'..',file),encoding);
const vectors=['landscape','title'].map(name=>{
  const xml=read('assets/be-brave-'+name+'.svg');
  assert(!/<(?:image|script|text|foreignObject)\b|data:image|print and play/i.test(xml));
  assert(xml.includes('<path '));
  return 'data:image/svg+xml;base64,'+Buffer.from(xml).toString('base64');
});
const pagesURL='https://tomf87.github.io/be-brave/';
const addresses=['https://game.example/','https://game.example/crypt/',pagesURL];
function checkGame(html,mode){
  assert(html.includes('href="'+pagesURL+'"'));
  assert(html.includes("const playURL = '"+pagesURL+"'"));
  assert(!html.includes('.chatgpt.site'));
  for(const vector of vectors){
    assert(html.includes('src="'+vector+'"'));
    assert.equal(html.indexOf(vector),html.lastIndexOf(vector));
    assert(html.indexOf(vector)<html.indexOf('<script>'));
  }
  assert(!/print and play party game/i.test(html));
  assert(html.indexOf('Play in Safari')>0&&html.indexOf('Play in Safari')<html.indexOf('<script>'));
  assert(!/@@[A-Z]+@@/.test(html));
  assert(html.includes("const releaseMode = '"+mode+"'"));
  const inline=html.match(/<script>([\s\S]*?)<\/script>/);
  assert(inline);
  new vm.Script(inline[1]);
  if(mode!=='web'){
    const markup=html.replace(inline[0],'');
    assert(!/<script\s+[^>]*src=|<link\s+|<img [^>]*src="(?!data:)|@import |url\((?!['"]?data:|%23)/i.test(markup));
    const embedded=JSON.parse(inline[1].match(/^const A = (.*);$/m)[1]);
    assert(Object.keys(embedded).length>30);
    assert(Object.values(embedded).every(value=>value.startsWith('data:')));
  }
}
async function testWorker(base,game){
  const handlers={};
  let online=false;
  const login=new Response('Sign in',{status:401});
  const self={
    location:{href:base+'be-brave-sw.js'},
    addEventListener(type,callback){handlers[type]=callback},
    skipWaiting:async()=>{},clients:{claim:async()=>{}}
  };
  const fetch=async()=>{if(online)return login;throw new TypeError('Network unavailable')};
  vm.runInNewContext(read('dist/be-brave-sw.js'),{self,URL,Response,fetch});
  for(const type of ['install','activate']){
    let finished;
    handlers[type]({waitUntil:p=>{finished=p}});
    assert(finished);await finished;
  }
  let answer;
  handlers.message({data:'check-game',ports:[{postMessage:v=>answer=v}]});
  assert.equal(answer,'game-installed');
  function get(url,mode='navigate',method='GET'){
    let result;
    handlers.fetch({request:{url,method,mode},respondWith:p=>{result=p}});
    return result;
  }
  for(const url of [base,base+'index.html']){
    const response=await get(url);
    assert.equal(response.status,200);
    assert.match(response.headers.get('Content-Type'),/^text\/html/);
    const html=await response.text();
    checkGame(html,'cached');
    assert(html===game.replace("const releaseMode = 'file'","const releaseMode = 'cached'"));
  }
  for(const url of [base+'?auth=test',new URL('../',base).href+'unrelated/',base+'other',base+'icon.png','https://another.example/']){
    assert.equal(get(url),undefined);
  }
  assert.equal(get(base,'cors'),undefined);
  assert.equal(get(base,'navigate','POST'),undefined);
  online=true;
  assert.equal(await get(base),login);
}
(async()=>{
  const game=read('standalone/be-brave.html');
  checkGame(game,'file');
  checkGame(read('dist/index.html'),'web');
  const manifest=JSON.parse(read('dist/app.webmanifest'));
  for(const key of ['id','start_url','scope'])assert.equal(new URL(manifest[key],pagesURL).href,pagesURL);
  assert.equal(new URL(manifest.icons[0].src,pagesURL).href,pagesURL+'icon.png');
  assert.equal(read('dist/.nojekyll'),'');
  for(const scope of addresses)await testWorker(scope,game);
  console.log('Passed cover, standalone assets, offline launch, installation status, scope and server response checks.');
})().catch(error=>{console.error(error.message.slice(0,300),error.stack.split('\n').filter(x=>x.includes('offline.js')).slice(-4));process.exitCode=1});
