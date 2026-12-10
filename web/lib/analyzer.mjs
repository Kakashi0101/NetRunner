// Cisco IOS/IOS-XE configuration checks. Absence is information to confirm, not proof of an operational failure.
export const SAMPLE = `version 15.2
hostname SW-LAB-01
service timestamps log datetime msec
ip routing
ip http server
ip ssh version 1
vlan 10
 name AUTOMACAO
vlan 20
 name SUPERVISAO
interface GigabitEthernet1/0/1
 description Uplink laboratorio
 switchport mode trunk
 switchport trunk allowed vlan all
interface GigabitEthernet1/0/2
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
interface Vlan10
 ip address 192.0.2.1 255.255.255.0
ip route 0.0.0.0 0.0.0.0 192.0.2.254
line vty 0 4
 exec-timeout 0 0
 transport input telnet ssh
end`;
export function sanitize(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>262144)throw Error('Cada arquivo deve ter até 256 KB.');
 if(raw.includes('\0')||raw.includes('\uFFFD'))throw Error('Use texto UTF-8, sem caracteres inválidos.');
 if(/-----BEGIN .*PRIVATE KEY-----|crypto pki certificate|private-key/i.test(raw))throw Error('Remova blocos de chaves e certificados antes do envio.');
 let count=0;
 const text=raw.split(/\r?\n/).map(line=>{
 const patterns=[/^(\s*snmp-server community\s+)\S+/i,/^(\s*(?:username\s+\S+\s+.*?|enable\s+)(?:password|secret)\s+(?:\d+\s+)?).+$/i,/^(\s*(?:password|secret|key-string|key|wpa-psk)\s+(?:\d+\s+)?).+$/i,/^(.*\b(?:password|secret|key)\s+(?:\d+\s+)?).+$/i];
 for(const re of patterns){if(re.test(line)){count++;return line.replace(re,'$1[REMOVIDO]');}}
 return line;
 }).join('\n');
 return {text,count};
}
export const RULES=[
 ['NET001','Telnet habilitado','Alta','Gerenciamento','Validar SSH e acesso alternativo antes de desabilitar Telnet.'],
 ['NET002','HTTP sem criptografia','Alta','Gerenciamento','Validar dependências e substituir HTTP por HTTPS ou desabilitá-lo.'],
 ['NET003','Versão de SSH','Alta','Gerenciamento','Confirmar suporte e utilizar SSH versão 2.'],
 ['NET004','Sincronização de horário','Média','Observabilidade','Confirmar servidores NTP autorizados e sincronismo.'],
 ['NET005','Registro remoto de eventos','Média','Observabilidade','Confirmar encaminhamento de logs para servidor autorizado.'],
 ['NET006','Autenticação AAA','Média','Acesso','Validar AAA e acesso de contingência antes de alterar autenticação.'],
 ['NET007','SNMP por comunidade','Média','Gerenciamento','Avaliar migração para SNMPv3 conforme suporte dos dispositivos.'],
 ['NET008','Escrita por SNMP','Alta','Gerenciamento','Revisar a necessidade de escrita e restringir o acesso.'],
 ['NET009','Expiração de sessão VTY','Média','Acesso','Definir expiração de sessão aprovada pelo responsável.'],
 ['NET010','Restrição de acesso VTY','Média','Acesso','Validar uma ACL de gerenciamento sem bloquear o acesso autorizado.'],
 ['NET011','Identificação de interfaces','Baixa','Documentação','Identificar finalidade e destino das interfaces.'],
 ['NET012','Lista de VLANs em trunks','Média','Segmentação','Definir VLANs necessárias após conferir todos os fluxos OT.'],
 ['NET013','VLAN nativa em trunks','Média','Segmentação','Conferir VLAN nativa em ambas as pontas antes de qualquer mudança.'],
 ['NET014','Negociação DTP','Baixa','Segmentação','Avaliar nonegotiate nos trunks estáticos compatíveis.'],
 ['NET015','BPDU Guard em portas de borda','Média','Camada 2','Confirmar que a porta é de borda antes de habilitar BPDU Guard.'],
 ['NET016','Storm-control em portas de acesso','Média','Camada 2','Medir tráfego e definir limites compatíveis com a comunicação industrial.'],
 ['NET017','Proteção de enlaces UDLD','Baixa','Camada 2','Avaliar UDLD somente nos enlaces e plataformas compatíveis.'],
 ['NET018','Proteção de senhas em configuração','Baixa','Acesso','Revisar armazenamento de senhas. Ofuscação tipo 7 não é proteção forte.'],
 ['NET019','Aviso de acesso','Baixa','Acesso','Definir banner conforme a política de acesso.'],
 ['NET020','Data e hora nos logs','Baixa','Observabilidade','Habilitar timestamps de logs compatíveis com a coleta central.'],
 ['NET021','Bloqueio de tentativas de login','Média','Acesso','Avaliar controle de tentativas e procedimento de recuperação.'],
 ['NET022','Serviço Finger','Média','Gerenciamento','Confirmar necessidade e desabilitar Finger quando dispensável.'],
 ['NET023','Serviços TCP/UDP pequenos','Média','Gerenciamento','Desabilitar serviços pequenos se não houver dependência autorizada.'],
 ['NET024','PortFast em trunk','Alta','Camada 2','Confirmar finalidade do enlace. PortFast trunk exige contexto de borda.']
].map(([id,title,severity,category,recommendation])=>({id,title,severity,category,recommendation}));
export function analyze(raw){
 const {text,count}=sanitize(raw);const lines=text.split('\n');
 const hostname=text.match(/^hostname\s+(\S+)/m)?.[1];
 if(!hostname||!/^version\s+\d/m.test(text)||!/^interface\s+\S+/m.test(text))throw Error('Formato não reconhecido. Envie uma configuração Cisco IOS/IOS-XE com hostname, version e interface.');
 const interfaces=[];let current;
 for(let i=0;i<lines.length;i++){const l=lines[i];if(/^interface\s+/.test(l)){current={name:l.slice(10).trim(),lines:[],line:i+1};interfaces.push(current);}else if(current&&/^\s+\S/.test(l))current.lines.push(l.trim());else if(l.trim()&&!l.startsWith('!'))current=null;}
 const trunks=interfaces.filter(i=>i.lines.includes('switchport mode trunk'));
 const access=interfaces.filter(i=>i.lines.includes('switchport mode access')&&!i.lines.includes('shutdown'));
 const edge=interfaces.filter(i=>i.lines.some(l=>/^spanning-tree portfast(?:$| edge$)/.test(l)));
 const has=re=>re.test(text);const any=(arr,fn)=>arr.filter(fn);const check=[];
 function emit(index,state,evidence){const r=RULES[index-1];check.push({...r,state,evidence:evidence||'Comando não localizado no trecho enviado. Confirmar configuração completa.',applicability:state==='na'?'Não aplicável ao trecho':'Configuração estática'});}
 function risky(n,re){const m=lines.findIndex(l=>re.test(l));emit(n,m>=0?'risk':'ok',m>=0?`Linha ${m+1}: ${lines[m].trim()}`:'Padrão de risco não encontrado no trecho.');}
 function presence(n,re){emit(n,has(re)?'ok':'unknown',has(re)?lines.find(l=>re.test(l))?.trim():undefined);}
 function ints(n,arr,predicate){if(!arr.length)return emit(n,'na','Nenhuma interface aplicável identificada.');const bad=any(arr,predicate);emit(n,bad.length?'unknown':'ok',bad.length?bad.map(i=>`Interface ${i.name} (linha ${i.line})`).join('; '):'Comandos previstos presentes nas interfaces aplicáveis.');}
 risky(1,/^\s*transport input\s+.*(?:telnet|\ball\b)/);risky(2,/^ip http server\s*$/);
 emit(3,has(/^ip ssh version 2\s*$/m)?'ok':has(/^ip ssh version 1\s*$/m)?'risk':'unknown',text.match(/^ip ssh version .*$/m)?.[0]);
 presence(4,/^ntp (?:server|peer)\s+/m);presence(5,/^logging (?:host\s+)?(?:\d|[A-Za-z][\w.-]*\.)/m);presence(6,/^aaa new-model\s*$/m);
 risky(7,/^snmp-server community /);risky(8,/^snmp-server community .*\bRW\b/i);
 const vty=text.split(/(?=^line )/m).filter(b=>/^line vty/.test(b));
 emit(9,!vty.length?'unknown':vty.some(b=>/^\s*exec-timeout 0(?: 0)?\s*$/m.test(b))?'risk':vty.every(b=>/^\s*exec-timeout (?!0\s+0)\d+/m.test(b))?'ok':'unknown','Blocos VTY: '+vty.length+'. Verificação de expiração configurada.');
 emit(10,!vty.length?'unknown':vty.every(b=>/^\s*access-class .+ in\s*$/m.test(b))?'ok':'unknown','Verificação de access-class de entrada nos blocos VTY.');
 ints(11,interfaces,i=>!i.lines.some(l=>l.startsWith('description ')));
 ints(12,trunks,i=>!i.lines.some(l=>/^switchport trunk allowed vlan (?!all\b).+/.test(l)));
 ints(13,trunks,i=>!i.lines.some(l=>l.startsWith('switchport trunk native vlan ')));
 ints(14,trunks,i=>!i.lines.includes('switchport nonegotiate'));
 ints(15,edge,i=>!has(/^spanning-tree portfast (?:edge )?bpduguard default$/m)&&!i.lines.includes('spanning-tree bpduguard enable'));
 ints(16,access,i=>!i.lines.some(l=>l.startsWith('storm-control ')));
 ints(17,trunks,i=>!has(/^udld (?:enable|aggressive)$/m)&&!i.lines.some(l=>/^udld port/.test(l)));
 presence(18,/^service password-encryption\s*$/m);presence(19,/^banner (?:login|motd)\s+/m);presence(20,/^service timestamps log datetime/m);presence(21,/^login block-for /m);
 risky(22,/^(?:ip finger|service finger)\s*$/);risky(23,/^service (?:tcp|udp)-small-servers\s*$/);
 const pf=trunks.filter(i=>i.lines.some(l=>/^spanning-tree portfast/.test(l)));emit(24,pf.length?'risk':'ok',pf.length?pf.map(i=>i.name+': PortFast em trunk').join('; '):'Nenhum trunk com PortFast identificado.');
 const findings=check.filter(c=>c.state==='risk'||c.state==='unknown').map(c=>({...c,ruleId:c.id,id:crypto.randomUUID(),status:'Pendente',note:'',actionStatus:'Aberta'}));
 return {hostname,version:text.match(/^version\s+(.*)$/m)?.[1]||'',redacted:count,checks:check,findings,inventory:{interfaces:interfaces.map(i=>({name:i.name,description:i.lines.find(l=>l.startsWith('description '))?.slice(12)||'',mode:i.lines.includes('switchport mode trunk')?'Trunk':i.lines.includes('switchport mode access')?'Acesso':'L3 / não identificado',address:i.lines.find(l=>l.startsWith('ip address '))?.slice(11)||'',shutdown:i.lines.includes('shutdown')})),vlans:[...text.matchAll(/^vlan (.+)$/gm)].map(m=>m[1]),routes:lines.filter(l=>/^ip(?:v6)? route\s/.test(l)),svis:interfaces.filter(i=>i.name.startsWith('Vlan')).map(i=>i.name)}};
}
