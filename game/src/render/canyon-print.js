import { SCALE as S, WIDTH as W, HEIGHT as H, dot, line, polygon, rng, words } from './ink.js';

function layer(c, profile, color) {
  polygon(c, [[0,H], ...profile, [W,H]], color);
}

function escarpment(c, x, dir, y, seed) {
  const rnd = rng(seed);
  c.save(); c.translate(x,y); c.scale(dir,1);
  const shape = [[-640,-3],[-8,-3],[0,0],[-1,41],[-13,65],[-6,85],[-28,113],[-22,144],[-44,175],[-35,196],[-67,232],[-59,265],[-72,293],[-640,302]];
  polygon(c, shape, '#152d2f', '#18302d', 5);
  c.save();
  c.beginPath(); shape.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b)); c.closePath(); c.clip();
  const ledges = [
    [-13, '#9b765a', 19, 21], [6,'#856a52',26,-12], [28,'#505446',36,-18],
    [61,'#98674c',30,30], [83,'#614f41',31,27], [108,'#384846',31,-25],
    [139,'#54635a',25,28], [157,'#785643',32,-28], [180,'#334543',22,-21],
    [205,'#536057',25,15], [233,'#273b3b',25,-15], [257,'#43524b',22,16]
  ];
  for (const [h,color,depth,slant] of ledges) {
    const wave = [[-640,h+slant],[-330,h+slant*0.8],[-195,h+slant*.53],[-122,h+9],[-60,h-4],[-35,h+3],[12,h-7]];
    polygon(c, [...wave,...wave.slice().reverse().map(([a,b])=>[a,b+depth])], color);
    line(c,wave,'#242f30',2.9);
    line(c,wave.map(([a,b])=>[a,b+5]),'#e0ab7726',1.1);
  }
  for (let i=0;i<170;i++) {
    const a=-rnd()*405, b=rnd()*299, len=3+rnd()*25;
    line(c,[[a,b],[a+len,b-len*.2]],i%3===0?'#d9a77f33':'#101e254d',0.75+rnd()*1.6);
  }
  for (let i=0;i<15;i++) {
    const a=-rnd()*265, b=14+rnd()*230;
    polygon(c,[[a-4,b],[a+17,b-4],[a+23,b+3],[a+8,b+9]],'#15282c91');
  }
  c.restore(); c.restore();
}

function post(c, x, y, side) {
  c.save(); c.translate(x,y); c.scale(side,1);
  polygon(c,[[-78,6],[-78,-33],[-57,-54],[-12,-54],[6,-29],[6,6]],'#253c3d','#203535',3);
  polygon(c,[[-81,-34],[-58,-58],[-9,-58],[10,-34],[-23,-42]],'#df9366','#463b33',2);
  polygon(c,[[-77,-31],[-48,-31],[-48,4],[-77,4]],'#ab7757');
  polygon(c,[[-43,-31],[-9,-31],[-9,2],[-43,2]],'#16282e');
  c.fillStyle='#edb478'; c.fillRect(-38,-26,24,18);
  for (let i=0;i<4;i++) line(c,[[-37,-24+i*4],[-15,-24+i*4]],'#925f4d',0.8);
  line(c,[[-78,4],[7,4]], '#172e30', 5);
  line(c,[[-71,-45],[-45,-48],[-14,-46]], '#f5c595',2);
  c.restore();
}

function runway(c,x1,x2,y,sign) {
  polygon(c,[[x1,y-10],[x2,y-10],[x2,y+7],[x1,y+7]], '#c1ab83', '#243634',2);
  line(c,[[x1,y-9],[x2,y-9]], '#e9d2a5',2);
  line(c,[[x1,y+3],[x2,y+3]], '#795e49',2);
  for(let x=x1+11; x<x2-9; x+=27)line(c,[[x,y-3],[x+12,y-3]], '#f6e2aa',2);
  const start=sign===1?x2-30:x1;
  c.save(); c.beginPath(); c.rect(start,y-9,30,15); c.clip();
  for(let x=start-12;x<start+40;x+=10) line(c,[[x,y+8],[x+13,y-12]],'#353e3b',4);
  c.restore();
}

function foreground(c, route, seed) {
  const lx=route.left*S, rx=route.right*S, y=route.road*S+2;
  escarpment(c, lx, 1, y, seed+29);
  escarpment(c, rx, -1, y, seed+92);
  post(c, lx-166, y-8, 1);
  post(c, W-119, y-8, -1);
  runway(c,0,lx,y,1); runway(c,rx,W,y,-1);
  function mount(x, down, direction) {
    c.save(); c.translate(x,down); c.scale(direction,1);
    polygon(c,[[-38,-13],[-7,-13],[7,-7],[7,7],[-10,14],[-38,14],[-46,6],[-46,-5]], '#323d39','#203130',2);
    polygon(c,[[-39,-8],[-8,-8],[4,-5],[4,4],[-9,9],[-39,9]], '#a58765');
    line(c,[[-36,-6],[-15,-6]],'#f3cd86',2);
    for(const a of [-33,-20]) dot(c,a,1,2.5,'#344341','#c4a484');
    c.restore();
  }
  mount(lx,6.65*S,1); mount(lx,9.15*S,1); mount(rx,6.65*S,-1); mount(rx,9.15*S,-1);
  line(c, [[lx-30,y+18],[lx-28,y+91]], '#b19265',3);
  line(c, [[rx+33,y+18],[rx+31,y+91]], '#9e8268',3);
  words(c,'DEPOT  /  A',lx-169,y+32,{font:'bold 13px monospace',color:'#eecaa2'});
  words(c,'RELAY  /  B',Math.min(W-131,rx+117),y+32,{font:'bold 13px monospace',color:'#eecaa2',align:'right'});
}

