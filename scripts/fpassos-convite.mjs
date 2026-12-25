// Prévia web temporária. Não modifica o app, banco, main ou Cloudflare.
import http from 'node:http';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const PORT = 3033, TTL = 2 * 60 * 60 * 1000;
const GATE = '/__fpassos_convite', COOKIE = '__Host-fpassos-convite';
const FILE = fileURLToPath(import.meta.url);
const secret = () => randomBytes(18).toString('base64url');
const digest = s => createHash('sha256').update(String(s)).digest();
const equals = (a,b) => timingSafeEqual(digest(a),digest(b));
const cookieParts = req => (req.headers.cookie || '').split(';').map(x=>x.trim());
const validSession = (req, cfg) => cookieParts(req).some(x=>x.startsWith(COOKIE+'=') && equals(x.slice(COOKIE.length+1),cfg.session));
const page = (msg='') => '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FPassos Treino | Convite</title><style>body{background:#0b0d10;color:white;font:17px system-ui;max-width:420px;margin:12vh auto;padding:24px}h1{color:#ffc400}input,button{box-sizing:border-box;width:100%;padding:14px;margin:10px 0;font:inherit;border-radius:8px}button{background:#ffc400;color:#111;border:0;font-weight:bold}input{background:#161b21;border:1px solid #646a72;color:white}small{color:#aaa}</style><h1>FPassos Treino</h1><h2>Acesso de teste</h2><p>Digite a senha do convite enviada pelo Lincoln.</p><p>'+msg+'</p><form method="post" action="'+GATE+'"><label for="senha">Senha do convite</label><input id="senha" name="senha" type="password" required autocomplete="off" maxlength="64"><button>Entrar na prévia</button></form><small>Ambiente temporário. Use somente dados fictícios.</small></html>';
function reply(res,status,content,headers={}) {
  res.writeHead(status, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",...headers});
  res.end(content);
}
export function createGate(cfg,backend=3032) {
  let attempts=0, windowStart=0;
  const sockets=new Set();
  const server=http.createServer({maxHeaderSize:32768,requestTimeout:120000,headersTimeout:15000},async(req,res)=>{
    try {
      if(Date.now()>=cfg.expires) return reply(res,410,'Convite encerrado.');
      if(typeof req.url!=='string'||!req.url.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\')) return reply(res,400,'Endereço inválido.');
      let path;
      try {path=decodeURIComponent(new URL(req.url,cfg.origin).pathname).toLowerCase();} catch {return reply(res,400,'Endereço inválido.');}
      if(!['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'].includes(req.method)) return reply(res,405,'Método não permitido.');
      if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.headers.origin!==cfg.origin) return reply(res,403,'Origem não permitida.');
      // Convite por link opaco, sem digitar senha. Só GET, com expiração
      // idêntica à do convite e sem encaminhar a chave ao aplicativo.
      const prefix=GATE+'/';
      if(path.startsWith(prefix)){
        if(req.method!=='GET') return reply(res,405,'Método não permitido.');
        if(Date.now()-windowStart>60000){attempts=0;windowStart=Date.now();}
        if(++attempts>20) return reply(res,429,'Aguarde um minuto para tentar novamente.');
        const token=new URL(req.url,cfg.origin).pathname.slice(prefix.length);
        if(!cfg.invite||!/^[A-Za-z0-9_-]{24}$/.test(token)||!equals(token,cfg.invite)) return reply(res,401,page('Convite inválido.'));
        return reply(res,303,'',{'Location':'/login','Set-Cookie':COOKIE+'='+cfg.session+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+Math.max(1,Math.floor((cfg.expires-Date.now())/1000))});
      }
      if(path===GATE && req.method==='POST'){
        if(Date.now()-windowStart>60000){attempts=0;windowStart=Date.now();}
        if(++attempts>20) return reply(res,429,'Aguarde um minuto para tentar novamente.');
        if(!String(req.headers['content-type']).startsWith('application/x-www-form-urlencoded')) return reply(res,415,'Formato inválido.');
        let buf='', size=0;
        for await(const chunk of req){size+=chunk.length;if(size>1024){reply(res,413,'Pedido muito grande.');return;}buf+=chunk.toString();}
        if(!equals(new URLSearchParams(buf).get('senha')||'',cfg.password)) return reply(res,401,page('Senha incorreta.'));
        return reply(res,303,'',{'Location':'/login','Set-Cookie':COOKIE+'='+cfg.session+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+Math.max(1,Math.floor((cfg.expires-Date.now())/1000))});
      }
      if(!validSession(req,cfg)) return reply(res,401,page());
      // PWA/offline e integrações MCP ficam exclusivamente na prévia privada.
      if(path===GATE) return reply(res,303,'',{'Location':'/login'});
      if(path==='/sw.js'||path.startsWith('/mcp')||req.headers['service-worker']==='script'||req.headers['sec-fetch-dest']==='serviceworker') return reply(res,404,'Recurso não disponível no convite.');
      // Só encaminhar cabeçalhos necessários ao navegador/Next. Nunca aceitar
      // cabeçalhos internos de middleware, hosts ou proxy enviados pelo cliente.
      const allowed=new Set(['accept','accept-language','accept-encoding','content-type','content-length','user-agent','range','origin','referer','rsc','next-router-state-tree','next-router-prefetch','next-router-segment-prefetch','next-url','next-action','sec-fetch-site','sec-fetch-mode','sec-fetch-dest']);
      const headers={};
      for(const [k,v] of Object.entries(req.headers)) if(allowed.has(k)&&v!==undefined) headers[k]=v;
      if(headers.referer && String(headers.referer).includes(GATE)) delete headers.referer;
      const origin=new URL(cfg.origin);
      Object.assign(headers,{host:origin.host,'x-forwarded-host':origin.host,'x-forwarded-proto':'https','x-forwarded-port':'443'});
      headers.cookie=cookieParts(req).filter(x=>!x.startsWith(COOKIE+'=')).join('; ');
      const upstream=http.request({hostname:'127.0.0.1',port:backend,path:req.url,method:req.method,headers,timeout:120000},response=>{
        const out={...response.headers};
        const hop=['connection','keep-alive','transfer-encoding','upgrade','proxy-authenticate','proxy-authorization','trailer','te',...String(out.connection||'').split(',').map(x=>x.trim())];
        for(const k of hop) delete out[k];
        for(const k of ['age','etag','last-modified','expires','surrogate-control','cdn-cache-control','cloudflare-cdn-cache-control']) delete out[k];
        out['cache-control']='private, no-store';
        out['x-robots-tag']='noindex, nofollow';
        // Evita que um redirecionamento interno exponha outra porta.
        if(out.location && /^https?:\/\//i.test(out.location)){
          const u=new URL(out.location);
          if(u.host===origin.host||['127.0.0.1:'+backend,'localhost:'+backend].includes(u.host)) out.location=u.pathname+u.search+u.hash;
          else {response.resume();return reply(res,502,'Redirecionamento externo não permitido.');}
        }
        res.writeHead(response.statusCode||502,out); response.pipe(res);
        response.on('error',()=>res.destroy());
      });
      upstream.on('timeout',()=>upstream.destroy());
      upstream.on('error',()=>{if(!res.headersSent)reply(res,502,'Prévia indisponível.');else res.destroy();});
      res.on('close',()=>upstream.destroy());
      req.on('aborted',()=>upstream.destroy());
      req.pipe(upstream);
    }catch{if(!res.headersSent)reply(res,400,'Pedido inválido.');else res.destroy();}
  });
  server.on('connection',s=>{sockets.add(s);s.on('close',()=>sockets.delete(s));});
  server.on('connect',(_,s)=>s.destroy());
  server.on('upgrade',(_,s)=>s.destroy());
  const timer=setTimeout(()=>{server.close();for(const s of sockets)s.destroy();},Math.max(0,cfg.expires-Date.now()));
  timer.unref();server.on('close',()=>clearTimeout(timer));
  return server;
}
const fail=msg=>{console.error(msg);process.exit(1);};
function context(){
  const name=process.env.CODESPACE_NAME;
  if(process.env.CODESPACES!=='true'||process.env.GITHUB_REPOSITORY!=='lincolnmelo2010-ctrl/fpassos-treino-'||!name||!/^[a-z0-9-]+$/.test(name)||process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN!=='app.github.dev')fail('Use apenas o Codespace autorizado.');
  if(execFileSync('git',['branch','--show-current'],{encoding:'utf8'}).trim()!=='fpassos-treino-previa-privada')fail('Branch incorreta.');
  const dir=join(homedir(),'.local/share/fpassos-codespaces-preview',name,'convite');
  process.umask(0o077);mkdirSync(dir,{recursive:true,mode:0o700});
  return {dir,origin:'https://'+name+'-'+PORT+'.app.github.dev'};
}
async function cli(){
  const {dir,origin}=context(), config=join(dir,'config.json'), pidfile=join(dir,'pid');
  const read=()=>JSON.parse(readFileSync(config,'utf8'));
  const owned=()=>{
    try{
      const pid=Number(readFileSync(pidfile,'utf8'));
      if(!Number.isSafeInteger(pid)||pid<2)return null;
      const cmd=readFileSync('/proc/'+pid+'/cmdline','utf8').split('\0');
      return cmd[1]===FILE&&cmd[2]==='serve'&&readlinkSync('/proc/'+pid+'/cwd')===process.cwd()?pid:null;
    }catch{return null;}
  };
  const probe=async()=>{try{if(!owned())return false;const cfg=read();if(cfg.expires<=Date.now())return false;
    const a=await fetch('http://127.0.0.1:'+PORT+'/login',{signal:AbortSignal.timeout(3000),redirect:'manual'});
    if(a.status!==401||!(await a.text()).includes('Senha do convite'))return false;
    const b=await fetch('http://127.0.0.1:'+PORT+'/login',{headers:{cookie:COOKIE+'='+cfg.session},signal:AbortSignal.timeout(5000),redirect:'manual'});
    return b.status===200;
  }catch{return false;}};
  const action=process.argv[2]||'status';
  if(action==='serve'){
    const cfg=read();
    if(cfg.origin!==origin||cfg.expires<=Date.now()||cfg.expires>Date.now()+TTL||!cfg.password||!cfg.session)fail('Convite inválido.');
    const s=createGate(cfg);
    s.on('error',()=>fail('Não foi possível abrir a porta 3033.'));
    s.listen(PORT,'127.0.0.1');
    return;
  }
  if(action==='stop'){
    const pid=owned();if(pid)process.kill(pid,'SIGTERM');
    console.log('Convite interrompido. A porta 3032 e os dados foram preservados.');return;
  }
  if(action==='start'){
    if(owned()){if(!await probe())fail('Convite existente não saudável. Não será substituído.');}
    else{
      const health=await fetch('http://127.0.0.1:3032/api/health',{signal:AbortSignal.timeout(5000)});
      if(!health.ok||(await health.json()).status!=='ok')fail('Prévia original indisponível.');
      // Não substituir um serviço que já esteja usando a porta.
      await new Promise((ok,bad)=>{const s=http.createServer();s.once('error',bad);s.listen(PORT,'127.0.0.1',()=>s.close(ok));});
      const cfg={origin,password:secret(),session:secret(),invite:secret(),expires:Date.now()+TTL};
      writeFileSync(config,JSON.stringify(cfg),{mode:0o600});
      const child=spawn(process.execPath,[FILE,'serve'],{cwd:process.cwd(),detached:true,stdio:'ignore',env:process.env});
      if(!child.pid)fail('Falha ao iniciar acesso.');
      writeFileSync(pidfile,String(child.pid),{mode:0o600});child.unref();
      let ok=false;for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,500));if(await probe()){ok=true;break;}}
      if(!ok){if(owned()===child.pid)process.kill(child.pid,'SIGTERM');fail('Teste local falhou. Não publique a porta.');}
    }
    console.log('CONVITE PRONTO — teste local com e sem acesso aprovado.');
    console.log('Mantenha 3032 PRIVATE. Compartilhe apenas 3033 após confirmar a proteção externa.');
    console.log(origin+'/login');return;
  }
  if(action==='link'){
    if(!await probe())fail('Convite encerrado ou indisponível.');
    const cfg=read();
    if(!cfg.invite)fail('Reinicie apenas o convite para gerar o link direto.');
    const r=await fetch('http://127.0.0.1:'+PORT+GATE+'/'+cfg.invite,{signal:AbortSignal.timeout(5000),redirect:'manual'});
    if(r.status!==303||r.headers.get('location')!=='/login'||!(r.headers.get('set-cookie')||'').includes(COOKIE+'='+cfg.session))fail('Link direto não aprovado no teste local.');
    console.log('LINK DIRETO PARA FELIPE — não precisa digitar a senha do convite:');
    console.log(origin+GATE+'/'+cfg.invite);
    console.log('Validade restante: '+Math.ceil((cfg.expires-Date.now())/60000)+' minutos. Só compartilhe com quem deseja convidar.');
    return;
  }
  if(action==='status'||action==='senha'){
    if(!await probe())fail('Convite encerrado ou indisponível.');
    const cfg=read();
    console.log(origin+'/login');
    console.log('Validade restante: '+Math.ceil((cfg.expires-Date.now())/60000)+' minutos.');
    if(action==='senha') console.log('Senha do convite: '+cfg.password+'\nNão envie print desta senha; compartilhe somente com Felipe.');
    return;
  }
  fail('Use start, status, senha, link ou stop.');
}
if(process.argv[1]&&resolve(process.argv[1])===FILE)cli().catch(()=>fail('Falha ao executar convite. Nenhuma publicação automática foi realizada.'));
