function paint(canvas,kind){
 const bg=kind==='sky', red=kind==='red'
 const w=canvas.width=bg?Math.max(165,Math.round(innerWidth/3)):112
 const h=canvas.height=bg?Math.max(200,Math.round(innerHeight/3)):72
 const ctx=canvas.getContext('2d')
 let seed=17
 const rnd=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
 function box(x,y,a,b,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),a,b)}
 function oval(x,y,a,b,c){
  for(let i=-b;i<=b;i++){
   let t=Math.round(a*Math.sqrt(1-i*i/(b+.25)**2))
   box(x-t,y+i,t*2+1,1,c)
  }
 }
 function star(x,y,c){box(x-2,y,5,1,c);box(x,y-2,1,5,c);box(x-1,y-1,3,3,c)}
 let g=ctx.createLinearGradient(0,0,0,h*.85)
 g.addColorStop(0,bg?'#68b9fa':red?'#e9647a':'#2460ad')
 g.addColorStop(.76,bg?'#d9f9ff':red?'#ffb785':'#69dafa')
 g.addColorStop(1,bg?'#fffacf':red?'#ffe0a7':'#fff1bb')
 box(0,0,w,h,g)
 if(bg){
  for(let i=0;i<35;i++)box(rnd(w),rnd(h*.7),2,2,'#ffffff88')
  for(let i=0;i<11;i++)star(rnd(w),rnd(h*.6),'#ffffef')
  for(let i=0;i<12;i++){
   let x=rnd(w*.37),y=rnd(h*.6)+15
   if(i%2)x=w-x
   let size=6+rnd(12)
   for(let j=0;j<2;j++){
    let c=j?'#fffef5':'#bee4ff',b=y-j*3
    box(x-size*2,b-3,size*4,5,c)
    oval(x,b-size/2,size,size,c)
    oval(x-size,b-4,size*.8,Math.ceil(size*.6),c)
    oval(x+size,b-2,size*.7,Math.ceil(size*.55),c)
   }
   box(x-size*2-6,y+4,size,2,'#ffffffbb')
  }
  for(let l=0;l<3;l++){
   for(let x=0;x<w;x++){
    let d=Math.abs(x/w-.5)*2
    let y=h*(.86+l*.045)-d*d*h*.17+Math.sin(x*.044+l*4)*8+Math.sin(x*.12)*2
    box(x,y,1,h,['#94d9e6','#5fc3b8','#57bc83'][l])
    if(l===1&&rnd(8)===0)pine(x,y+5,6+rnd(12),'#5fc3b8')
   }
  }
  for(let k=0;k<2;k++)for(let i=0;i<16;i++){
   let x=rnd(w*.16),y=h-10-rnd(18)
   pine(k?w-x:x,y,Math.round((1-x/(w*.16))*h*.22)+13,'#308b79','#267478')
  }
  for(let x=0;x<w;x++){
   let y=h-13-Math.round(6*Math.cos(x/31)+9*Math.abs(x/w-.5))
   box(x,y-2,1,40,'#429661');box(x,y,1,35,'#85ce57');box(x,y,1,3+rnd(3),'#c0eb65')
   if(rnd(5)===0)box(x,y+6+rnd(11),3,2,'#59ae52')
   if(rnd(19)===0){let b=y+rnd(12);box(x,b,1,5,'#328354');star(x,b,['#fffef5','#ff97aa','#ffdd47'][rnd(3)]);box(x,b,1,1,'#f29939')}
  }
  return
 }
 function pine(x,y,s,c,d=c){
  for(let i=0;i<s;i++){
   let a=Math.floor(i*.27*(.76+(i%6)/15))
   box(x-a,y-s+i,a+1,1,c);box(x+1,y-s+i,a,1,d)
  }
 }
 oval(red?84:25,25,15,15,red?'#ffdfad':'#b5f6ff')
 for(let i=0;i<20;i++)box(rnd(w),rnd(36),rnd(18),1+rnd(2),'#ffffff44')
 for(let l=0;l<2;l++){
  for(let x=0;x<w; x+=red?7:1){
   let c=(red?['#ca5773','#783e63']:['#539ecb','#3569a4'])[l]
   let y=red?27+rnd(18)+l*13:36+Math.sin(x/5+l)*6+Math.sin(x/13)*5+rnd(3)+l*11
   box(x,y,red?8:1,52,c)
   if(red){
    box(x+1,y-rnd(10),1,12,c)
    for(let j=0;j<6;j++)box(x+1,y+3+j*3,rnd(6),1,'#ffbe8b')
   }else if(l&&rnd(4)===0)pine(x,y+4,10+rnd(16),'#245385')
  }
 }
 if(!red)for(let x of [12,19,91,97]){
  let y=x%2?29:35
  box(x,y,6,18,'#4675ae');box(x,y,2,15,'#a0d8f5')
  for(let i=0;i<10;i++)box(x+3-Math.floor(i/2),y-9+i,1+2*Math.floor(i/2),1,'#254980')
  box(x+3,y-12,5,2,'#ffe082')
 }
 for(let i=0;i<7;i++)star(6+rnd(101),5+rnd(22),'#ffffcf')
 box(0,60,w,12,red?'#542d51':'#123a65')
 for(let i=0;i<45;i++)box(rnd(w),60+rnd(12),rnd(9),2,red?'#83405e':'#205588')
 oval(56,65,24,3,'#171d40')
 const ink='#191933',light=red?'#ff6671':'#42ceff',main=red?'#d62c53':'#2364d6',shade=red?'#822449':'#193a88',gold=red?'#ff776e':'#ffbb34'
 function sprite(rows,x,y){
  const pal={X:ink,W:'#fffef4',B:'#a2c4e2',D:'#53638d',C:light,M:main,S:shade,G:gold,Y:'#fff390',A:'#394061',L:'#8affff'}
  rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(pal[v])box(x+i*2,y+j*2,2,2,pal[v])}))
 }
 sprite([
 '    XXXXXXXX    ',
 '  XXMMCCCCMMXX  ',
 ' XXSSMMMMMMSSXX ',
 ' XBDXSGYYGSXDBX ',
 'XWWBDXSGGSXDBWWX',
 'XBBADXMMMMXDABBX',
 ' XDDXXGGGGXXDDX ',
 '  XXXDXXXXDXXX  ',
 '  XBBAX  XABBX  ',
 '  XDDDX  XDDDX  ',
 '  XXXXX  XXXXX  '],40,44)
 sprite(red?[
 '         XX     XX   ',
 '      XXXWX  XXXWX   ',
 '   XXXXWWWXXXWWWX    ',
 '  XWWWWWWWWWWWWXXXXXX',
 ' XXWWWWWWWWWWWWWWWBX ',
 'XWWWWWWWWWWWWWWWBBX  ',
 ' XXWWWBWWWWBWWWBBXX  ',
 ' XWWBBXWWBBXWWBBBBDX ',
 ' XWBDXXWBXXWBXBDDXX  ',
 ' XBDXAXBXXXXXXDADX   ',
 '  XDXGXXXXXXXXGGXX   ',
 '  XXXWWGXXXXXGWWXX   ',
 '  XAXXGGXXXXXGGXAX   ',
 '   XADDAAAAAAADDXX   ',
 '    XAAAXXXXAAAX     ',
 '     XXCCCCMMXX      ',
 '       XXXXXX        ']:[
 '        XXXXXXXX     ',
 '      XXCCCCCCCXXX   ',
 '     XCCWCCCMMMMMMX  ',
 '     XCMXXXXXXSMMMX  ',
 '      XXGGYYGGXXSMX  ',
 '    XXWWBGYYGBWWXX   ',
 ' X XWWWBBGYYGBBBBDX X',
 'XYXWWBBBDGYYGDDDDDXGX',
 'XYGGBBBDDGYYGDDDDGGYX',
 ' XYYGGDDDGYYGDDGGYYX ',
 '  XGGYGGGGYYGGGGYGX  ',
 '  XBDXXXXGYYGXXXXDX  ',
 '  XBDXLLXXGGXXLLXDX  ',
 '  XBDXCCXXXXXXCCXDX  ',
 '   XBDXXDAAAAXXDDX   ',
 '    XXBDADADADDX     ',
 '      XXXXXXXXX      '],35,10)
 if(red){
  sprite(['        XX','     XXXCX','  XXXCCMX ','XXCCMMMX  ','XMMMXXXXXX','SXXXMMMCX ','    XXXXX '],68,39)
  sprite(['XX        ','XWX       ','XWBX      ',' XWBX     ',' XWBBX    ','  XBBDX   ','   XBDX X ','    XDXGX ','   XGGGX  ','  XXXGXAX ','     XADX ','      XX  '],18,33)
 }else sprite(['XXXX       ','XWWXX      ','XWLWXX     ',' XWLLWX    ',' XWLLBWX   ','  XWLLBWX  ','   XWLLBX X','    XWLBXXY','     XWBXYG','  XX  XXYGX','  XYXXXYGX ','   XYYYXX  ','    XGGXDX ','     XXADX ','       XX  '],17,25)
}
