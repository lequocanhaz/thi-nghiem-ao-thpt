// Canvas textures are uploaded only on a changed signal, setup or notebook.
export function monitor(k,root,{x,y,z,w=5.1,h=3.24,yaw=-.1,tilt=-.16,caption='QUANH LAB',texture=[1440,880]}){
  const {group,box,cyl,screw,ring,shadow,panel,label,edge,satin,chrome,cream,blueSteel,greenLed,signal,enamel,rubber}=k;
  const foot=group(root,x,0,z);
  foot.rotation.y=yaw;
  shadow(foot,0,0,w*.908,2.69);
  box(foot,rubber,0,.08,0,w*.642,.158,1.47,.072);
  box(foot,enamel,0,.167,0,w*.654,.149,1.533,.071);
  box(foot,satin,0,.234,0,w*.596,.066,1.394,.031);
  cyl(foot,blueSteel,0,.271,-.219,.358,.159);
  ring(foot,chrome,0,.334,-.219,.297,.029);
  cyl(foot,satin,0,y/2+.112,-.219,.163,y-.157);
  cyl(foot,edge,0,.413,-.219,.226,.165);
  const head=group(foot,0,y,0);
  head.rotation.x=tilt;
  box(head,enamel,0,0,-.083,w+.43,h+.592,.346,.152);
  box(head,chrome,0,0,.042,w+.352,h+.528,.163,.076);
  box(head,cream,0,0,.118,w+.317,h+.482,.114,.054);
  box(head,rubber,0,.051,.187,w+.07,h+.065,.045,.022);
  const view=panel(head,0,.051,.216,w,h,...texture);
  for(const i of [-1,1]){
    for(const j of [-1,1])screw(head,i*(w/2+.069),j*(h/2+.113),.181,false,.72);
    for(let j=0;j<3;j++)box(head,blueSteel,i*(w/2-.352),j*.143-.223,-.264,.322,.039,.036,.012);
  }
  label(head,-w*.274,-h/2-.114,.183,w*.37,.159,caption,'#154389','white',.88);
  k.repeat(head,k.unitBox,blueSteel,8,(o,i)=>{
    o.scale.set(.06,.084,.024);o.position.set(-.375+i*.146,-h/2-.114,.179);
  });
  for(const [i,mat] of [greenLed,signal,enamel].entries()){
    const x=w*.282+.248*i;
    cyl(head,blueSteel,x,-h/2-.105,.188,.091,.025,'z');
    cyl(head,mat,x,-h/2-.105,.206,.074,.024,'z');
  }
  return {face:view.face,head,foot,update:view.update};
}

const ink='#123458',blue='#085fce',teal='#00796e',orange='#c74716';
const dark='#0c3258';
export function drawText(g,text,x,y,size,color=ink,align='center',limit=1200,weight=650){
  g.font=weight+' '+size+'px "Be Vietnam Pro",Arial,sans-serif';
  g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(text,x,y,limit);
}
export function line(g,x,y,a,b,color,width=4){
  g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(x,y);g.lineTo(a,b);g.stroke();
}
function dot(g,x,y,color,r=13){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  g.strokeStyle='#fff';g.lineWidth=4;g.stroke();
}
function digits(v){
  for(let n=0;n<4;n++)if(Math.abs(v-Number(v.toFixed(n)))<1e-7)return n;
  return 4;
}

export function plotPanel(display,apparatus){
  const {str,fmt}=apparatus;
  let last='';
  return config=>{
    const {visible,wide}=apparatus.graph();
    const {title,status='',xLabel,yLabel,domain,range,curve,points=[],marker,top=[],bottom=[],signal,
      accent=blue,other,header=dark,custom,revision=''}=config;
    const key=JSON.stringify([title,status,xLabel,yLabel,domain,range,points,marker,top,bottom,visible,wide,signal,revision]);
    if(key===last)return;
    last=key;
    display.update((g,W,H)=>{
      g.fillStyle='#f7fbff';g.fillRect(0,0,W,H);
      g.fillStyle=header;g.fillRect(0,0,W,127);
      drawText(g,title,42,67,64,'white','left',899,740);
      drawText(g,status,W-42,67,53,'#87f4d9','right',424);
      if(!visible){
        const lines=top.length?top:bottom;
        lines.forEach(([caption,value,color],i)=>{
          const y=143+(H-170)*(i+.5)/lines.length;
          drawText(g,caption,69,y,63,ink,'left',591);
          drawText(g,value,W-68,y,75,color||teal,'right',656);
          if(i)line(g,50,y-(H-170)/lines.length/2,W-50,y-(H-170)/lines.length/2,'#cbdbec');
        });
        return;
      }
      if(custom)custom(g,W,H);
      else{
        const x0=196,x1=W-53,y0=235,y1=622;
        const [a,b]=domain,[lo,hi]=range;
        const lower=wide?lo-(hi-lo)*.25:lo,upper=wide?hi+(hi-lo)*.25:hi;
        const X=x=>x0+(x-a)*(x1-x0)/(b-a),Y=y=>y1-(y-lower)*(y1-y0)/(upper-lower);
        drawText(g,yLabel,52,183,51,ink,'left',735);
        if(signal)drawText(g,signal,W-44,183,50,teal,'right',632);
        for(let i=0;i<=4;i++){
          let u=i/4;
          const x=x0+u*(x1-x0),y=y1-u*(y1-y0);
          line(g,x,y0,x,y1,'#c8d8ea',3);
          line(g,x0,y,x1,y,'#c8d8ea',3);
          const v=lower+u*(upper-lower),t=a+u*(b-a);
          drawText(g,fmt(v,digits(v)),x0-22,y,41,ink,'right',162);
          drawText(g,fmt(t,digits(t)),x,665,42,ink,'center',182);
        }
        line(g,x0,y0,x0,y1,ink,5);line(g,x0,y1,x1,y1,ink,5);
        if(lower<0&&upper>0)line(g,x0,Y(0),x1,Y(0),'#6788a9',4);
        if(a<0&&b>0)line(g,X(0),y0,X(0),y1,'#6788a9',4);
        drawText(g,xLabel,(x0+x1)/2,723,45,ink);
        g.save();g.beginPath();g.rect(x0-13,y0-13,x1-x0+26,y1-y0+26);g.clip();
        const path=(fn,color)=>{
          if(!fn)return;
          g.beginPath();let pen=false;
          for(let j=0;j<=360;j++){
            const v=a+(b-a)*j/360,val=fn(v);
            if(!Number.isFinite(val)){pen=false;continue;}
            if(!pen)g.moveTo(X(v),Y(val));else g.lineTo(X(v),Y(val));
            pen=true;
          }
          g.lineCap='round';g.strokeStyle=color;g.lineWidth=9;g.stroke();
        };
        path(curve,accent);path(other,'#7e48cf');
        for(const [x,y] of points)dot(g,X(x),Y(y),teal,15);
        if(marker){
          const [x,y]=marker;
          g.setLineDash([15,11]);line(g,X(x),y1,X(x),Y(y),orange,5);g.setLineDash([]);
          dot(g,X(x),Y(y),orange,18);
        }
        g.restore();
      }
      g.fillStyle='#e4eefb';g.fillRect(0,H-118,W,118);
      const texts=bottom.length?bottom:[[str('Đã ghi','Recorded'),String(points.length)]];
      texts.forEach(([name,value,color],i)=>{
        const w=W/texts.length;
        drawText(g,name+'  '+value,(i+.5)*w,H-56,55,color||(i?orange:blue),'center',w-39,730);
      });
    });
  };
}
