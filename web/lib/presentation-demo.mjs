import {analyze} from './analyzer.mjs';
// Synthetic training cases. No device is connected and no production review is claimed.
export const PRESENTATION_CASES=[
 {key:'horizonte-pitch',name:'Horizonte Alimentos (fictícia)',sector:'Alimentos',environment:'Linha de envase',hostname:'SW-HORIZONTE-01',minutes:45,plan:'basic',snmp:false},
 {key:'aurora-pitch',name:'Aurora Metalúrgica (fictícia)',sector:'Metalurgia',environment:'Célula de usinagem',hostname:'SW-AURORA-02',minutes:60,plan:'pro',snmp:true}
];
export function presentationConfig(c){return `version 15.2
hostname ${c.hostname}
no service password-encryption
service timestamps log datetime msec
aaa new-model
ntp server 192.0.2.10
logging host 192.0.2.11
login block-for 60 attempts 3 within 30
banner motd ^AMBIENTE FICTICIO PARA APRESENTACAO^
ip http server
ip ssh version 1
${c.snmp?'snmp-server community COMUNIDADE_SINTETICA RW':'no snmp-server'}
udld aggressive
vlan 10
 name AUTOMACAO
vlan 20
 name SUPERVISAO
interface GigabitEthernet1/0/1
 description Uplink entre switches - cenario ficticio
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 switchport trunk native vlan 999
 switchport nonegotiate
 spanning-tree portfast trunk
interface GigabitEthernet1/0/2
 description Porta de borda para IHM - cenario ficticio
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard disable
 storm-control broadcast level 1.00
interface Vlan10
 description Gerenciamento ficticio
 ip address ${c.snmp?'198.51.100.2':'192.0.2.2'} 255.255.255.0
line vty 0 4
 exec-timeout 5 0
 access-class 10 in
 transport input telnet ssh
end`}
export function seedPresentationDemo(s){
 if(s.presentationDemoVersion===1)return false;
 // Preserve real records and old demos. Each case gets a distinct stable marker.
 for(const c of PRESENTATION_CASES){
  if(s.clients.some(x=>x.presentationCase===c.key))continue;
  const at=new Date().toISOString(),clientId=crypto.randomUUID(),environmentId=crypto.randomUUID();
  s.clients.push({id:clientId,name:c.name,sector:c.sector,plan:c.plan,email:'',portalEnabled:false,demo:true,presentationCase:c.key,created:at});
  s.environments.push({id:environmentId,clientId,name:c.environment,description:'Empresa e topologia inteiramente fictícias para apresentação acadêmica.'});
  const parsed=analyze(presentationConfig(c));
  const notes={NET001:'SIMULAÇÃO: o bloco VTY permite Telnet. Validar SSHv2 e acesso alternativo antes de retirar o protocolo sem criptografia.',NET002:'SIMULAÇÃO: ip http server habilita gerenciamento HTTP. Confirmar dependências antes de desabilitar ou migrar para HTTPS.',NET003:'SIMULAÇÃO: SSH versão 1 aparece explicitamente. Validar suporte, chaves e migração para SSHv2.',NET007:'SIMULAÇÃO: comunidade SNMP presente e mascarada. Avaliar SNMPv3 conforme suporte.',NET008:'SIMULAÇÃO: comunidade SNMP permite escrita RW. Validar necessidade e restringir permissões.',NET015:'SIMULAÇÃO: a porta de borda Gi1/0/2 contém bpduguard disable. O contexto fictício informa conexão a uma IHM. Avaliar BPDU Guard após confirmar a topologia. O analisador sinaliza ausência de proteção, não um evento de BPDU observado.',NET018:'SIMULAÇÃO: no service password-encryption aparece no arquivo. Revisar armazenamento de credenciais e usar segredos fortes compatíveis. Ofuscação tipo 7 não equivale a criptografia forte.',NET024:'SIMULAÇÃO: o uplink Gi1/0/1 liga switches e contém portfast trunk. Neste cenário isso é inadequado para o enlace entre switches. Revisar STP em janela autorizada. Não foi observado loop real.'};
  parsed.findings.forEach(f=>Object.assign(f,{status:'Confirmado',note:notes[f.ruleId]||'SIMULAÇÃO: validar o contexto antes de executar mudanças.',reviewedAt:at,reviewedBy:'Revisor simulado para apresentação'}));
  s.analyses.unshift({...parsed,id:crypto.randomUUID(),clientId,environmentId,filename:c.hostname.toLowerCase()+'.cfg',created:at,cycle:at.slice(0,7),status:'Liberado',reviewMinutes:c.minutes,hash:'configuracao-sintetica-de-apresentacao',demo:true,presentationCase:c.key,releasedAt:at,releasedBy:'Revisor simulado para apresentação',triage:null});
 }
 s.presentationDemoVersion=1;
 s.events.unshift({id:crypto.randomUUID(),at:new Date().toISOString(),actor:'Demonstração acadêmica',action:'Casos de apresentação preparados',detail:'Duas empresas fictícias, com análises e relatórios de validação simulada. Nenhum equipamento conectado.'});s.events=s.events.slice(0,500);
 return true;
}
