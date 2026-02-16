const socket=io();

socket.on("estado",g=>{

 const topo=document.getElementById("topo");
 topo.innerHTML=g.jogadores.map(j=>`
 ${j.nome} 💰${j.ouro}
 ${g.turno===j.id?"🟢":""}
 `).join(" | ");

 const mesa=document.getElementById("mesa");
 mesa.innerHTML="";
 g.jogadores.forEach(j=>{
   const div=document.createElement("div");
   div.className="jogador";
   div.innerHTML=j.mesa.map(c=>`<img class="carta" src="${c.img}">`).join("");
   mesa.appendChild(div);
 });

 const mao=document.getElementById("mao");
 mao.innerHTML="";
 g.mao.forEach(c=>{
   const img=document.createElement("img");
   img.src=c.img;
   img.className="carta";
   img.onclick=()=>{
     if(g.fase==="ante") socket.emit("ante",c.id);
     else socket.emit("jogarCarta",c.id);
   };
   mao.appendChild(img);
 });

});
