import {analyze,SAMPLE} from './analyzer.mjs';
export const PLANS={basic:{name:'Básico',price:990,devices:10,minutes:120},pro:{name:'Profissional',price:1990,devices:25,minutes:240},single:{name:'Diagnóstico avulso',price:1490,devices:10,minutes:180}};
export const empty=()=>({clients:[],environments:[],analyses:[],events:[]});
const clean=(v,max=160)=>String(v??'').trim().slice(0,max);
const required=(v,label,max=160)=>{const s=clean(v,max);if(!s)throw Error(label+' é obrigatório.');return s;};
export const cycle=()=>new Date().toISOString().slice(0,7);
export function usage(s,clientId,period=cycle()){const a=s.analyses.filter(a=>a.clientId===clientId&&(s.clients.find(c=>c.id===clientId)?.plan==='single'||a.cycle===period));return {devices:new Set(a.map(a=>a.hostname)).size,minutes:a.reduce((n,a)=>n+(a.reviewMinutes||0),0),analyses:a.length};}
export function audit(s,actor,action,detail){s.events.unshift({id:crypto.randomUUID(),at:new Date().toISOString(),actor,action,detail});s.events=s.events.slice(0,500);}
export function released(s,clientId){return s.analyses.filter(a=>a.clientId===clientId&&a.status==='Liberado').map(a=>({...a,findings:a.findings.filter(f=>f.status==='Confirmado'),triage:undefined}));}
export async function mutate(s,input,actor){
 const op=input.op;let resultId;
 if(op==='client'){
  const old=input.id?s.clients.find(c=>c.id===input.id):null;if(input.id&&!old)throw Error('Cliente não encontrado.');
  if(!old&&s.clients.length>=100)throw Error('Limite do piloto: 100 clientes.');
  if(!PLANS[input.plan])throw Error('Selecione um plano válido.');
  const email=clean(input.email,254).toLowerCase();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('E-mail inválido.');
  const c={...(old||{}),id:old?.id||crypto.randomUUID(),name:required(input.name,'Nome'),sector:clean(input.sector),email,portalEnabled:input.portalEnabled===true&&!!email,plan:input.plan,created:old?.created||new Date().toISOString()};
  if(old)Object.assign(old,c);else s.clients.push(c);resultId=c.id;audit(s,actor,old?'Cliente atualizado':'Cliente cadastrado',c.name);
 }else if(op==='environment'){
  const c=s.clients.find(c=>c.id===input.clientId);if(!c)throw Error('Cliente não encontrado.');
  if(s.environments.some(e=>e.clientId===c.id))throw Error('O plano inclui apenas um ambiente.');
  const e={id:crypto.randomUUID(),clientId:c.id,name:required(input.name,'Nome do ambiente'),description:clean(input.description,500)};s.environments.push(e);resultId=e.id;audit(s,actor,'Ambiente cadastrado',e.name);
 }else if(op==='upload'){
  if(input.authorized!==true)throw Error('Confirme a autorização de processamento.');
  const e=s.environments.find(e=>e.id===input.environmentId);if(!e)throw Error('Ambiente não encontrado.');
  const c=s.clients.find(c=>c.id===e.clientId);if(!c)throw Error('Cliente não encontrado.');
  if(!/\.(txt|cfg)$/i.test(input.filename||''))throw Error('Use um arquivo .txt ou .cfg.');
  const analyzed=analyze(input.content);const period=cycle();const u=usage(s,c.id,period);
  const active=s.analyses.filter(a=>a.clientId===c.id&&(c.plan==='single'||a.cycle===period));
  if(active.some(a=>a.hostname===analyzed.hostname))throw Error('Este equipamento já possui uma análise neste ciclo. O plano permite uma configuração por equipamento por ciclo.');
  if(u.devices>=PLANS[c.plan].devices)throw Error('Franquia de equipamentos atingida. Contrate um novo escopo antes de enviar.');
  if(s.analyses.length>=200)throw Error('Limite do piloto: 200 análises. Exporte e exclua registros antigos.');
  const a={...analyzed,id:crypto.randomUUID(),clientId:c.id,environmentId:e.id,filename:clean(input.filename),created:new Date().toISOString(),cycle:period,status:'Em revisão',reviewMinutes:0,hash:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input.content)))).map(v=>v.toString(16).padStart(2,'0')).join(''),triage:null};
  s.analyses.unshift(a);resultId=a.id;audit(s,actor,'Configuração analisada',`${a.hostname}: 24 verificações; ${a.redacted} segredos mascarados`);
 }else if(op==='review'){
  const a=s.analyses.find(a=>a.id===input.analysisId);if(!a)throw Error('Análise não encontrada.');
  const f=a.findings.find(f=>f.id===input.findingId);if(!f)throw Error('Achado não encontrado.');
  if(!['Confirmado','Descartado'].includes(input.status))throw Error('Decisão inválida.');
  const note=required(input.note,'Justificativa',1000);if(note.length<5)throw Error('A justificativa precisa ter ao menos 5 caracteres.');
  if(!['Alta','Média','Baixa'].includes(input.severity))throw Error('Criticidade inválida.');
  delete f.clientDecision;Object.assign(f,{status:input.status,note,severity:input.severity,reviewedAt:new Date().toISOString(),reviewedBy:actor});a.status='Em revisão';a.releasedAt=null;audit(s,actor,'Achado revisado',`${a.hostname} / ${f.id}: ${f.status}`);
 }else if(op==='hours'){
  const a=s.analyses.find(a=>a.id===input.analysisId);if(!a)throw Error('Análise não encontrada.');
  const n=Number(input.minutes);if(!Number.isInteger(n)||n<0||n>1440)throw Error('Informe de 0 a 1440 minutos inteiros.');
  const c=s.clients.find(c=>c.id===a.clientId);const u=usage(s,c.id,a.cycle);if(u.minutes-a.reviewMinutes+n>PLANS[c.plan].minutes&&input.overageAccepted!==true)throw Error('Horas acima da franquia. Confirme o aceite do escopo adicional.');
  a.status='Em revisão';a.releasedAt=null;a.reviewMinutes=n;a.overageAccepted=input.overageAccepted===true;audit(s,actor,'Tempo de revisão registrado',`${a.hostname}: ${n} min`);
 }else if(op==='release'){
  const a=s.analyses.find(a=>a.id===input.analysisId);if(!a)throw Error('Análise não encontrada.');
  if(a.findings.some(f=>f.status==='Pendente'))throw Error('Revise todos os achados antes de liberar.');
  if(input.confirmed!==true)throw Error('Confirme a revisão final.');
  if(a.reviewMinutes<=0)throw Error('Registre o tempo de revisão antes de liberar.');
  a.status='Liberado';a.releasedAt=new Date().toISOString();a.releasedBy=actor;audit(s,actor,'Relatório liberado',a.hostname);
 }else if(op==='action'){
  const a=s.analyses.find(a=>a.id===input.analysisId);const f=a?.findings.find(f=>f.id===input.findingId);if(!f||f.status!=='Confirmado')throw Error('Achado confirmado não encontrado.');
  if(!['Aberta','Em andamento','Concluída'].includes(input.status))throw Error('Status inválido.');
  f.actionStatus=input.status;audit(s,actor,'Plano de ação atualizado',`${a.hostname}: ${input.status}`);
 }else if(op==='delete'){
  if(input.confirm!=='EXCLUIR')throw Error('Digite EXCLUIR para confirmar.');
  const a=s.analyses.find(a=>a.id===input.analysisId);if(!a)throw Error('Análise não encontrada.');s.analyses=s.analyses.filter(x=>x.id!==a.id);audit(s,actor,'Análise excluída',a.hostname);
 }else if(op==='demo'){
  if(s.clients.some(c=>c.demo))throw Error('A demonstração já foi carregada.');
  for(let i=0;i<3;i++){
   const client={id:crypto.randomUUID(),name:['Indústria Horizonte','Metalúrgica Aurora','Integra Engenharia'][i],sector:['Alimentos e bebidas','Metalurgia','Integração industrial'][i],plan:i===1?'basic':'pro',email:'',portalEnabled:false,demo:true,created:new Date().toISOString()};
   const e={id:crypto.randomUUID(),clientId:client.id,name:['Linha de envase','Utilidades','Laboratório OT'][i],description:'Ambiente sintético de demonstração'};
   s.clients.push(client);s.environments.push(e);
   const parsed=analyze(SAMPLE.replace('SW-LAB-01',['SW-ENVASE-01','SW-UTIL-02','SW-LAB-03'][i]));
   const a={...parsed,id:crypto.randomUUID(),clientId:client.id,environmentId:e.id,filename:'demonstracao.cfg',created:new Date(Date.now()-i*86400000).toISOString(),cycle:cycle(),status:i===1?'Liberado':'Em revisão',reviewMinutes:i===1?55:20,hash:'sintetico',demo:true};
   if(i===1){a.releasedAt=new Date().toISOString();a.releasedBy=actor;a.findings.forEach(f=>{f.status='Confirmado';f.note='Confirmado exclusivamente para demonstrar o fluxo com dados sintéticos.';f.reviewedBy=actor;f.reviewedAt=new Date().toISOString();});}
   s.analyses.push(a);
  }audit(s,actor,'Demonstração carregada','Dados sintéticos, sem conexão com equipamentos.');
 }else if(op==='clearDemo'){
  const ids=new Set(s.clients.filter(c=>c.demo).map(c=>c.id));s.clients=s.clients.filter(c=>!ids.has(c.id));s.environments=s.environments.filter(e=>!ids.has(e.clientId));s.analyses=s.analyses.filter(a=>!ids.has(a.clientId));audit(s,actor,'Demonstração removida','Registros reais preservados.');
 }else throw Error('Operação não reconhecida.');
 return {state:s,resultId};
}
