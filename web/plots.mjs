// Draw a result from the exact inputs and outputs. Returns null when a picture would add nothing.
export function plot(id,input,output,W,summary){
  const NS='http://www.w3.org/2000/svg'
  const node=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;return e}
  const short=n=>String(+Number(n).toPrecision(4))
  let H=230
  const L=46,R=14,T=14,B=30
  const svg=node('svg',{role:'img','aria-label':summary})
  const put=(tag,attrs,text)=>{const e=node(tag,attrs,text);svg.append(e);return e}
  const mark=(tag,attrs,tip)=>{const e=put(tag,attrs);e.dataset.tip=tip;return e}
  const ticks=(lo,hi,n)=>{
    const raw=(hi-lo)/n,p=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].map(k=>k*p).find(s=>s>=raw),out=[]
    for(let v=Math.ceil(lo/step)*step;v<=hi+step*1e-6;v+=step)out.push(Math.abs(v)<step*1e-9?0:v)
    return out
  }
  const extent=(values,pad=.06)=>{
    let lo=Math.min(...values),hi=Math.max(...values)
    if(lo===hi){const d=Math.abs(lo)*.1||1;lo-=d;hi+=d}
    const d=(hi-lo)*pad;return [lo-d,hi+d]
  }
  function axes(xs,ys,xn,yn){
    const [x0,x1]=xs,X=v=>L+(W-L-R)*(v-x0)/(x1-x0)
    let Y=null
    if(ys){
      const [y0,y1]=ys;Y=v=>H-B-(H-T-B)*(v-y0)/(y1-y0)
      for(const t of ticks(y0,y1,4)){put('line',{class:'grid',x1:L,x2:W-R,y1:Y(t),y2:Y(t)});put('text',{x:L-8,y:Y(t)+4,'text-anchor':'end'},short(t))}
      if(yn)put('text',{x:L,y:10},yn)
    }
    for(const t of ticks(x0,x1,W<420?4:7))put('text',{x:X(t),y:H-10,'text-anchor':'middle'},short(t))
    if(xn)put('text',{x:W-R,y:H-B-6,'text-anchor':'end'},xn)
    return [X,Y]
  }
  const curve=(X,Y,lo,hi,f,cls)=>{let d='';for(let i=0;i<=80;i++){const x=lo+(hi-lo)*i/80;d+=(i?'L':'M')+X(x).toFixed(1)+' '+Y(f(x)).toFixed(1)}put('path',{class:cls,d})}
  const legend=[]
  const draw={
    trend(){
      const {x,y}=input,{slope:s,intercept:c}=output,lo=Math.min(...x),hi=Math.max(...x)
      const [X,Y]=axes(extent(x),extent([...y,s*lo+c,s*hi+c]),'x','y')
      x.forEach((v,i)=>put('line',{class:'residual',x1:X(v),x2:X(v),y1:Y(y[i]),y2:Y(s*v+c)}))
      put('line',{class:'one',x1:X(lo),y1:Y(s*lo+c),x2:X(hi),y2:Y(s*hi+c)})
      x.forEach((v,i)=>mark('circle',{class:'ink',cx:X(v),cy:Y(y[i]),r:4.5},'x '+short(v)+', y '+short(y[i])+', off the line by '+short(y[i]-s*v-c)))
      legend.push(['ink','Measurement'],['one','Fitted line'])
    },
    spread(){
      H=120;const {values}=input,{mean:m,median:d,sd}=output,[X]=axes(extent([...values,m-sd,m+sd])),y=54
      put('rect',{class:'band',x:X(m-sd),width:X(m+sd)-X(m-sd),y:y-22,height:44})
      put('line',{class:'one',x1:X(m),x2:X(m),y1:y-22,y2:y+22});put('line',{class:'two',x1:X(d),x2:X(d),y1:y-22,y2:y+22})
      values.forEach(v=>mark('circle',{class:'ink',cx:X(v),cy:y,r:4.5},short(v)))
      legend.push(['ink','Value'],['one','Mean, with 1 SD each side'],['two','Median'])
    },
    area(){
      const {time:t,value:v}=input,[X,Y]=axes(extent(t),extent([...v,0]),'time','value')
      const pts=t.map((a,i)=>X(a)+' '+Y(v[i]))
      put('path',{class:'band',d:'M'+X(t[0])+' '+Y(0)+'L'+pts.join('L')+'L'+X(t.at(-1))+' '+Y(0)+'Z'});put('path',{class:'one',d:'M'+pts.join('L')})
      t.forEach((a,i)=>mark('circle',{class:'ink',cx:X(a),cy:Y(v[i]),r:4.5},'time '+short(a)+', value '+short(v[i])))
    },
    gaps(){
      H=96;const {times,step}=input,[X]=axes(extent(times)),y=40
      put('line',{class:'grid',x1:X(times[0]),x2:X(times.at(-1)),y1:y,y2:y})
      let drawn=0
      for(const g of output.gaps)for(let i=1;i<=g.missing&&drawn<200;i++,drawn++)mark('circle',{class:'hole',cx:X(g.after+i*step),cy:y,r:5},'Missing at '+short(g.after+i*step))
      times.forEach(t=>mark('circle',{class:'ink',cx:X(t),cy:y,r:5},'Received at '+short(t)))
      legend.push(['ink','Received'],['hole','Missing'])
    },
    error(){
      const {observed:a,predicted:b}=input,[X,Y]=axes([.5,a.length+.5],extent([...a,...b]),'pair')
      a.forEach((v,i)=>{put('line',{class:'residual',x1:X(i+1),x2:X(i+1),y1:Y(v),y2:Y(b[i])})
        const tip='Pair '+(i+1)+': observed '+short(v)+', predicted '+short(b[i])
        mark('circle',{class:'ink',cx:X(i+1),cy:Y(v),r:5},tip);mark('rect',{class:'diamond',x:X(i+1)-4,y:Y(b[i])-4,width:8,height:8},tip)})
      legend.push(['ink','Observed'],['diamond','Predicted'])
    },
    poly(){
      const f=x=>input.coefficients.reduce((s,c)=>s*x+c,0),x=input.x,r=Math.max(2,Math.abs(x)*.6),ys=Array.from({length:81},(_,i)=>f(x-r+2*r*i/80))
      const [X,Y]=axes([x-r,x+r],extent(ys),'x');curve(X,Y,x-r,x+r,f,'one')
      mark('circle',{class:'ink',cx:X(x),cy:Y(output.value),r:5},'x '+short(x)+', value '+short(output.value))
    },
    linear(){
      const {a,b,c,d,e,f}=input,{x,y}=output,r=Math.max(3,Math.abs(x)*.5,Math.abs(y)*.5),[X,Y]=axes([x-r,x+r],[y-r,y+r],'x','y')
      ;[[a,b,e,'one'],[c,d,f,'two']].forEach(([p,q,s,cls])=>{
        let ends
        if(!q)ends=[[s/p,y-r],[s/p,y+r]]
        else if(Math.abs(p/q)<=1)ends=[x-r,x+r].map(u=>[u,(s-p*u)/q])
        else ends=[y-r,y+r].map(v=>[(s-q*v)/p,v])
        put('line',{class:cls,x1:X(ends[0][0]),y1:Y(ends[0][1]),x2:X(ends[1][0]),y2:Y(ends[1][1])})
      })
      mark('circle',{class:'ink',cx:X(x),cy:Y(y),r:5},'Lines meet at x '+short(x)+', y '+short(y))
      legend.push(['one','First equation'],['two','Second equation'])
    },
    angle(){
      if(input.a.length!==2)return false
      H=230;const all=[0,...input.a,...input.b],r=Math.max(...all.map(Math.abs)),k=(H/2-18)/r,cx=W/2,cy=H/2
      put('line',{class:'grid',x1:cx-H/2,x2:cx+H/2,y1:cy,y2:cy});put('line',{class:'grid',x1:cx,x2:cx,y1:4,y2:H-4})
      ;[['a','one'],['b','two']].forEach(([n,cls])=>{const [u,v]=input[n];put('line',{class:cls,x1:cx,y1:cy,x2:cx+u*k,y2:cy-v*k});mark('circle',{class:cls+' tipdot',cx:cx+u*k,cy:cy-v*k,r:4.5},n+' = '+input[n].join(', '))})
      legend.push(['one','a'],['two','b'])
    },
    schedule(){
      const {start,end}=input,n=start.length;if(n>24)return false
      H=n*24+B+10;const [X]=axes(extent([...start,...end],.02)),chosen=new Set(output.selected)
      start.forEach((s,i)=>{put('text',{x:L-10,y:22+i*24,'text-anchor':'end'},i);mark('rect',{class:chosen.has(i)?'bar':'bar off',x:X(s),width:Math.max(2,X(end[i])-X(s)-2),y:11+i*24,height:14,rx:4},'Interval '+i+', '+short(s)+' to '+short(end[i])+(chosen.has(i)?', selected':', left out'))})
      legend.push(['bar','Selected'],['bar off','Left out'])
    },
    minimum(){
      const {a,b,c,low,high}=input;if(low===high)return false
      const f=x=>(a*x+b)*x+c,ys=Array.from({length:81},(_,i)=>f(low+(high-low)*i/80)),[X,Y]=axes(extent([low,high]),extent([...ys,output.minimum]),'x')
      curve(X,Y,low,high,f,'one');mark('circle',{class:'ink',cx:X(output.x),cy:Y(output.minimum),r:5},'Minimum '+short(output.minimum)+' at x '+short(output.x))
    },
    sensor(){
      const {value:v,low,high,unit}=input;H=92
      const [X]=axes(extent([v,low,high],.12)),y=36
      put('rect',{class:'band',x:X(low),width:Math.max(1,X(high)-X(low)),y:y-12,height:24})
      mark('circle',{class:'ink',cx:X(v),cy:y,r:6},short(v)+' '+unit)
      legend.push(['ink','Reading'],['band','Allowed range'])
    }
  }[id]
  if(!draw||draw()===false)return null
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('width',W);svg.setAttribute('height',H)
  const box=document.createDocumentFragment();box.append(svg)
  if(legend.length){
    const key=document.createElement('figcaption')
    for(const [cls,text] of legend){
      const item=document.createElement('span'),s=node('svg',{viewBox:'0 0 14 14',width:14,height:14,'aria-hidden':'true'})
      s.append(cls==='ink'||cls==='hole'?node('circle',{class:cls,cx:7,cy:7,r:4.5}):cls==='diamond'?node('rect',{class:cls,x:3,y:3,width:8,height:8}):cls==='band'||cls.startsWith('bar')?node('rect',{class:cls,x:1,y:3,width:12,height:8,rx:2}):node('line',{class:cls,x1:0,x2:14,y1:7,y2:7}))
      item.append(s,text);key.append(item)
    }
    box.append(key)
  }
  return box
}
