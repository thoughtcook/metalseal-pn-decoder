const fs=require('node:fs');
fs.mkdirSync('dist',{recursive:true});
for(const path of fs.readdirSync('.')){
 if(/\.(html|css|js|png|svg|ico|webp|webm|mp4|xml|txt)$/.test(path)||
    ['css','js','locales','guides','images'].includes(path)){
    fs.cpSync(path,'dist/'+path,{recursive:true});
 }
}
