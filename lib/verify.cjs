const assert=require('node:assert/strict');
const sql=require('./sql');
async function verify(){
 const client=await sql.connect();
 try{
  await client.query('BEGIN');
  const rpc=(op,payload)=>sql.call(op,payload,client);
  const result=await client.query("SELECT current_database() AS db, has_table_privilege(current_user,'public.inquiries','SELECT,INSERT,UPDATE,DELETE') AS direct");
  assert.equal(result.rows[0].db,sql.config(process.env.VERCEL_ENV).database);
  assert.equal(result.rows[0].direct,false);
  const before=await rpc('counts');
  await rpc('decode',{decoder_type:'parker',language:'en',part_number:'TEST'});
  assert.equal((await rpc('counts')).parker,(before.parker||0)+1);
  const comment=await rpc('comment',{name:'Test',content:'Rollback',email:'test@example.invalid',user_agent:'test'});
  const page=await rpc('comments',{offset:0,limit:10});
  assert.ok(page.comments.some(c=>c.id===comment.id));
  assert.ok(page.comments.every(c=>!('email' in c||'ip_address' in c||'user_agent' in c)));
  const id=require('node:crypto').randomUUID();
  assert.equal(await rpc('inquiry',{id,company_name:'Test',contact_name:'Test',email:'test@example.invalid',decoder_type:'parker',parts:[{part_number:'TEST',quantity:2}]}),id);
  await client.query('ROLLBACK');
  console.log('MetalSeal verification passed',result.rows[0].db,'counts decode comments inquiry permissions rolled back');
 }finally{client.release(true)}
}
if(require.main===module) verify().catch(e=>{
  // Never log the raw auth response, request, tokens, or customer input.
  let host='database';
  try {host=new URL(e.response?.config?.url||e.config?.url).hostname}catch{}
  const reason=e.response?.data?.error?.details?.[0]?.reason||e.response?.data?.error?.status;
  console.error('SQL verification failed',e.name,e.code,host,/^[A-Z_]+$/.test(reason)?reason:'');
  process.exitCode=1;
}).finally(sql.close);
module.exports=verify;
