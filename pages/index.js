// EDITE AQUI: número do WhatsApp (55 + DDD + número) e os produtos
var WHATS="5511994650303";
var $=function(i){return document.getElementById(i)};
var heroIndex=0;
function showHero(index,direction){
  heroIndex=(index+P.length)%P.length;
  $("hero-one").src=P[heroIndex].img;
  $("hero-two").src=P[(heroIndex+2)%P.length].img;
  var panels=document.querySelector(".hero-panels");
  panels.classList.remove("swap","swap-prev","swap-next");
  void panels.offsetWidth;
  panels.classList.add("swap",direction==="prev"?"swap-prev":"swap-next");
}
showHero(0,"next");
$("category-one").src=P[0].img;
$("category-two").src=P[2].img;
$("category-three").src=P[4].img;
var heroTimer=setInterval(function(){showHero(heroIndex+1,"next")},6000);
$("hero-prev").onclick=function(){showHero(heroIndex-1,"prev")};
$("hero-next").onclick=function(){showHero(heroIndex+1,"next")};
document.querySelector(".hero-stage").addEventListener("mouseenter",function(){clearInterval(heroTimer)});
document.querySelector(".hero-stage").addEventListener("mouseleave",function(){heroTimer=setInterval(function(){showHero(heroIndex+1,"next")},6000)});
var brl=function(cents){return "R$ "+(cents/100).toFixed(2).replace(".",",")};

