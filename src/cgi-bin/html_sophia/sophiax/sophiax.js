// Sophia X — redesigned MitraStar console, running on the device.
// Terminal + device info are LIVE via CGIs; advanced links open the vendor pages.
"use strict";

var TERM_CGI = "/cgi-bin/sophiax_term.cgi";
var INFO_CGI = "/cgi-bin/sophiax_info.cgi";

var DEV = {
  model: "DSL-2401HN2-E1C", fw: "BR_SA_g003_114WUQ0b19",
  hw: "1.0", soc: "EcoNet EN7510", mac: "00:11:22:33:44:55",
  httpd: "mini_httpd"
};

function ic(p){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';}
var ICONS = {
  panel: ic('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'),
  mon:   ic('<path d="M3 3v18h18"/><path d="M7 14l3-4 3 3 5-7"/>'),
  maint: ic('<path d="M14 7a4 4 0 0 1-5 5L4 17l3 3 5-5a4 4 0 0 1 5-5l-3-3z"/>'),
  adv:   ic('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>'),
  term:  ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>')
};

var SECTIONS = [
  { g: "Visão geral" },
  { id: "panel", t: "Painel", ic: ICONS.panel },
  { id: "monitor", t: "Monitor do Sistema", ic: ICONS.mon },
  { g: "Avançado (liberado)" },
  { id: "advanced", t: "Configurador Avançado", ic: ICONS.adv },
  { id: "maint", t: "Manutenção", ic: ICONS.maint },
  { id: "terminal", t: "Terminal", ic: ICONS.term }
];

// Vendor advanced pages reachable directly (login_advance functions unlocked)
var ADV_LINKS = [
  { href: "/cgi-bin/login_advance.cgi", t: "Configurador Web (support)", d: "Interface avançada completa do fabricante" },
  { href: "/cgi-bin/html_sophia/device-management-utilities-internet.html", t: "Utilitários / Diagnóstico", d: "Ping, traceroute, DSL" },
  { href: "/cgi-bin/html_sophia/device-management-system-logs.asp", t: "Logs do Sistema", d: "Registro de eventos" },
  { href: "/cgi-bin/html_sophia/device-management-statistics.html", t: "Estatísticas", d: "Tráfego e interfaces" },
  { href: "/cgi-bin/html_sophia/settings-wan-mode.html", t: "Modo WAN", d: "Bridge / Router / PPPoE" },
  { href: "/cgi-bin/html_sophia/settings-firewall.html", t: "Firewall", d: "Filtros, DMZ, port forwarding" }
];

// ---- helpers ----
function el(id){return document.getElementById(id);}
function tile(label,val,sub,state){
  return '<div class="card tile"><div class="tl-ic">'+(state==="ok"?"✓":"●")+'</div>'+
    '<div class="tl-label">'+label+'</div><div class="tl-value" id="'+(state==="id"?val:"")+'">'+
    (state==="id"?"…":val)+'</div><div class="tl-sub">'+(sub||"")+'</div></div>';
}
function rowKV(k,v,mono,id){return '<div class="row"><span class="k">'+k+'</span><span class="v '+(mono?"mono":"")+'"'+(id?' id="'+id+'"':'')+'>'+v+'</span></div>';}

var VIEWS = {
  panel: function(){ return (
    '<div class="page-head"><h1>Painel</h1><p>Visão geral do '+DEV.model+' · firmware <span id="p-fw">'+DEV.fw+'</span></p></div>'+
    '<div class="grid tiles">'+
      '<div class="card tile"><div class="tl-ic">✓</div><div class="tl-label">Uptime</div><div class="tl-value" id="t-uptime">…</div><div class="tl-sub" id="t-load">carga —</div></div>'+
      '<div class="card tile"><div class="tl-ic">●</div><div class="tl-label">Memória livre</div><div class="tl-value" id="t-memfree">…</div><div class="tl-sub" id="t-memtot"></div></div>'+
      '<div class="card tile"><div class="tl-ic">●</div><div class="tl-label">IP WAN</div><div class="tl-value" id="t-wan" style="font-size:18px">…</div><div class="tl-sub">interface ppp</div></div>'+
      '<div class="card tile"><div class="tl-ic">✓</div><div class="tl-label">SoC</div><div class="tl-value" style="font-size:18px">EN7510</div><div class="tl-sub">MIPS BE</div></div>'+
    '</div>'+
    '<div class="grid c2" style="margin-top:16px">'+
      '<div class="card"><h3>Mapa de rede</h3><div class="netmap">'+
        '<div class="node"><div class="glyph">🌐</div><small>Internet</small></div><div class="wire"></div>'+
        '<div class="node"><div class="glyph router">📡</div><small>'+DEV.model+'</small></div><div class="wire"></div>'+
        '<div class="node"><div class="glyph">💻</div><small>LAN</small></div></div></div>'+
      '<div class="card"><h3>Informações do dispositivo <span class="tag live">ao vivo</span></h3>'+
        rowKV("Modelo",DEV.model)+rowKV("Firmware",DEV.fw,true,"i-fw")+rowKV("SoC",DEV.soc)+
        rowKV("MAC",DEV.mac,true,"i-mac")+rowKV("Kernel","…",true,"i-uname")+rowKV("Servidor web",DEV.httpd)+
      '</div>'+
    '</div>'); },

  monitor: function(){ return (
    '<div class="page-head"><h1>Monitor do Sistema</h1><p>Estado ao vivo lido do próprio roteador.</p></div>'+
    '<div class="grid c2">'+
      '<div class="card"><h3>Recursos <span class="tag live">ao vivo</span></h3>'+
        rowKV("Uptime","…",false,"m-uptime")+rowKV("Carga","…",false,"m-load")+
        rowKV("Memória livre","…",false,"m-memfree")+rowKV("Memória total","…",false,"m-memtot")+'</div>'+
      '<div class="card"><h3>Kernel / Sistema <span class="tag live">ao vivo</span></h3>'+
        '<div class="note" style="color:var(--muted)"><span id="m-uname">…</span></div>'+
        '<div class="form-actions" style="justify-content:flex-start;margin-top:14px">'+
          '<button class="btn sm" onclick="runInTerm(\'dmesg | tail -40\')">Ver dmesg</button>'+
          '<button class="btn sm" onclick="runInTerm(\'cat /proc/mtd\')">Partições MTD</button>'+
          '<button class="btn sm" onclick="runInTerm(\'ps\')">Processos</button></div></div>'+
    '</div>'); },

  advanced: function(){ return (
    '<div class="page-head"><h1>Configurador Avançado</h1><p>Funções do <code>login_advance.cgi</code> liberadas — acesso direto às páginas avançadas.</p></div>'+
    '<div class="card"><h3>Páginas avançadas</h3><div class="linkgrid">'+
      ADV_LINKS.map(function(l){return '<a class="linkcard" href="'+l.href+'"><b>'+l.t+'</b><span>'+l.d+'</span></a>';}).join("")+
    '</div><div class="note">Dica: o <b>Terminal</b> dá acesso root completo — mais poderoso que qualquer página.</div></div>'); },

  maint: function(){ return (
    '<div class="page-head"><h1>Manutenção</h1><p>Atualização, persistência e acesso.</p></div>'+
    '<div class="grid c2">'+
      '<div class="card"><h3>Atualização de Firmware</h3>'+rowKV("Versão atual",DEV.fw,true)+
        '<div class="form-actions"><a class="btn primary" href="/cgi-bin/firewareUpgrade.cgi">Abrir atualização</a></div></div>'+
      '<div class="card"><h3>Persistência (/app)</h3>'+
        '<p style="color:var(--muted);font-size:13px;margin:0 0 10px">Tudo em <code>/app</code> sobrevive a reboots. Coloque um <code>/app/autostart.sh</code> executável para rodar no boot.</p>'+
        '<div class="form-actions" style="justify-content:flex-start">'+
          '<button class="btn sm" onclick="runInTerm(\'ls -la /app\')">Ver /app</button>'+
          '<button class="btn sm" onclick="runInTerm(\'cat /app/autostart.sh 2>/dev/null || echo (sem autostart)\')">Ver autostart</button></div></div>'+
      '<div class="card"><h3>Acesso remoto</h3>'+
        rowKV("SSH (dropbear)","via usuário admin → /bin/sh")+
        '<div class="form-actions" style="justify-content:flex-start">'+
          '<button class="btn sm" onclick="runInTerm(\'netstat -ltn\')">Portas abertas</button></div></div>'+
      '<div class="card"><h3>Reiniciar</h3>'+
        '<p style="color:var(--muted);font-size:13px;margin:0 0 10px">Reinicia o roteador agora.</p>'+
        '<div class="form-actions" style="justify-content:flex-start"><button class="btn danger" id="m-reboot">Reiniciar roteador</button></div></div>'+
    '</div>'); },

  terminal: function(){ return (
    '<div class="page-head"><h1>Terminal</h1><p>Shell Linux (root) direto na interface web. <b style="color:var(--acc)">Ao vivo no roteador.</b></p></div>'+
    '<div class="term-wrap">'+
      '<div class="term-head"><span class="lamp r"></span><span class="lamp y"></span><span class="lamp g"></span>'+
        '<span class="ttl">root@sophia-x</span><span class="live"><i class="dot ok"></i> <span id="term-state">conectando…</span></span></div>'+
      '<div id="term"></div>'+
      '<form class="term-input" id="term-form" autocomplete="off"><span class="ps1" id="term-ps1">/ #</span>'+
        '<input id="term-cmd" spellcheck="false" placeholder="digite um comando…" autofocus></form>'+
    '</div>'+
    '<div class="note">⚠️ Executa como root no roteador. Comandos úteis: <b>ls, cat /proc/mtd, ifconfig, ps, tcapi show</b>. <b>clear</b> limpa.</div>'); }
};

// ---- CGI transport ----
function post(url, body){
  return fetch(url, { method:"POST", headers:{ "Content-Type":"text/plain" }, body:body });
}
function sxpw(){ try{ return sessionStorage.getItem("sxpw")||""; }catch(e){ return ""; } }
function setSxpw(v){ try{ sessionStorage.setItem("sxpw", v); }catch(e){} }

// ---- modal ----
function modal(html){ el("modal-box").innerHTML = html; el("modal").classList.add("on"); }
function closeModal(){ el("modal").classList.remove("on"); }

// ---- device info ----
function loadInfo(){
  fetch(INFO_CGI).then(function(r){return r.json();}).then(function(d){
    DEV.fw = d.fw||DEV.fw; DEV.mac = d.mac||DEV.mac;
    var set=function(id,v){var e=el(id); if(e)e.textContent=v;};
    set("chip-model", d.model||DEV.model);
    set("p-fw", d.fw); set("i-fw", d.fw); set("i-mac", d.mac); set("i-uname", d.uname);
    set("t-uptime", shortUptime(d.uptime)); set("t-load", "carga "+(d.load||"—"));
    set("t-memfree", kb(d.memfree_kb)); set("t-memtot", "de "+kb(d.memtotal_kb));
    set("t-wan", d.wan_ip||"—");
    set("m-uptime", d.uptime); set("m-load", d.load); set("m-memfree", kb(d.memfree_kb));
    set("m-memtot", kb(d.memtotal_kb)); set("m-uname", d.uname);
  }).catch(function(){});
}
function kb(v){ v=parseInt(v,10); if(!v) return "—"; return v>1024?(Math.round(v/1024)+" MB"):(v+" KB"); }
function shortUptime(u){ if(!u) return "—"; var m=/up\s+([^,]+(?:,\s*\d+:\d+)?)/.exec(u); return m?m[1].trim():u; }

// ---- nav ----
function buildNav(){
  var nav = el("nav");
  nav.innerHTML = SECTIONS.map(function(s){ return s.g
    ? '<div class="nav-group">'+s.g+'</div>'
    : '<div class="nav-item" data-id="'+s.id+'">'+s.ic+'<span>'+s.t+'</span></div>'; }).join("");
  var items = nav.querySelectorAll(".nav-item");
  for(var i=0;i<items.length;i++){ (function(el2){ el2.onclick=function(){ go(el2.getAttribute("data-id")); }; })(items[i]); }
}
function go(id){
  var items = document.querySelectorAll(".nav-item");
  for(var i=0;i<items.length;i++) items[i].classList.toggle("active", items[i].getAttribute("data-id")===id);
  var sec = null; for(var j=0;j<SECTIONS.length;j++) if(SECTIONS[j].id===id) sec=SECTIONS[j];
  el("crumb-section").textContent = sec?sec.t:"Painel";
  el("view").innerHTML = (VIEWS[id]||VIEWS.panel)();
  location.hash = id;
  if(id==="panel"||id==="monitor") loadInfo();
  if(id==="maint"){ var rb=el("m-reboot"); if(rb) rb.onclick=doReboot; }
  if(id==="terminal") initTerminal();
}

// ---- terminal ----
var termHistory=[], histIdx=-1, termBooted=false, termCwd="/";
function tprint(text,cls){
  var term=el("term"); if(!term) return;
  var span=document.createElement("span"); if(cls) span.className=cls;
  span.textContent=text; term.appendChild(span); term.scrollTop=term.scrollHeight;
}
function setPs1(){ var p=el("term-ps1"); if(p) p.textContent = termCwd+" #"; }

function initTerminal(){
  var term=el("term"), form=el("term-form"), cmd=el("term-cmd");
  setPs1();
  if(!termBooted){ tprint("Sophia X — terminal do DSL-2401HN2-E1C\n","ps1"); termBooted=true; }
  cmd.focus(); term.onclick=function(){ cmd.focus(); };
  form.onsubmit=function(e){ e.preventDefault(); var c=cmd.value; if(!c.trim()) return;
    termHistory.push(c); histIdx=termHistory.length;
    tprint(termCwd+" # ","ps1"); tprint(c+"\n","cmd"); cmd.value="";
    if(c.trim()==="clear"){ term.innerHTML=""; return; }
    sendCmd(c); };
  cmd.onkeydown=function(e){
    if(e.key==="ArrowUp"){ if(histIdx>0) cmd.value=termHistory[--histIdx]; e.preventDefault(); }
    else if(e.key==="ArrowDown"){ if(histIdx<termHistory.length-1) cmd.value=termHistory[++histIdx]; else { histIdx=termHistory.length; cmd.value=""; } e.preventDefault(); }
  };
  ensureAuth();
}

function setState(s){ var e=el("term-state"); if(e) e.textContent=s; }

function ensureAuth(){
  fetch(TERM_CGI+"?a=status").then(function(r){return r.text();}).then(function(t){
    t=(t||"").trim();
    if(t==="UNSET"){ setState("sem senha"); askCreatePw(); }
    else if(sxpw()){ setState("conectado"); }
    else { setState("bloqueado"); askLoginPw(); }
  }).catch(function(){ setState("erro"); tprint("Falha ao contatar o terminal CGI.\n","err"); });
}
function askCreatePw(){
  modal('<h3>Definir senha do terminal</h3><p>Primeiro uso: crie uma senha para proteger o acesso root via web.</p>'+
    '<input type="password" id="mpw" placeholder="nova senha" autofocus>'+
    '<div class="form-actions"><button class="btn primary" id="mok">Criar</button></div>');
  el("mok").onclick=function(){ var v=el("mpw").value; if(!v) return;
    post(TERM_CGI+"?a=init", v+"\n\n").then(function(r){return r.text();}).then(function(t){
      if((t||"").indexOf("OK")===0){ setSxpw(v); closeModal(); setState("conectado"); tprint("Senha definida. Terminal liberado.\n","ps1"); }
      else { alert("Falha: "+t); }
    }); };
  el("mpw").onkeydown=function(e){ if(e.key==="Enter") el("mok").click(); };
}
function askLoginPw(){
  modal('<h3>Senha do terminal</h3><p>Digite a senha para liberar o acesso root.</p>'+
    '<input type="password" id="mpw" placeholder="senha" autofocus>'+
    '<div class="form-actions"><button class="btn primary" id="mok">Entrar</button></div>');
  el("mok").onclick=function(){ var v=el("mpw").value; if(!v) return;
    // validate with a harmless command
    post(TERM_CGI+"?a=exec", v+"\n/\n:").then(function(r){return r.text();}).then(function(t){
      if(t.indexOf("AUTHFAIL")===0){ alert("Senha incorreta."); }
      else { setSxpw(v); closeModal(); setState("conectado"); tprint("Autenticado.\n","ps1"); }
    }); };
  el("mpw").onkeydown=function(e){ if(e.key==="Enter") el("mok").click(); };
}

function parseResp(t){
  var i=t.lastIndexOf("__SXEND__");
  if(i<0) return { out:t, rc:0, cwd:termCwd };
  var out=t.slice(0,i).replace(/\n$/,"");
  var tail=t.slice(i);
  var m=/__SXEND__(-?\d+)__([\s\S]*?)__\s*$/.exec(tail);
  return { out:out, rc:m?parseInt(m[1],10):0, cwd:m?m[2]:termCwd };
}
function sendCmd(c){
  var pw=sxpw();
  if(!pw){ ensureAuth(); return; }
  post(TERM_CGI+"?a=exec", pw+"\n"+termCwd+"\n"+c).then(function(r){return r.text();}).then(function(t){
    if(t.indexOf("AUTHFAIL")===0){ setSxpw(""); setState("bloqueado"); tprint("Sessão expirada.\n","err"); askLoginPw(); return; }
    if(t.indexOf("ERR ")===0){ tprint(t+"\n","err"); return; }
    var d=parseResp(t);
    if(d.out) tprint(d.out+"\n", d.rc?"err":"");
    if(d.cwd){ termCwd=d.cwd; setPs1(); }
  }).catch(function(){ tprint("Erro de conexão.\n","err"); });
}
// run a command from a button: jump to terminal and execute
function runInTerm(c){
  go("terminal");
  setTimeout(function(){
    if(!sxpw()){ toast("Abra o Terminal e autentique primeiro."); return; }
    tprint(termCwd+" # ","ps1"); tprint(c+"\n","cmd"); sendCmd(c);
  }, 60);
}

function doReboot(){
  if(!confirm("Reiniciar o roteador agora?")) return;
  if(!sxpw()){ toast("Abra o Terminal e autentique antes de reiniciar."); go("terminal"); return; }
  post(TERM_CGI+"?a=exec", sxpw()+"\n/\nreboot").then(function(){ toast("Comando de reinício enviado."); });
}

// ---- toast ----
var toastT;
function toast(msg){ var t=el("toast"); t.textContent=msg; t.style.opacity="1";
  clearTimeout(toastT); toastT=setTimeout(function(){ t.style.opacity="0"; },2600); }

// ---- boot ----
buildNav();
el("btn-reboot").onclick=doReboot;
go((location.hash||"#panel").slice(1));
loadInfo();
