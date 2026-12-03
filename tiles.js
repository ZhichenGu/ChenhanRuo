'use strict';
function bandCount(){
 return {Solid:1,Segmented:4,Continuous:8}[p['Vertical Color Sampling']];
}
// Sample addresses depend only on the original tile index. The fill is created
// inside the tile's local transform and is clipped by its closed outline.
function tilePaint(row,column,cols,top,bottom){
 const count=bandCount(),index=row*count*cols+column;
 if(count===1)return painted[index];
 const grad=ctx.createLinearGradient(0,top,0,bottom);
 for(let i=0;i<count;i++){
  const color=painted[index+i*cols];
  if(count===4){grad.addColorStop(i/count,color);grad.addColorStop((i+1)/count,color)}
  else grad.addColorStop((i+.5)/count,color)
 }
 return grad
}
let layoutKey='',traits;
function tileTraits(cols,rows){
 const key=[cols,rows,p.Seed].join('/');
 if(key===layoutKey)return traits;
 let state=(p.Seed+1)>>>0;
 traits=new Float32Array(rows*cols*6);
 for(let i=0;i<traits.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;traits[i]=state/2147483648-1
 }
 layoutKey=key;return traits
}
function drawTiles(cols,rows,W,H,time){
 const w=W/cols,h=H/rows,data=tileTraits(cols,rows);
 const on=$('motion').checked?1:0,theta=time*2*Math.PI*p['Sway Frequency'];
 const individual=p['Individual Variation'],interlock=p['Row Interlocking'],spread=p.Compression;
 const propagation=p['Motion Propagation'],mode=p['Motion Mode'],direction=p['Drawing Order'];
 ctx.lineJoin='round';ctx.strokeStyle=p['Stroke Color'];ctx.lineWidth=p['Stroke Weight'];
 for(let r=0;r<rows;r++){
  const reverse=direction==='Right to Left'||(direction==='Alternating Rows'&&r%2);
  for(let n=0;n<cols;n++){
   const c=reverse?cols-1-n:n,i=(r*cols+c)*6;
   const [u,v,z,j,k,m]=[data[i],data[i+1],data[i+2],data[i+3],data[i+4],data[i+5]];
   const field=c*(.18+.62*propagation)+r*.88+p.Seed*.17;
   let angle=theta;
   if(mode==='Traveling Wave')angle+=r*p['Row Phase']+c*(p['Column Phase']+.12*propagation);
   if(mode==='Alternating Rows')angle+=r*Math.PI+c*p['Column Phase'];
   if(mode==='Organic')angle+=1.6*Math.sin(field*.5+theta*.23)+r*p['Row Phase'];
   const swing=on*Math.sin(angle+j*(individual*3+p['Motion Variation']+1-p['Motion Coherence']));
   const displacement=spread*w*1.45*on*Math.sin(field+theta);
   const cx=(c+.5)*w+displacement+w*((r%2-.5)*(p['Row Offset']+interlock)+u*p.Irregularity*.35);
   const cy=(r+.5)*h+h*(k*(p['Height Variation']*.32+interlock*.34)+interlock*.25*swing);
   const width=Math.max(.15*w,w*(1+p.Overlap*.80+p['Width Variation']*v*.65)-p.Gap);
   const height=Math.max(.25*h,h*(1+interlock*.55+p['Height Variation']*z*.8+p['Stretch Amount']*swing)-p.Gap);
   const tilt=p['Base Slant']*Math.PI/180+(w/h)*(j*(p.Irregularity+individual*1.6)+p['Sway Amplitude']/w*swing*(1+individual*k*.7));
   const bend=w*(p.Curvature*2+p['Curvature Motion']*swing*2+individual*u);
   const x=width/2,y=height/2,lip=m*width*(.09+individual*.20);
   ctx.save();ctx.translate(cx,cy);ctx.rotate(tilt);
   ctx.beginPath();ctx.moveTo(-x,-y+lip);ctx.lineTo(x,-y-lip);
   ctx.quadraticCurveTo(x+bend,0,x,y+lip*.7);ctx.lineTo(-x,y-lip*.7);
   ctx.quadraticCurveTo(-x+bend,0,-x,-y+lip);ctx.closePath();
   ctx.fillStyle=tilePaint(r,c,cols,-y,y);ctx.fill();
   if(p['Stroke Weight']){ctx.globalAlpha=p['Stroke Opacity']/100;ctx.stroke()}
   ctx.restore()
  }
 }
}
