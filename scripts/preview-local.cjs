const fs=require('node:fs'), http=require('node:http'), path=require('node:path');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.mp4':'video/mp4','.webm':'video/webm'};
// Local review only. Never route a request to production or serve API source.
process.chdir(__dirname + '/..');
http.createServer((req,res)=>{
  if(!req.url.startsWith('/') || req.url.startsWith('//')) {
    res.writeHead(400).end();
    return;
  }
  const uri=req.url.split('?')[0];
  const finish=(status,body)=>{res.statusCode=status;res.end(body)};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'self'");
  if(uri.startsWith('/api/')){
    res.setHeader('Content-Type','application/json');
    return finish(200,JSON.stringify(uri.includes('get-comments')?{success:true,comments:[],pagination:{totalPages:0}}:{success:false,preview:true}));
  }
  if(!['GET','HEAD'].includes(req.method))return finish(405,'Read-only');
  let file=uri.slice(1);
  if(!file||file==='guides/'||file==='guides') file+=(file==='guides'?'/':'')+'index.html';
  if(!path.extname(file))file+='.html';
  if(!/^(?:(?:guides|js|css|images|locales)\/(?:[\w-]+\/)*[\w.-]+|[\w-]+\.(?:html|webp|png|mp4|webm)|i18n\.js)$/.test(file)||!fs.existsSync(file)||!types[path.extname(file)])return finish(404,'Local preview');
  res.setHeader('Content-Type',types[path.extname(file)]);
  let data=fs.readFileSync(file);
  if(file.endsWith('.css'))data=data.toString().replace(/@import url\('https:.*?'\);/g,'');
  if(file.endsWith('.html'))data=data.toString().replace(/<script[^>]+(?:googletagmanager|google\.com\/recaptcha)[^>]*><\/script>|<link[^>]+fonts\.g[^>]*>/gi,'').replace('<title>','<title>Preview · ').replace('</body>',`
    <script>
    document.querySelectorAll('.g-recaptcha').forEach(el=>el.textContent='Local preview · Submissions disabled.');
    document.addEventListener('submit', e=>{
      if(e.target.id==='lookup')return;
      e.preventDefault();e.stopImmediatePropagation();
      if(e.target.id==='draft'){
        let draft=document.querySelector('#local-draft');
        if(!draft){draft=document.createElement('p'); draft.id='local-draft';e.target.append(draft)}
        draft.textContent='Local preview · Draft only. No email sent. '+document.querySelector('#part').value+' — '+document.querySelector('#draft textarea').value;
      } else alert('Local preview · No data sent.');
    },true);
    </script></body>`);
  finish(200,data);
}).listen(8391,'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:8391/'));
