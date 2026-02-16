const express=require("express");
const http=require("http");
const {Server}=require("socket.io");

const app=express();
const server=http.createServer(app);
const io=new Server(server);

app.use(express.static("public"));

let game={
 jogadores:[],
 baralho:[],
 descarte:[],
 apostas:[],
 ouroPote:0,
 fase:"aguardando", // aguardando | ante | rodada | resultado
 turno:null,
 lider:null,
 rodada:1
};

io.on("connection",socket=>{

 const jogador={
   id:socket.id,
   nome:"Jogador",
   ouro:0,
   mao:[],
   mesa:[],
   aposta:null,
   buraco:0
 };

 game.jogadores.push(jogador);

 if(game.jogadores.length>=2 && game.fase==="aguardando"){
   iniciarPartida();
 }

 enviarEstado();

 socket.on("ante",cartaId=>{
   const j=buscar(socket.id);
   if(!j||game.fase!=="ante")return;

   const i=j.mao.findIndex(c=>c.id===cartaId);
   if(i<0)return;

   j.aposta=j.mao.splice(i,1)[0];

   if(game.jogadores.every(p=>p.aposta)){
     resolverAnte();
   }

   enviarEstado();
 });

 socket.on("jogarCarta",cartaId=>{
   if(socket.id!==game.turno||game.fase!=="rodada")return;

   const j=buscar(socket.id);
   const i=j.mao.findIndex(c=>c.id===cartaId);
   if(i<0)return;

   const carta=j.mao.splice(i,1)[0];
   j.mesa.push(carta);

   proximoTurno();

   if(todosJogaramRodada()){
     game.rodada++;
   }

   enviarEstado();
 });

 socket.on("encerrarTurno",()=>{
   if(socket.id!==game.turno)return;
   proximoTurno();
   enviarEstado();
 });

 socket.on("disconnect",()=>{
   game.jogadores=game.jogadores.filter(j=>j.id!==socket.id);
   enviarEstado();
 });

});

function iniciarPartida(){

 const n=game.jogadores.length;

 game.baralho=embaralhar(gerarBaralho());

 game.jogadores.forEach(j=>{
   j.ouro=n*10;
   j.mao=game.baralho.splice(0,6);
   j.mesa=[];
 });

 game.fase="ante";
}

function resolverAnte(){

 const maior=Math.max(...game.jogadores.map(j=>j.aposta.forca));

 game.jogadores.forEach(j=>{
   j.ouro-=maior;
   game.ouroPote+=maior;
 });

 const lider=game.jogadores.find(j=>j.aposta.forca===maior);

 game.lider=lider.id;
 game.turno=lider.id;
 game.fase="rodada";
 game.rodada=1;
}

function todosJogaramRodada(){
 return game.jogadores.every(j=>j.mesa.length>=game.rodada);
}

function proximoTurno(){
 const ids=game.jogadores.map(j=>j.id);
 const i=ids.indexOf(game.turno);
 game.turno=ids[(i+1)%ids.length];
}

function enviarEstado(){
 game.jogadores.forEach(j=>{
   io.to(j.id).emit("estado",{
     ...game,
     mao:j.mao
   });
 });
}

function buscar(id){
 return game.jogadores.find(j=>j.id===id);
}

function gerarBaralho(){
 const cores=["red","blue","green","black","white","gold"];
 const deck=[];
 let id=0;

 cores.forEach(c=>{
   for(let f=1;f<=13;f++){
     deck.push({id:id++,cor:c,forca:f,img:`cards/${c}_${f}.png`});
   }
 });

 while(deck.length<80){
   deck.push({id:id++,cor:"mortal",forca:Math.ceil(Math.random()*13),img:"cards/mortal.png"});
 }

 return deck;
}

function embaralhar(a){
 return a.sort(()=>Math.random()-0.5);
}

server.listen(3000,()=>console.log("Servidor ok"));