async function passwordHash(password){
  if(!window.crypto||!crypto.subtle)throw new Error("Web Crypto não está disponível nesta conexão.");
  var bytes=new TextEncoder().encode(password);
  var digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest)).map(function(b){return b.toString(16).padStart(2,"0")}).join("");
}
function loadUsers(){
  try{
    var users=JSON.parse(localStorage.getItem("duca-users")||"[]");
    return Array.isArray(users)?users:[];
  }catch(error){return []}
}
function loadSession(){
  try{return JSON.parse(localStorage.getItem("duca-session")||"null")}catch(error){return null}
}
function currentUser(){
  var session=loadSession();
  if(!session||typeof session.email!=="string")return null;
  return loadUsers().find(function(item){
    return item&&item.email===session.email&&typeof item.passwordHash==="string";
  })||null;
}
function openAuth(){
  $("auth-modal").classList.add("on");
  $("auth-modal").setAttribute("aria-hidden","false");
  $("auth-note").textContent="";
  $("auth-close").focus();
}
function closeAuth(){
  $("auth-modal").classList.remove("on");
  $("auth-modal").setAttribute("aria-hidden","true");
}
function setAuthTab(name){
  document.querySelectorAll(".auth-tab").forEach(function(tab){tab.classList.toggle("active",tab.dataset.authTab===name)});
  $("login-pane").classList.toggle("active",name==="login");
  $("register-pane").classList.toggle("active",name==="register");
  $("auth-note").textContent="";
}
function updateAccount(){
  var user=currentUser();
  if(user){
    var firstName=user.name.trim().split(/\s+/)[0];
    $("account-open").textContent=firstName;
    $("auth-forms").style.display="none";
    $("logged-card").style.display="block";
    $("logged-info").textContent="Olá, "+user.name+". Você está conectado como "+user.email+".";
  }else{
    $("account-open").textContent="Entrar";
    $("auth-forms").style.display="block";
    $("logged-card").style.display="none";
  }
}
function continuePendingAdd(){
  var pending;
  try{
    var saved=sessionStorage.getItem("duca-pending-add");
    if(!saved)return;
    pending=JSON.parse(saved);
  }catch(error){
    console.error("Não foi possível recuperar o produto selecionado antes do login.",error);
    window.alert("Não foi possível recuperar o produto selecionado. Volte ao catálogo para tentar novamente.");
    return;
  }
  var product=pending&&typeof pending==="object"&&!Array.isArray(pending)
    ?P.find(function(item){return item.id===Number(pending.id)})
    :null;
  if(!product||product.s.indexOf(pending.size)===-1||!Number.isSafeInteger(pending.quantity)||pending.quantity<1){
    console.error("O produto aguardando login contém dados inválidos.");
    try{sessionStorage.removeItem("duca-pending-add")}catch(error){
      console.error("Não foi possível limpar os dados inválidos do produto.",error);
    }
    window.alert("Não foi possível recuperar o produto selecionado. Volte ao catálogo para tentar novamente.");
    return;
  }
  try{sessionStorage.removeItem("duca-pending-add")}catch(error){
    console.error("Não foi possível limpar o produto que será adicionado.",error);
    window.alert("Não foi possível continuar a compra. Tente novamente.");
    return;
  }
  window.location.href="produto.html?id="+product.id+"&size="+encodeURIComponent(pending.size)+
    "&quantity="+pending.quantity+"&add=1";
}
function requestLoginForAdd(id,size,quantity){
  try{
    sessionStorage.setItem("duca-pending-add",JSON.stringify({id:id,size:size,quantity:quantity}));
  }catch(error){
    console.error("Não foi possível guardar a alteração enquanto o cliente faz login.",error);
    setAuthTab("login");
    openAuth();
    $("auth-note").textContent="Não foi possível continuar a alteração. Faça login e tente novamente.";
    return;
  }
  setAuthTab("login");
  openAuth();
  $("auth-note").textContent="Faça login para adicionar este produto ao carrinho.";
}
function loadCart(){
  try{
    var saved=JSON.parse(localStorage.getItem("duca-cart")||"[]");
    if(!Array.isArray(saved))return [];
    return saved.reduce(function(items,item){
      var product=P.filter(function(p){return p.id===item.id})[0];
      if(product&&product.s.indexOf(item.s)!==-1&&Number.isInteger(item.q)&&item.q>0){
        items.push({id:product.id,n:product.n,s:item.s,q:item.q});
      }
      return items;
    },[]);
  }catch(error){
    console.error("Não foi possível carregar o carrinho salvo.",error);
    return [];
  }
}
function saveCart(){
  try{localStorage.setItem("duca-cart",JSON.stringify(cart))}
  catch(error){console.error("Não foi possível salvar o carrinho.",error)}
}
var cart=loadCart(),cat="Todos";
var tee='<svg viewBox="0 0 100 90" fill="currentColor" aria-hidden="true"><path d="M33 4 12 14 2 36l16 7 6-9v52h52V34l6 9 16-7-10-22L67 4c-3 8-9 12-17 12S36 12 33 4z"/></svg>';
function chips(){
  var cs=["Todos"].concat(P.map(function(x){return x.c}).filter(function(v,i,a){return a.indexOf(v)===i}));
  $("chips").innerHTML=cs.length<3?"":cs.map(function(c){return '<button class="chip" aria-pressed="'+(c===cat)+'" data-c="'+c+'">'+c+'</button>'}).join("");
}
function grid(){
  $("grid").innerHTML=P.filter(function(x){return cat==="Todos"||x.c===cat}).map(function(x){
    return '<article class="card"><div class="ph"><img src="'+x.img+'" alt="'+x.n+'" loading="lazy" data-view="'+x.id+'">'+(x.t?'<span class="tag">'+x.t+'</span>':'')+'</div>'+'<h3>'+x.n+'</h3><div class="price">'+brl(x.price)+'</div>'+'<select id="s'+x.id+'" aria-label="Tamanho">'+x.s.map(function(o){return '<option>'+o+'</option>'}).join('')+'</select>'+
    '<button class="btn dark" data-a="'+x.id+'">Ver detalhes</button></article>';
  }).join("");
}
var lastAdd=-1,enter=false,pop=-1;
function draw(){
  var q=0;
  $("items").innerHTML=cart.length?cart.map(function(l,i){
    q+=l.q;
    var product=P.filter(function(p){return p.id===l.id})[0];
    var c="it"+(enter?" in":"")+(enter&&i===lastAdd?" fresh":"");
    return '<div class="'+c+'" style="animation-delay:'+(enter?i*70:0)+'ms"><div><b>'+l.n+'</b><small>'+l.s+' · '+brl(product.price*l.q)+'</small><div class="q"><button data-m="'+i+'" aria-label="Diminuir">−</button><span class="qn'+(pop===i?' pop':'')+'">'+l.q+'</span><button data-p="'+i+'" aria-label="Aumentar">+</button></div></div></div>';
  }).join(""):'<p class="empty">Seu carrinho está vazio. Escolha uma peça no catálogo.</p>';
  $("n").textContent=q;
  enter=false;pop=-1;
}
function drawer(on){
  if(on){enter=true;draw()}else{lastAdd=-1}
  $("dr").classList.toggle("on",on);$("ov").classList.toggle("on",on);$("dr").setAttribute("aria-hidden",!on)
}
function replay(el,className){
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  el.addEventListener("animationend",function(){el.classList.remove(className)},{once:true});
}
function bump(){replay($("open"),"popped");replay($("n"),"bump")}
function fly(img){
  if(!img||window.matchMedia("(prefers-reduced-motion: reduce)").matches){bump();return}
  var a=img.getBoundingClientRect(),b=$("open").getBoundingClientRect();
  var c=img.cloneNode();c.removeAttribute("loading");c.className="fly";
  c.style.left=a.left+"px";c.style.top=a.top+"px";c.style.width=a.width+"px";c.style.height=a.height+"px";
  document.body.appendChild(c);
  var dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
  var an=c.animate([
    {transform:"translate(0,0) scale(1)",opacity:1},
    {transform:"translate("+dx*.55+"px,"+(dy*.55-50)+"px) scale(.3)",opacity:.95,offset:.55},
    {transform:"translate("+dx+"px,"+dy+"px) scale(.03)",opacity:.25}
  ],{duration:700,easing:"cubic-bezier(.45,0,.25,1)"});
  an.onfinish=function(){c.remove();bump()};
}
function addFx(btn){
  replay(btn,"added");
  if(!btn.dataset.l)btn.dataset.l=btn.textContent;
  btn.textContent="Adicionado ✓";btn.classList.add("done");
  clearTimeout(btn._t);
  btn._t=setTimeout(function(){btn.textContent=btn.dataset.l;btn.classList.remove("done")},1300);
  fly(btn.closest(".card").querySelector(".ph img"));
}
function openProductModal(id){
  var product=P.filter(function(p){return p.id==id})[0];
  if(!product)return;
  $("product-modal-image").src=product.img;
  $("product-modal-image").alt=product.n;
  $("product-modal").classList.add("on");
  $("product-modal").setAttribute("aria-hidden","false");
  $("product-modal-close").focus();
}
function closeProductModal(){
  $("product-modal").classList.remove("on");
  $("product-modal").setAttribute("aria-hidden","true");
}
$("product-modal-close").onclick=closeProductModal;
$("product-modal").onclick=function(e){if(e.target===this)closeProductModal()};
$("account-open").onclick=openAuth;
$("auth-close").onclick=closeAuth;
$("auth-modal").onclick=function(e){if(e.target===this)closeAuth()};
document.querySelectorAll(".auth-tab").forEach(function(tab){
  tab.onclick=function(){setAuthTab(tab.dataset.authTab)};
});
$("register-pane").addEventListener("submit",async function(e){
  e.preventDefault();
  var name=$("register-name").value.trim();
  var email=$("register-email").value.trim().toLowerCase();
  var password=$("register-password").value;
  if(name.length<2){$("auth-note").textContent="Informe seu nome completo.";return}
  var users=loadUsers();
  if(users.some(function(user){return user.email===email})){
    $("auth-note").textContent="Já existe uma conta com este e-mail.";
    return;
  }
  var hash;
  try{hash=await passwordHash(password)}catch(error){
    console.error("Não foi possível proteger a senha nesta conexão.",error);
    $("auth-note").textContent="Não foi possível usar a conta nesta conexão. Tente novamente mais tarde.";
    return;
  }
  users.push({name:name,email:email,passwordHash:hash});
  localStorage.setItem("duca-users",JSON.stringify(users));
  localStorage.setItem("duca-session",JSON.stringify({email:email}));
  $("auth-note").textContent="";
  this.reset();
  updateAccount();
  closeAuth();
  continuePendingAdd();
});
$("login-pane").addEventListener("submit",async function(e){
  e.preventDefault();
  var email=$("login-email").value.trim().toLowerCase();
  var password=$("login-password").value;
  var hash;
  try{hash=await passwordHash(password)}catch(error){
    console.error("Não foi possível verificar a senha nesta conexão.",error);
    $("auth-note").textContent="Não foi possível usar a conta nesta conexão. Tente novamente mais tarde.";
    return;
  }
  var users=loadUsers();
  var user=users.find(function(item){return item.email===email&&item.passwordHash===hash});
  if(!user){
    $("auth-note").textContent="E-mail ou senha incorretos.";
    return;
  }
  localStorage.setItem("duca-session",JSON.stringify({email:email}));
  this.reset();
  $("auth-note").textContent="";
  updateAccount();
  closeAuth();
  continuePendingAdd();
});
$("logout").onclick=function(){
  localStorage.removeItem("duca-session");
  updateAccount();
};
document.addEventListener("click",function(e){
  var t=e.target;
  if(t.dataset.view){openProductModal(t.dataset.view)}
  if(t.dataset.c){cat=t.dataset.c;chips();grid()}
  if(t.dataset.a){
    var product=P.filter(function(p){return p.id===Number(t.dataset.a)})[0];
    if(product){
      var selectedSize=$("s"+product.id).value;
      window.location.href="produto.html?id="+product.id+"&size="+encodeURIComponent(selectedSize);
    }
  }
  if(t.dataset.p){
    var cartIndex=Number(t.dataset.p),item=cart[cartIndex];
    if(item&&!currentUser()){
      requestLoginForAdd(item.id,item.s,1);
      return;
    }
    if(item){item.q++;pop=cartIndex;saveCart();draw()}
  }
  if(t.dataset.m){var l=cart[t.dataset.m];l.q--;if(l.q<1)cart.splice(t.dataset.m,1);else pop=+t.dataset.m;saveCart();draw()}
});
document.addEventListener("change",function(e){
  if(e.target.matches(".card select")){replay(e.target,"size-selected");var nb=e.target.parentNode.querySelector(".btn");if(nb)replay(nb,"nudge")}
});
$("open").onclick=function(){replay($("open"),"popped");drawer(true)};
$("close").onclick=$("ov").onclick=function(){drawer(false)};
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){
    closeProductModal();
    closeAuth();
    drawer(false);
  }
});
$("send").onclick=function(){
  if(!cart.length){return}
  window.location.href="carrinho.html";
};
chips();grid();draw();updateAccount();
if(new URLSearchParams(window.location.search).get("login")==="1"){
  if(currentUser())continuePendingAdd();
  else{setAuthTab("login");openAuth()}
}
