import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze,sanitize,SAMPLE,RULES} from '../lib/analyzer.mjs';
import {empty,mutate,released,usage} from '../lib/workspace.mjs';
const base='version 15.2\nhostname SW-TEST\ninterface GigabitEthernet1/0/1\n description Test\n';
const state=(text,id)=>analyze(text).checks.find(c=>c.id===id).state;
const cases=[
 ['NET001','line vty 0 4\n transport input telnet','risk'],['NET001','line vty 0 4\n transport input ssh','ok'],
 ['NET002','ip http server','risk'],['NET002','no ip http server','ok'],
 ['NET003','ip ssh version 1','risk'],['NET003','ip ssh version 2','ok'],['NET003','','unknown'],
 ['NET004','ntp server 192.0.2.2','ok'],['NET004','','unknown'],
 ['NET005','logging host 192.0.2.3','ok'],['NET006','aaa new-model','ok'],
 ['NET007','snmp-server community uniqueSecret RO','risk'],['NET008','snmp-server community uniqueSecret RW','risk'],
 ['NET009','line vty 0 4\n exec-timeout 0 0','risk'],['NET009','line vty 0 4\n exec-timeout 5 0','ok'],
 ['NET010','line vty 0 4\n access-class 10 in','ok'],['NET010','line vty 0 4','unknown'],
 ['NET011','','ok'],['NET012','interface Gi2\n switchport mode trunk\n switchport trunk allowed vlan all','unknown'],
 ['NET012','interface Gi2\n switchport mode trunk\n switchport trunk allowed vlan 10,20','ok'],
 ['NET013','interface Gi2\n switchport mode trunk\n switchport trunk native vlan 999','ok'],
 ['NET014','interface Gi2\n switchport mode trunk\n switchport nonegotiate','ok'],
 ['NET015','interface Gi2\n switchport mode access\n spanning-tree portfast\n spanning-tree bpduguard enable','ok'],
 ['NET016','interface Gi2\n switchport mode access\n storm-control broadcast level 1.0','ok'],
 ['NET017','udld aggressive\ninterface Gi2\n switchport mode trunk','ok'],
 ['NET018','service password-encryption','ok'],['NET019','banner motd ^Authorized only^','ok'],
 ['NET020','service timestamps log datetime msec','ok'],['NET021','login block-for 60 attempts 3 within 30','ok'],
 ['NET022','service finger','risk'],['NET023','service tcp-small-servers','risk'],
 ['NET024','interface Gi2\n switchport mode trunk\n spanning-tree portfast trunk','risk'],['NET024','','ok']
];
for(const [id,text,expected] of cases)test(`${id} ${expected}: ${text.split('\n').at(-1)||'absence'}`,()=>assert.equal(state(base+text,id),expected));
test('All 24 rules have fixtures and stable identifiers',()=>{assert.equal(new Set(cases.map(c=>c[0])).size,24);assert.equal(RULES.length,24);assert.ok(analyze(SAMPLE).findings.every(f=>/^NET\d{3}$/.test(f.ruleId)))});
test('Secrets are removed before findings and SNMP access stays detectable',()=>{const raw=base+'username admin secret 9 UNIQUE_SECRET\nenable secret 5 UNIQUE_ENABLE\nsnmp-server community UNIQUE_COMMUNITY RW\n';const {text,count}=sanitize(raw);assert.equal(count,3);assert.ok(!text.includes('UNIQUE_'));assert.ok(!JSON.stringify(analyze(raw)).includes('UNIQUE_'));assert.equal(state(raw,'NET008'),'risk')});
test('Reject unsupported, binary, key blocks and oversized uploads',()=>{for(const s of ['garbage',base+'\0',base+'-----BEGIN RSA PRIVATE KEY-----','a'.repeat(262145)])assert.throws(()=>analyze(s))});
test('Inventory extracts only structured fields and keeps no raw configuration',()=>{const a=analyze(SAMPLE);assert.equal(a.hostname,'SW-LAB-01');assert.equal(a.inventory.interfaces.length,3);assert.deepEqual(a.inventory.vlans,['10','20']);assert.equal(a.inventory.routes.length,1);assert.ok(!('raw' in a));assert.ok(!('content' in a))});
async function fixture(plan='basic'){const s=empty();await mutate(s,{op:'client',name:'Cliente Teste',plan},'tester');await mutate(s,{op:'environment',clientId:s.clients[0].id,name:'Fábrica'},'tester');return s;}
async function upload(s,content=SAMPLE){return mutate(s,{op:'upload',environmentId:s.environments[0].id,filename:'test.cfg',content,authorized:true},'tester');}
test('Review gates, audit, release and revocation',async()=>{const s=await fixture();await upload(s);const a=s.analyses[0];await assert.rejects(()=>mutate(s,{op:'release',analysisId:a.id,confirmed:true},'tester'),/Revise/);for(const f of a.findings)await mutate(s,{op:'review',analysisId:a.id,findingId:f.id,status:'Confirmado',note:'Validado em revisão de teste',severity:f.severity},'tester');await assert.rejects(()=>mutate(s,{op:'release',analysisId:a.id,confirmed:true},'tester'),/tempo/);await mutate(s,{op:'hours',analysisId:a.id,minutes:30},'tester');await mutate(s,{op:'release',analysisId:a.id,confirmed:true},'tester');assert.equal(released(s,s.clients[0].id).length,1);await mutate(s,{op:'review',analysisId:a.id,findingId:a.findings[0].id,status:'Descartado',note:'Descartado com evidência',severity:'Baixa'},'tester');assert.equal(released(s,s.clients[0].id).length,0);assert.ok(s.events.length>20)});
test('Duplicate cycle, environment quota and hours acceptance',async()=>{const s=await fixture();await upload(s);await assert.rejects(()=>upload(s),/já possui/);await assert.rejects(()=>mutate(s,{op:'environment',clientId:s.clients[0].id,name:'Outro'},'tester'),/apenas um/);await assert.rejects(()=>mutate(s,{op:'hours',analysisId:s.analyses[0].id,minutes:121},'tester'),/franquia/);await mutate(s,{op:'hours',analysisId:s.analyses[0].id,minutes:121,overageAccepted:true},'tester');assert.equal(usage(s,s.clients[0].id).minutes,121)});
test('Basic device quota is enforced server-side',async()=>{const s=await fixture();for(let i=0;i<10;i++)await upload(s,SAMPLE.replace('SW-LAB-01','SW-'+i));await assert.rejects(()=>upload(s,SAMPLE.replace('SW-LAB-01','SW-11')),/Franquia/)});
test('Avulso does not renew automatically next month',async()=>{const s=await fixture('single');await upload(s);s.analyses[0].cycle='2020-01';await assert.rejects(()=>upload(s),/já possui/);assert.equal(usage(s,s.clients[0].id).devices,1)});
test('Foreign IDs cannot mutate an owned workspace',async()=>{const s=await fixture();const other=await fixture();await upload(other);await assert.rejects(()=>mutate(s,{op:'review',analysisId:other.analyses[0].id,findingId:other.analyses[0].findings[0].id,status:'Confirmado',note:'Texto de teste',severity:'Alta'},'tester'),/não encontrada/);await assert.rejects(()=>mutate(s,{op:'upload',environmentId:other.environments[0].id,authorized:true,filename:'test.cfg',content:SAMPLE},'tester'),/não encontrado/)});
test('Demo cleanup preserves user records and requires explicit deletion',async()=>{const s=await fixture();await upload(s);const id=s.analyses[0].id;await mutate(s,{op:'demo'},'tester');assert.equal(s.clients.length,4);await mutate(s,{op:'clearDemo'},'tester');assert.equal(s.clients.length,1);assert.equal(s.analyses[0].id,id);await assert.rejects(()=>mutate(s,{op:'delete',analysisId:id},'tester'),/EXCLUIR/)});
test('Technical justification is optional for confirmation and dismissal',async()=>{const s=await fixture();await upload(s);const a=s.analyses[0];for(const status of ['Confirmado','Descartado']){for(const note of [undefined,'','   ','ok']){await mutate(s,{op:'review',analysisId:a.id,findingId:a.findings[0].id,status,note,severity:'Média'},'tester');assert.equal(a.findings[0].note,(note||'').trim());assert.equal(a.findings[0].status,status);assert.equal(a.findings[0].reviewedBy,'tester');}}assert.equal(a.status,'Em revisão');});
