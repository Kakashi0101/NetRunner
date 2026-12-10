import {seedPresentationDemo} from '@/lib/presentation-demo.mjs';
import {identity,load,body,save,response,failure,db} from '@/lib/server';
import {mutate} from '@/lib/workspace.mjs';
export async function GET(req:Request){try{const u=identity(req);let record=await load(u.id);if(seedPresentationDemo(record.state)){try{await save(u.id,record.version,record.state);record.version++;}catch(e){if(!(e instanceof Error)||e.message!=='CONFLICT')throw e;record=await load(u.id);}}return response({...record,user:u.email});}catch(e){return failure(e);}}
export async function POST(req:Request){try{const u=identity(req),input=await body(req),record=await load(u.id);if(input.version!==record.version)throw Error('CONFLICT');const {state,resultId}=await mutate(record.state,input,u.email);await save(u.id,record.version,state);
// Grant rows are discovery indexes only. Portal authorization rechecks the canonical client record.
if(input.op==='client'){const c=state.clients.find((c:any)=>c.id===resultId);await db().prepare('INSERT INTO client_access (id,owner,client_id,email) VALUES (?,?,?,?) ON CONFLICT(owner,client_id) DO UPDATE SET email=excluded.email').bind(u.id+':'+c.id,u.id,c.id,c.portalEnabled?c.email:'').run();}
return response({state,version:record.version+1,resultId});}catch(e){return failure(e);}}
