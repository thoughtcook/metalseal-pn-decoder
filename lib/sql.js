const {Pool}=require('pg');
const {Connector,AuthTypes,IpAddressTypes}=require('@google-cloud/cloud-sql-connector');
const {IdentityPoolClient}=require('google-auth-library');
const {getVercelOidcToken}=require('@vercel/oidc');

function config(env){
 if(!['preview','production'].includes(env))throw Error('Missing deployment environment');
 const suffix=env==='production'?'prod':'stage';
 return {database:'ms_'+suffix,user:'ms-'+suffix+'@pndecoder-cloud-sql.iam'};
}
let opening;
async function open(){
 const options=config(process.env.VERCEL_ENV);
 const service=options.user+'.gserviceaccount.com';
 const auth=new IdentityPoolClient({
   type:'external_account',
   audience:'//iam.googleapis.com/projects/760344734306/locations/global/workloadIdentityPools/ms-vercel/providers/ms-app',
   subject_token_type:'urn:ietf:params:oauth:token-type:jwt',
   token_url:'https://sts.googleapis.com/v1/token',
   scopes:['https://www.googleapis.com/auth/sqlservice.admin','https://www.googleapis.com/auth/sqlservice.login'],
   service_account_impersonation_url:'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+service+':generateAccessToken',
   subject_token_supplier:{getSubjectToken:()=>getVercelOidcToken()}
 });
 const connector=new Connector({auth});
 try{
   const driver=await connector.getOptions({instanceConnectionName:'pndecoder-cloud-sql:us-east1:pn-pg17',authType:AuthTypes.IAM,ipType:IpAddressTypes.PUBLIC});
   const pool=new Pool({...driver,...options,max:2,idleTimeoutMillis:10000,connectionTimeoutMillis:8000,
     statement_timeout:5000,idle_in_transaction_session_timeout:10000,allowExitOnIdle:true});
   pool.on('error',()=>console.warn('Idle SQL connection closed'));
   return {pool,connector};
 }catch(e){connector.close();throw e}
}
async function close(){
 if(!opening)return;
 const current=opening;opening=undefined;
 const {pool,connector}=await current;
 await pool.end();connector.close();
}
async function connect(){
 opening??=open().catch(e=>{opening=undefined;throw e});
 return (await opening).pool.connect();
}
async function call(op,payload={},client){
 const db=client||await connect();
 try{
   const r=await db.query('SELECT public.ms_v1($1::text,$2::jsonb) AS value',[op,JSON.stringify(payload)]);
   return r.rows[0].value;
 }finally{if(!client)db.release()}
}
module.exports={call,close,connect,config};
