var $=function(id){return document.getElementById(id)};
var params=new URLSearchParams(window.location.search);
var productId=Number(params.get("id"));
var product=P.filter(function(item){return item.id===productId})[0];
var productDetail=$("product-detail");
var productError=$("product-error");
var addButton=$("add-product");
var quantity=1;
var resumeAdd=params.get("add")==="1";
var resumedQuantity=Number(params.get("quantity"));

function hasAuthenticatedSession(){
  var session=JSON.parse(localStorage.getItem("duca-session")||"null");
  var users=JSON.parse(localStorage.getItem("duca-users")||"[]");
  return !!(session&&typeof session.email==="string"&&Array.isArray(users)&&users.some(function(user){
    return user&&user.email===session.email&&typeof user.passwordHash==="string";
  }));
}

if(!product){
  productError.hidden=false;
}else{
  if(resumeAdd){
    if(Number.isSafeInteger(resumedQuantity)&&resumedQuantity>0)quantity=resumedQuantity;
    else $("product-feedback").textContent="Não foi possível restaurar a quantidade selecionada.";
  }
  var selectedSize=params.get("size");
  if(product.s.indexOf(selectedSize)===-1)selectedSize=product.s[0];

  $("breadcrumb-name").textContent=product.n;
  $("product-name").textContent=product.n;
  $("product-price").textContent="R$ "+(product.price/100).toFixed(2).replace(".",",");
  $("product-installments").textContent="Até 3x de R$ "+(product.price/300).toFixed(2).replace(".",",")+" sem juros";
  productDetail.hidden=false;

  function renderGallery(){
    var images=product.gallery||[product.img];
    var image=$("product-image");
    var thumbnails=$("product-thumbnails");
    var gallery=$("product-gallery");
    image.src=images[0];
    image.alt=product.n;
    thumbnails.hidden=images.length<2;
    gallery.classList.toggle("has-thumbnails",images.length>1);
    images.forEach(function(src,index){
      var button=document.createElement("button");
      button.type="button";
      button.className="product-thumbnail";
      button.setAttribute("aria-label","Ver foto "+(index+1)+" de "+images.length);
      button.setAttribute("aria-pressed",index===0);
      var thumbnail=document.createElement("img");
      thumbnail.src=src;
      thumbnail.alt="";
      button.appendChild(thumbnail);
      button.addEventListener("click",function(){
        image.src=src;
        image.alt=product.n+" — foto "+(index+1);
        thumbnails.querySelectorAll(".product-thumbnail").forEach(function(item){
          item.setAttribute("aria-pressed",item===button);
        });
      });
      thumbnails.appendChild(button);
    });
  }

  function renderSizes(){
    $("size-options").innerHTML=product.s.map(function(size){
      return '<button class="size-option" type="button" data-size="'+size+'" aria-pressed="'+(size===selectedSize)+'">'+size+"</button>";
    }).join("");
  }

  function renderQuantity(){
    $("quantity").textContent=quantity;
    $("quantity-decrease").disabled=quantity===1;
  }

  $("size-options").addEventListener("click",function(event){
    var button=event.target.closest("[data-size]");
    if(!button)return;
    selectedSize=button.getAttribute("data-size");
    renderSizes();
  });
  $("quantity-decrease").addEventListener("click",function(){
    if(quantity>1)quantity--;
    renderQuantity();
  });
  $("quantity-increase").addEventListener("click",function(){
    quantity++;
    renderQuantity();
  });
  addButton.addEventListener("click",function(){
    var authenticated;
    try{authenticated=hasAuthenticatedSession()}catch(error){
      console.error("Não foi possível verificar a sessão do cliente.",error);
      $("product-feedback").textContent="Não foi possível verificar seu login. Tente novamente.";
      return;
    }
    if(!authenticated){
      try{
        sessionStorage.setItem("duca-pending-add",JSON.stringify({
          id:product.id,
          size:selectedSize,
          quantity:quantity
        }));
      }catch(error){
        console.error("Não foi possível guardar o produto enquanto o cliente faz login.",error);
        $("product-feedback").textContent="Não foi possível iniciar o login. Tente novamente.";
        return;
      }
      window.location.href="index.html?login=1";
      return;
    }
    try{
      var cart=JSON.parse(localStorage.getItem("duca-cart")||"[]");
      if(!Array.isArray(cart))throw new Error("Os dados salvos do carrinho são inválidos.");
      var existing=cart.filter(function(item){return item.id===product.id&&item.s===selectedSize})[0];
      if(existing){
        if(!Number.isInteger(existing.q)||existing.q<1)throw new Error("A quantidade salva no carrinho é inválida.");
        existing.q+=quantity;
      }else{
        cart.push({id:product.id,n:product.n,s:selectedSize,q:quantity});
      }
      localStorage.setItem("duca-cart",JSON.stringify(cart));
      window.location.href="carrinho.html";
    }catch(error){
      console.error("Não foi possível adicionar o produto ao carrinho.",error);
      $("product-feedback").textContent="Não foi possível adicionar ao carrinho. Tente novamente.";
    }
  });

  renderGallery();
  renderSizes();
  renderQuantity();
  if(resumeAdd&&Number.isSafeInteger(resumedQuantity)&&resumedQuantity>0)addButton.click();
}
