var WHATS="5511979844547";
var SHIPPING=1500;
var PRODUCTS=[
{id:1,name:"Camiseta BALMAIN PARIS | BLACK/WHITE",price:15000,sizes:["Branco P","Preto G"]},
{id:2,name:"Camiseta MONCLER | Big Logo Royal",price:15000,sizes:["M","G","GG"]},
{id:3,name:"Camiseta Tommy Hilfiger | EST. MCMLXXXV New York",price:15000,sizes:["M"]},
{id:4,name:"Camiseta Tommy Hilfiger | Logo Autografada",price:15000,sizes:["M"]},
{id:5,name:"Camiseta Lacoste | TENNIS CLUB",price:15000,sizes:["G"]}
];
var $=function(id){return document.getElementById(id)};
var money=function(cents){return "R$ "+(cents/100).toFixed(2).replace(".",",")};
function loadCart(){
  try{
    var saved=JSON.parse(localStorage.getItem("duca-cart")||"[]");
    if(!Array.isArray(saved))return [];
    return saved.reduce(function(items,item){
      var product=PRODUCTS.filter(function(p){return p.id===item.id})[0];
      if(product&&product.sizes.indexOf(item.s)!==-1&&Number.isInteger(item.q)&&item.q>0){
        items.push({id:product.id,name:product.name,s:item.s,q:item.q});
      }
      return items;
    },[]);
  }catch(error){
    console.error("Não foi possível carregar o carrinho salvo.",error);
    return [];
  }
}
function hasAuthenticatedSession(){
  var session=JSON.parse(localStorage.getItem("duca-session")||"null");
  var users=JSON.parse(localStorage.getItem("duca-users")||"[]");
  return !!(session&&typeof session.email==="string"&&Array.isArray(users)&&users.some(function(user){
    return user&&user.email===session.email&&typeof user.passwordHash==="string";
  }));
}
var cart=loadCart();
function saveCart(){
  try{localStorage.setItem("duca-cart",JSON.stringify(cart))}
  catch(error){console.error("Não foi possível salvar o carrinho.",error)}
}
function render(){
  var subtotal=0;
  $("items").innerHTML=cart.length?cart.map(function(item,index){
    var product=PRODUCTS.filter(function(p){return p.id===item.id})[0];
    subtotal+=product.price*item.q;
    return '<div class="product"><div class="product-info"><b>'+product.name+'</b><small>'+item.s+' · '+money(product.price)+' cada</small></div><div class="product-right"><b>'+money(product.price*item.q)+'</b><div class="qty"><button type="button" data-dec="'+index+'" aria-label="Diminuir quantidade">−</button><span>'+item.q+'</span><button type="button" data-inc="'+index+'" aria-label="Aumentar quantidade">+</button><button type="button" class="remove" data-remove="'+index+'">Remover</button></div></div></div>';
  }).join(""):'<p class="empty">Seu carrinho está vazio.</p>';
  $("subtotal").textContent=money(subtotal);
  $("shipping-row").hidden=cart.length===0;
  $("total").textContent=money(subtotal+(cart.length?SHIPPING:0));
  $("submit").disabled=cart.length===0;
  updateInstallments(subtotal+(cart.length?SHIPPING:0));
}
$("items").addEventListener("click",function(event){
  var button=event.target;
  var index;
  if(button.hasAttribute("data-inc")){
    index=Number(button.getAttribute("data-inc"));
    var item=cart[index];
    if(!item)return;
    var authenticated;
    try{authenticated=hasAuthenticatedSession()}catch(error){
      console.error("Não foi possível verificar a sessão do cliente.",error);
      $("notice").textContent="Não foi possível verificar seu login. Tente novamente.";
      return;
    }
    if(!authenticated){
      try{
        sessionStorage.setItem("duca-pending-add",JSON.stringify({
          id:item.id,
          size:item.s,
          quantity:1
        }));
      }catch(error){
        console.error("Não foi possível guardar a alteração enquanto o cliente faz login.",error);
        $("notice").textContent="Não foi possível iniciar o login. Tente novamente.";
        return;
      }
      window.location.href="index.html?login=1";
      return;
    }
    item.q++;
  }else if(button.hasAttribute("data-dec")){
    index=Number(button.getAttribute("data-dec"));cart[index].q--;
    if(cart[index].q<1)cart.splice(index,1);
  }else if(button.hasAttribute("data-remove")){
    index=Number(button.getAttribute("data-remove"));cart.splice(index,1);
  }else{return}
  saveCart();render();
});
$("cep").addEventListener("input",function(){
  var digits=this.value.replace(/\D/g,"").slice(0,8);
  this.value=digits.length>5?digits.slice(0,5)+"-"+digits.slice(5):digits;
  clearTimeout(cepLookupTimer);
  if(digits.length!==8){
    $("cep-status").textContent="";
    return;
  }
  $("cep-status").textContent="Buscando endereço...";
  var input=this;
  cepLookupTimer=setTimeout(function(){lookupAddress(digits,input)},350);
});
var cepLookupTimer;
var cepLookupRequest=0;
async function lookupAddress(cep,input){
  var request=++cepLookupRequest;
  try{
    var response=await fetch("https://viacep.com.br/ws/"+cep+"/json/");
    if(!response.ok)throw new Error("Falha ao consultar o CEP.");
    var address=await response.json();
    if(request!==cepLookupRequest||input.value.replace(/\D/g,"")!==cep)return;
    if(address.erro){
      $("cep-status").textContent="CEP não encontrado. Confira os números ou preencha o endereço manualmente.";
      return;
    }
    $("street").value=address.logradouro||"";
    $("district").value=address.bairro||"";
    $("city").value=address.localidade||"";
    $("state").value=(address.uf||"").toUpperCase();
    $("cep-status").textContent="Endereço encontrado. Confira e complete o número.";
    $("number").focus();
  }catch(error){
    if(request!==cepLookupRequest)return;
    console.error("Não foi possível consultar o endereço pelo CEP.",error);
    $("cep-status").textContent="Não foi possível consultar o CEP. Preencha o endereço manualmente.";
  }
}
$("state").addEventListener("input",function(){this.value=this.value.toUpperCase()});
$("card-number").addEventListener("input",function(){
  var digits=this.value.replace(/\D/g,"").slice(0,16);
  this.value=digits.replace(/(\d{4})(?=\d)/g,"$1 ");
});
$("card-exp").addEventListener("input",function(){
  var digits=this.value.replace(/\D/g,"").slice(0,4);
  this.value=digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;
});
$("card-cvv").addEventListener("input",function(){this.value=this.value.replace(/\D/g,"").slice(0,4)});
function updateInstallments(total){
  var options=[];
  for(var installments=1;installments<=3;installments++){
    var per=total/installments;
    options.push('<option value="'+installments+'">'+installments+'x de '+money(per)+(installments===1?" à vista":" sem juros")+'</option>');
  }
  $("installments").innerHTML=options.join("");
}
function setPaymentMethod(){
  var card=document.querySelector("#pay-card").checked;
  $("pix-method").classList.toggle("active",!card);
  $("card-method").classList.toggle("active",card);
  ["card-name","card-number","card-exp","card-cvv"].forEach(function(id){
    $(id).required=card;
  });
}
document.querySelectorAll('input[name="payment"]').forEach(function(input){
  input.addEventListener("change",setPaymentMethod);
});
$("copy-pix").addEventListener("click",async function(){
  var key=$("pix-key").value;
  try{
    await navigator.clipboard.writeText(key);
    this.textContent="Chave copiada";
  }catch(error){
    $("pix-key").select();
    document.execCommand("copy");
    this.textContent="Chave copiada";
  }
  var button=this;
  setTimeout(function(){button.textContent="Copiar chave"},1800);
});
$("checkout").addEventListener("submit",function(event){
  event.preventDefault();
  if(!cart.length)return;
  if(!this.reportValidity()){
    $("notice").textContent="Preencha os campos obrigatórios.";
    return;
  }
  var data=new FormData(this);
  var payment=document.querySelector('input[name="payment"]:checked').value;
  if(payment==="Cartão"){
    var cardDigits=$("card-number").value.replace(/\D/g,"");
    var expMatch=$("card-exp").value.match(/^(\d{2})\/(\d{2})$/);
    if(cardDigits.length<16){$("notice").textContent="Informe um número de cartão válido.";return}
    if(!expMatch){$("notice").textContent="Informe a validade no formato MM/AA.";return}
  }
  var subtotal=cart.reduce(function(sum,item){
    var product=PRODUCTS.filter(function(p){return p.id===item.id})[0];
    return sum+product.price*item.q;
  },0);
  var total=subtotal+SHIPPING;
  var installments=payment==="Cartão"?Number($("installments").value):1;
  var order={
    id:"DUCA-"+Date.now().toString().slice(-8),
    createdAt:new Date().toISOString(),
    payment:payment,
    installments:installments,
    total:total,
    customer:data.get("name"),
    items:cart.map(function(item){return {id:item.id,name:item.name,size:item.s,quantity:item.q}})
  };
  try{localStorage.setItem("duca-last-order",JSON.stringify(order))}catch(error){console.error("Não foi possível salvar o pedido.",error)}
  var result;
  if(payment==="Pix"){
    result="<strong>Pedido criado: "+order.id+"</strong><br>Chave Pix: <b>"+$("pix-key").value+"</b><br>Valor: <b>"+money(total)+"</b>";
  }else{
    result="<strong>Pedido criado: "+order.id+"</strong><br>Cartão em "+installments+"x de <b>"+money(total/installments)+"</b>"+(installments>1?" sem juros":"")+".";
  }
  $("payment-result").innerHTML=result;
  $("payment-result").classList.add("on");
  $("notice").textContent="Pedido registrado nesta demonstração.";
  ["card-name","card-number","card-exp","card-cvv"].forEach(function(id){$(id).value=""});
  cart=[];
  saveCart();
  setPaymentMethod();
  render();
});
render();
