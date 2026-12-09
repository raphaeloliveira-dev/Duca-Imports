// EDITE AQUI: número do WhatsApp (55 + DDD + número) e os produtos
var WHATS="5511979844547";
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
$("category-two").src=P[1].img;
$("category-three").src=P[2].img;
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
    $("account-open").textContent="Olá, "+firstName;
    $("auth-forms").style.display="none";
    $("logged-card").style.display="block";
    $("logged-info").textContent="Olá, "+user.name+". Você está conectado como "+user.email+"."+ (user.phone?" Telefone: "+user.phone+".":"");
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
var cart=loadCart(),cat="Todos",brand="Todas",searchTerm="";
var filterColors=[],filterSizes=[],filterBrands=[],filterPriceMin="",filterPriceMax="";
var tee='<svg viewBox="0 0 100 90" fill="currentColor" aria-hidden="true"><path d="M33 4 12 14 2 36l16 7 6-9v52h52V34l6 9 16-7-10-22L67 4c-3 8-9 12-17 12S36 12 33 4z"/></svg>';
function productVariants(item){
  return item.s.map(function(value){
    var match=value.match(/^(Preto|Azul|Branco|Cinza)\s+(.+)$/i);
    return {value:value,color:match?match[1]:null,size:match?match[2]:value};
  });
}
var quickProduct=null,quickSize="",quickColor=null,quickQuantity=1,quickBuyTrigger=null;
function facetOptions(items,getValues){
  var options=[];
  items.forEach(function(item){
    var values=getValues(item).filter(function(value,index,all){return value&&all.indexOf(value)===index});
    values.forEach(function(value){
      var option=options.filter(function(entry){return entry.value===value})[0];
      if(option)option.count++;
      else options.push({value:value,count:1});
    });
  });
  return options.sort(function(a,b){return a.value.localeCompare(b.value,"pt-BR")});
}
function filterGroup(title,key,options,selected){
  if(!options.length)return "";
  return '<fieldset class="filter-group"><legend>'+title+'</legend><div class="filter-options">'+options.map(function(option,index){
    var id="catalog-filter-"+key+"-"+index;
    var swatch=key==="color"?'<span class="filter-color-dot" data-color="'+option.value+'" aria-hidden="true"></span>':"";
    return '<label class="filter-option" for="'+id+'"><input id="'+id+'" type="checkbox" data-filter="'+key+'" value="'+option.value+'"'+(selected.indexOf(option.value)!==-1?" checked":"")+'><span class="filter-option-name">'+option.value+'</span><span class="filter-option-count">('+option.count+')</span>'+swatch+'</label>';
  }).join("")+'</div></fieldset>';
}
function renderCatalogFilters(){
  var active=cat==="Camisetas";
  $("catalog-filters").hidden=!active;
  $("catalog-results").classList.toggle("has-filters",active);
  if(!active)return;
  var products=P.filter(function(item){return item.c==="Camisetas"});
  var colors=facetOptions(products,function(item){
    return productVariants(item).map(function(variant){return variant.color});
  });
  var sizes=facetOptions(products,function(item){
    return productVariants(item).map(function(variant){return variant.size});
  });
  var brands=facetOptions(products,function(item){return [item.brand]});
  $("catalog-filter-options").innerHTML=
    filterGroup("Cor","color",colors,filterColors)+
    filterGroup("Tamanho","size",sizes,filterSizes)+
    filterGroup("Marca","brand",brands,filterBrands);
  $("filter-price-min").value=filterPriceMin;
  $("filter-price-max").value=filterPriceMax;
}
function checkedFilters(key){
  return Array.prototype.map.call(
    $("catalog-filter-options").querySelectorAll('input[data-filter="'+key+'"]:checked'),
    function(input){return input.value}
  );
}
function chips(){
  var cs=["Todos","Camisetas","Calças","Moletons"];
  $("chips").innerHTML=cs.map(function(c){return '<button class="chip" aria-pressed="'+(c===cat)+'" data-c="'+c+'">'+c+'</button>'}).join("");
  renderCatalogFilters();
}
function brands(){
  var options=P.map(function(item){return item.brand}).filter(function(value,index,all){return all.indexOf(value)===index}).sort();
  $("brand-buttons").innerHTML=options.map(function(value){
    return '<button class="brand-button" type="button" aria-pressed="'+(value===brand)+'" data-brand="'+value+'">'+value+'</button>';
  }).join("");
}
function updateBrandButtons(){
  $("brand-buttons").querySelectorAll(".brand-button").forEach(function(button){
    button.setAttribute("aria-pressed",button.dataset.brand===brand);
  });
}
function grid(){
  var products=P.filter(function(item){
    var matchesCategory=cat==="Todos"||item.c===cat;
    var matchesBrand=brand==="Todas"||item.brand===brand;
    var matchesSearch=(item.n+" "+item.brand+" "+item.c).toLowerCase().indexOf(searchTerm)!==-1;
    var variants=productVariants(item);
    var matchesColor=!filterColors.length||variants.some(function(variant){return filterColors.indexOf(variant.color)!==-1});
    var matchesSize=!filterSizes.length||variants.some(function(variant){return filterSizes.indexOf(variant.size)!==-1});
    var matchesFacetBrand=!filterBrands.length||filterBrands.indexOf(item.brand)!==-1;
    var minPrice=filterPriceMin===""?0:Math.round(Number(filterPriceMin)*100);
    var maxPrice=filterPriceMax===""?Infinity:Math.round(Number(filterPriceMax)*100);
    var matchesPrice=item.price>=minPrice&&item.price<=maxPrice;
    var matchesFacets=cat!=="Camisetas"||
      (matchesColor&&matchesSize&&matchesFacetBrand&&matchesPrice);
    return matchesCategory&&matchesBrand&&matchesSearch&&matchesFacets;
  });
  var categoryHeading=cat==="Todos"?
    (products.length&&products.every(function(item){return item.c==="Camisetas"})?"Camisetas":""):
    cat;
  $("grid").innerHTML=(categoryHeading?'<h3 class="catalog-category-heading">'+categoryHeading+'</h3>':"")+
    products.map(function(item){
      return '<article class="card product-card"><div class="ph product-card-media"><img src="'+item.img+'" alt="'+item.n+'" loading="lazy" data-view="'+item.id+'">'+(item.t?'<span class="tag">'+item.t+'</span>':'')+'</div>'+
        '<div class="product-card-info"><h3>'+item.n+'</h3><div class="product-card-price"><strong>'+brl(item.price)+'</strong><span>3x de '+brl(Math.round(item.price/3))+' sem juros</span></div>'+
        '<button class="btn dark product-card-buy" data-a="'+item.id+'">Comprar</button></div></article>';
    }).join("");
  $("catalog-empty").hidden=products.length>0;
}
var lastAdd=-1,enter=false,pop=-1;
function draw(){
  var q=0,subtotal=0;
  $("items").innerHTML=cart.length?cart.map(function(l,i){
    q+=l.q;
    var product=P.filter(function(p){return p.id===l.id})[0];
    subtotal+=product.price*l.q;
    var c="it"+(enter?" in":"")+(enter&&i===lastAdd?" fresh":"");
    return '<div class="'+c+'" style="animation-delay:'+(enter?i*70:0)+'ms"><div><b>'+l.n+'</b><small>'+l.s+' · '+brl(product.price*l.q)+'</small><div class="q"><button data-m="'+i+'" aria-label="Diminuir">−</button><span class="qn'+(pop===i?' pop':'')+'">'+l.q+'</span><button data-p="'+i+'" aria-label="Aumentar">+</button></div></div></div>';
  }).join(""):'<div class="cart-empty-state"><p>O carrinho está vazio.</p><a href="#catalogo" class="drawer-empty-link">Ver produtos</a></div>';
  $("n").textContent=q;
  $("drawer-item-count").textContent=q;
  $("cart-header-total").textContent=brl(subtotal);
  $("cart-subtotal").textContent=brl(subtotal);
  $("cart-total").textContent=brl(subtotal+(cart.length?1500:0));
  $("cart-shipping-row").hidden=cart.length===0;
  $("send").disabled=cart.length===0;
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
function renderQuickBuyOptions(){
  if(!quickProduct)return;
  var variants=productVariants(quickProduct);
  var hasColors=variants.some(function(variant){return !!variant.color});
  var sizes=facetOptions([quickProduct],function(){return variants.map(function(variant){return variant.size})});
  var colors=facetOptions([quickProduct],function(){return variants.map(function(variant){return variant.color})});
  $("quick-buy-options").innerHTML=
    '<fieldset class="quick-buy-option-group"><legend>Tamanho: <b>'+quickSize+'</b></legend><div class="quick-buy-sizes">'+sizes.map(function(option){
      return '<button class="quick-buy-size" type="button" data-quick-size="'+option.value+'" aria-pressed="'+(option.value===quickSize)+'">'+option.value+'</button>';
    }).join("")+'</div></fieldset>'+
    (hasColors?'<fieldset class="quick-buy-option-group"><legend>Cor: <b>'+quickColor+'</b></legend><div class="quick-buy-colors">'+colors.map(function(option){
      return '<button class="quick-buy-color" type="button" data-quick-color="'+option.value+'" data-color="'+option.value+'" aria-label="Cor '+option.value+'" aria-pressed="'+(option.value===quickColor)+'" title="'+option.value+'"></button>';
    }).join("")+'</div></fieldset>':"");
}
function openQuickBuy(id,trigger){
  quickProduct=P.filter(function(item){return item.id===id})[0];
  if(!quickProduct)return;
  var variants=productVariants(quickProduct);
  var selected=variants[0];
  quickSize=selected.size;
  quickColor=selected.color;
  quickQuantity=1;
  quickBuyTrigger=trigger;
  $("quick-buy-image").src=quickProduct.img;
  $("quick-buy-image").alt=quickProduct.n;
  $("quick-buy-name").textContent=quickProduct.n;
  $("quick-buy-price").textContent=brl(quickProduct.price);
  $("quick-buy-installment").textContent="3x de "+brl(Math.round(quickProduct.price/3))+" sem juros";
  $("quick-buy-quantity").textContent=quickQuantity;
  $("quick-buy-decrease").disabled=true;
  renderQuickBuyOptions();
  $("quick-buy-modal").classList.add("on");
  $("quick-buy-modal").setAttribute("aria-hidden","false");
  $("quick-buy-close").focus();
}
function closeQuickBuy(){
  var wasOpen=$("quick-buy-modal").classList.contains("on");
  $("quick-buy-modal").classList.remove("on");
  $("quick-buy-modal").setAttribute("aria-hidden","true");
  if(wasOpen&&quickBuyTrigger&&quickBuyTrigger.isConnected)quickBuyTrigger.focus();
}
function selectQuickVariant(key,value){
  if(!quickProduct)return;
  var variants=productVariants(quickProduct);
  var next=variants.filter(function(variant){
    return variant[key]===value&&(key==="size"?variant.color===quickColor:variant.size===quickSize);
  })[0];
  if(!next)next=variants.filter(function(variant){return variant[key]===value})[0];
  if(!next)return;
  quickSize=next.size;
  quickColor=next.color;
  renderQuickBuyOptions();
}
$("product-modal-close").onclick=closeProductModal;
$("product-modal").onclick=function(e){if(e.target===this)closeProductModal()};
$("quick-buy-close").onclick=closeQuickBuy;
$("quick-buy-modal").onclick=function(e){if(e.target===this)closeQuickBuy()};
$("quick-buy-options").addEventListener("click",function(e){
  var sizeButton=e.target.closest("[data-quick-size]");
  var colorButton=e.target.closest("[data-quick-color]");
  if(sizeButton)selectQuickVariant("size",sizeButton.dataset.quickSize);
  if(colorButton)selectQuickVariant("color",colorButton.dataset.quickColor);
});
$("quick-buy-decrease").onclick=function(){
  if(quickQuantity>1)quickQuantity--;
  $("quick-buy-quantity").textContent=quickQuantity;
  $("quick-buy-decrease").disabled=quickQuantity===1;
};
$("quick-buy-increase").onclick=function(){
  quickQuantity++;
  $("quick-buy-quantity").textContent=quickQuantity;
  $("quick-buy-decrease").disabled=false;
};
$("quick-buy-submit").onclick=function(){
  if(!quickProduct)return;
  var variant=productVariants(quickProduct).filter(function(item){
    return item.size===quickSize&&item.color===quickColor;
  })[0];
  if(!variant){
    console.error("A opção selecionada do produto não está disponível.");
    return;
  }
  if(!currentUser()){
    closeQuickBuy();
    requestLoginForAdd(quickProduct.id,variant.value,quickQuantity);
    return;
  }
  var existing=cart.filter(function(item){return item.id===quickProduct.id&&item.s===variant.value})[0];
  if(existing)existing.q+=quickQuantity;
  else cart.push({id:quickProduct.id,n:quickProduct.n,s:variant.value,q:quickQuantity});
  lastAdd=cart.findIndex(function(item){return item.id===quickProduct.id&&item.s===variant.value});
  saveCart();
  closeQuickBuy();
  drawer(true);
};
$("account-open").onclick=openAuth;
$("auth-close").onclick=closeAuth;
$("auth-modal").onclick=function(e){if(e.target===this)closeAuth()};
document.querySelectorAll(".auth-tab").forEach(function(tab){
  tab.onclick=function(){setAuthTab(tab.dataset.authTab)};
});
$("register-phone").addEventListener("input",function(){
  var digits=this.value.replace(/\D/g,"").slice(0,11);
  if(digits.length>10){
    this.value="("+digits.slice(0,2)+") "+digits.slice(2,7)+"-"+digits.slice(7);
  }else if(digits.length>6){
    this.value="("+digits.slice(0,2)+") "+digits.slice(2,6)+"-"+digits.slice(6);
  }else if(digits.length>2){
    this.value="("+digits.slice(0,2)+") "+digits.slice(2);
  }else if(digits.length){
    this.value="("+digits;
  }else{
    this.value="";
  }
});
$("register-pane").addEventListener("submit",async function(e){
  e.preventDefault();
  var name=$("register-name").value.trim();
  var phone=$("register-phone").value.trim();
  var email=$("register-email").value.trim().toLowerCase();
  var password=$("register-password").value;
  if(name.length<2){$("auth-note").textContent="Informe seu nome completo.";return}
  var phoneDigits=phone.replace(/\D/g,"");
  if(phoneDigits.length<10||phoneDigits.length>11){$("auth-note").textContent="Informe um telefone válido.";return}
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
  users.push({name:name,phone:phone,email:email,passwordHash:hash});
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
document.querySelectorAll("[data-category]").forEach(function(link){
  link.addEventListener("click",function(){
    cat=this.dataset.category;
    brand="Todas";
    updateBrandButtons();
    chips();grid();
    var menu=this.closest(".category-menu");
    if(menu)menu.open=false;
  });
});
$("catalog-filter-options").addEventListener("change",function(e){
  if(!e.target.matches("input[data-filter]"))return;
  filterColors=checkedFilters("color");
  filterSizes=checkedFilters("size");
  filterBrands=checkedFilters("brand");
  grid();
});
$("apply-price-filter").addEventListener("click",function(){
  var min=$("filter-price-min").value,max=$("filter-price-max").value;
  if(min!==""&&max!==""&&Number(min)>Number(max)){
    $("price-filter-error").hidden=false;
    return;
  }
  $("price-filter-error").hidden=true;
  filterPriceMin=min;
  filterPriceMax=max;
  grid();
});
$("clear-filters").addEventListener("click",function(){
  filterColors=[];filterSizes=[];filterBrands=[];filterPriceMin="";filterPriceMax="";
  $("price-filter-error").hidden=true;
  renderCatalogFilters();
  grid();
});
$("items").addEventListener("click",function(e){
  if(e.target.closest(".drawer-empty-link"))drawer(false);
});
$("catalog-search").addEventListener("input",function(){
  searchTerm=this.value.trim().toLowerCase();
  grid();
});
$("brand-buttons").addEventListener("click",function(e){
  var button=e.target.closest(".brand-button");
  if(!button||!P.some(function(item){return item.brand===button.dataset.brand}))return;
  brand=button.dataset.brand;
  cat="Todos";
  searchTerm="";
  $("catalog-search").value="";
  chips();
  updateBrandButtons();
  grid();
  $("catalogo").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
});
document.addEventListener("click",function(e){
  var t=e.target;
  if(t.dataset.view){openProductModal(t.dataset.view)}
  if(t.dataset.c){cat=t.dataset.c;chips();grid()}
  if(t.dataset.a){
    var product=P.filter(function(p){return p.id===Number(t.dataset.a)})[0];
    if(product)openQuickBuy(product.id,t);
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
$("open").onclick=function(){replay($("open"),"popped");drawer(true)};
$("close").onclick=$("ov").onclick=function(){drawer(false)};
document.querySelector(".drawer-continue").addEventListener("click",function(){drawer(false)});
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){
    closeQuickBuy();
    closeProductModal();
    closeAuth();
    drawer(false);
  }
});
$("send").onclick=function(){
  if(!cart.length){return}
  window.location.href="carrinho.html";
};
chips();brands();grid();draw();updateAccount();
if(new URLSearchParams(window.location.search).get("login")==="1"){
  if(currentUser())continuePendingAdd();
  else{setAuthTab("login");openAuth()}
}
