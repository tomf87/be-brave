// Build from the source tree with Node 18+. No network or packages needed.
const fs=require('node:fs'),path=require('node:path');
const root=__dirname,read=file=>fs.readFileSync(path.join(root,file),'utf8');
const write=(p,body)=>{
  const destination=path.join(root,p);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.writeFileSync(destination,body);
};
// The standalone edition also needs a full address for its Safari link.
const playURL='https://tomf87.github.io/be-brave/';
const order=['cards','board','game','effects','ai','art','help','view','offline','controller'];
const script=order.map(file=>'// '+file+'.js\n'+read('src/'+file+'.js')).join('\n');
const assets={};
for(const file of fs.readdirSync(path.join(root,'assets')).sort()){
  if(!/\.(webp|woff|png)$/.test(file)||file==='icon.png')continue;
  const [name,ext]=file.split('.');
  assets[name]='data:'+(ext==='woff'?'font/woff':'image/'+ext)+';base64,'+fs.readFileSync(path.join(root,'assets',file)).toString('base64');
}
const css=read('src/style.css').replace(/asset\((\w+)\)/g,(_,s)=>{
  if(!assets[s])throw Error('Missing asset '+s);
  return 'url('+assets[s]+')';
});
const svg=name=>'data:image/svg+xml;base64,'+Buffer.from(read('assets/be-brave-'+name+'.svg')).toString('base64');
const landscape=svg('landscape'),wordmark=svg('title');
const head='<link rel="manifest" href="./app.webmanifest">\n<link rel="apple-touch-icon" href="./icon.png">\n<meta name="apple-mobile-web-app-title" content="Be... Brave?">\n<meta name="apple-mobile-web-app-capable" content="yes">';
function build(mode){
  const values={HEAD:mode==='web'?head:'',MODE:mode,URL:playURL,ASSETS:JSON.stringify(assets),SCRIPT:script,LANDSCAPE:landscape,WORDMARK:wordmark,CSS:css};
  const html=read('page.html').replace(/@@([A-Z]+)@@/g,(_,key)=>values[key]);
  return html.replace('</body>',()=>'<!--\n'+read('FONT-LICENCES.txt').replace(/--/g,'—')+'-->\n</body>');
}
// The local file contains no worker, external script, image, stylesheet or font.
write('standalone/be-brave.html',build('file'));
write('dist/.nojekyll','');
write('dist/index.html',build('web'));
write('dist/icon.png',fs.readFileSync(path.join(root,'assets/icon.png')));
write('dist/app.webmanifest',read('src/app.webmanifest'));
// Embed only the authored static game. Never persist sign-in pages or requests.
write('dist/be-brave-sw.js',read('src/worker.js').replace('@@OFFLINE@@',()=>JSON.stringify(build('cached'))));
console.log('Built standalone/be-brave.html and the installable game in dist/.');