export function paintCanyon(c, route, seed) {
  const rnd = rng(seed*23+45);
  const sky = c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,route.sky[0]); sky.addColorStop(0.26,route.sky[1]); sky.addColorStop(0.62,route.sky[2]); sky.addColorStop(1,'#718f7d');
  c.fillStyle=sky; c.fillRect(0,0,W,H);
  const [sunX,sunY,sunR]=route.sun;
  dot(c,sunX,sunY,sunR+4,null,'#f6dbad64');
  dot(c,sunX,sunY,sunR,route.tint);
  c.save(); c.beginPath(); c.arc(sunX,sunY,sunR,0,Math.PI*2); c.clip();
  for(let y=sunY-76;y<sunY+87;y+=5) {
    line(c,[[sunX-86,y],[sunX+86,y]], y<sunY?'#eed2a32e':'#e28f7355',y<sunY?1:1.8);
  }
  for(let j=0;j<94;j++){const x=sunX+(rnd()-.5)*172,y=sunY+(rnd()-.5)*172;dot(c,x,y,0.7+rnd()*1.25,'#6c776c14');}
  c.restore();
  for (let i=0;i<19;i++) {
    const x=rnd()*W,y=25+rnd()*206,len=22+rnd()*203;
    polygon(c,[[x,y],[x+len*.28,y-2],[x+len,y+1],[x+len*.77,y+4],[x+len*.13,y+4]], i%5===0?'#f6ddad4a':'#d5d2ad43');
  }
  layer(c, [[0,204],[86,161],[133,151],[214,181],[293,166],[346,192],[414,190],[508,236],[603,210],[636,225],[702,219],[723,202],[780,198],[819,208],[873,180],[942,187],[1038,143],[1067,158],[1110,151],[1175,169],[1230,150],[1280,159]], '#78988b');
  layer(c, [[0,250],[46,229],[95,216],[148,231],[178,215],[221,221],[272,252],[380,255],[437,224],[466,226],[512,249],[556,233],[598,233],[672,252],[732,248],[797,224],[837,233],[905,230],[979,188],[1018,199],[1080,209],[1134,195],[1192,208],[1257,186],[1280,190]], '#638980');
  layer(c, [[0,276],[59,244],[124,245],[166,264],[224,253],[289,294],[344,299],[389,329],[449,337],[517,320],[564,289],[610,286],[642,295],[683,294],[753,263],[806,257],[856,271],[918,243],[991,247],[1014,236],[1117,258],[1165,219],[1249,226],[1280,213]], '#527e74');
  layer(c, [[0,285],[134,290],[175,313],[237,328],[310,367],[357,420],[427,448],[497,472],[553,467],[605,422],[636,420],[666,403],[704,378],[748,366],[784,336],[817,343],[871,302],[932,299],[960,311],[1019,280],[1063,261],[1123,273],[1207,249],[1280,257]], '#3f6a62');
  layer(c, [[0,379],[180,338],[259,380],[344,406],[400,464],[477,478],[538,501],[598,498],[640,476],[706,472],[759,445],[830,437],[895,393],[946,389],[984,343],[1030,328],[1152,343],[1280,282]], '#325b55');
  for (let i=0;i<34;i++) {
    const x=85+rnd()*1110,y=215+rnd()*325, len=40+rnd()*310;
    line(c,[[x,y],[x+len*.26,y-1],[x+len*.44,y+2],[x+len*.72,y-1],[x+len,y]], i%3===0?'#f5e3ad29':'#bdcbb425',1+rnd()*2);
  }
  for(let i=0;i<4;i++) {
    const x=593+i*29+rnd()*8,y=134+i*8+rnd()*7;
    line(c,[[x-6,y-1],[x,y+1],[x+5,y-3]],'#29484d',1.3);
  }
  const fog=c.createLinearGradient(0,290,0,H);
  fog.addColorStop(0,'#edc9a600');fog.addColorStop(.69,'#b0be9a12');fog.addColorStop(1,'#122b2b6b');
  c.fillStyle=fog;c.fillRect(0,290,W,H-290);
  foreground(c,route,seed);
  for(let i=0;i<9600;i++) {
    const x=rnd()*W,y=rnd()*H;
    c.fillStyle=i%4===0?'#f5d7a718':'#0f23231a'; c.fillRect(x,y,1+rnd(),0.8+rnd()*.5);
  }
}

export function paintRelay(c, route, seconds, reached) {
  const x=(route.right+2)*S, y=route.road*S-8;
  const wave=Math.sin(seconds*7)*4;
  if (reached) {
    const g=c.createRadialGradient(x,y-72,2,x,y-72,81);
    g.addColorStop(0,'#ffce744f');g.addColorStop(1,'#ffb67500');c.fillStyle=g;c.fillRect(x-82,y-157,164,164);
  }
  line(c,[[x,y],[x,y-73]],'#223c3a',4.5);
  polygon(c,[[x+1,y-71],[x+43,y-70+wave],[x+32,y-58+wave],[x+45,y-47+wave],[x+1,y-48]],'#e77749','#483c33',1.5);
  line(c,[[x+6,y-67],[x+37,y-66+wave]],'#ffd28e',1.5);
  polygon(c,[[x+10,y-64],[x+23,y-64],[x+23,y-54],[x+10,y-54]],'#fff0ba');
  line(c,[[x+10,y-63],[x+16.5,y-59],[x+23,y-63]],'#ae5739',1.3);
  dot(c,x,y-74,4,'#f2c687','#253b38');
  dot(c,x,y-74,2,reached?'#fff5b0':'#e9a36b');
}
