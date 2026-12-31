const TICKERS="BBCA BBRI BMRI BBNI BRIS ARTO TLKM ISAT EXCL MTEL TOWR ASII UNTR ACES MAPI ERAA AMRT ICBP INDF UNVR KLBF CPIN GGRM HMSP MYOR ROTI SIDO ANTM MDKA INCO TINS HRUM ADRO PTBA ITMG MEDC PGAS AKRA ESSA BUMI BRMS DEWA GOTO BUKA EMTK SCMA JSMR WIKA PTPP ADHI BSDE CTRA PWON SMRA SMGR INTP AALI LSIP DSNG TAPG JPFA MAIN MLBI ULTJ INKP TKIM SMAR SSIA BEST KIJA MDLN ASRI APLN LPKR DILD BKSL MNCN BMTR MSIN FILM RALS LPPF MAPA MPPA CSAP AUTO GJTL IMAS INDS SMSM ELSA PGEO RAJA RATU CUAN PANI BREN AMMN NCKL MBMA SMDR BIRD ASSA WEHA TAXI BRPT TPIA PTRO CDIA CBDK".split(" ");
function tick(p){for(const[lim,tk]of[[200,1],[500,2],[2000,5],[5000,10],[10000,25]])if(p<lim)return tk;return 50}
const rnd=p=>{const t=tick(p);return Math.round(p/t)*t};
function rsi(c,n=14){if(c.length<n+1)return null;let g=0,l=0;for(let i=c.length-n;i<c.length;i++){const d=c[i]-c[i-1];g+=Math.max(d,0);l+=Math.max(-d,0)}g/=n;l/=n;return l===0?100:100-100/(1+g/l)}
async function analyze(t){
  const r=await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${t}.JK?range=1y&interval=1d&events=div`,{headers:{"User-Agent":"Mozilla/5.0"}});
  const d=await r.json();const res=d.chart.result[0];const ts=res.timestamp,q=res.indicators.quote[0];const divs=res.events&&res.events.dividends?Object.values(res.events.dividends).sort((a,b)=>a.date-b.date):[];const lastDiv=divs[divs.length-1]||null;
  const rows=[];for(let i=0;i<ts.length;i++)if(q.close[i]&&q.volume[i])rows.push([ts[i],q.close[i],q.volume[i],q.high[i],q.low[i],q.open[i]||q.close[i]]);
  const c=rows.map(x=>x[1]),v=rows.map(x=>x[2]),last=c[c.length-1];
  const ma20=c.slice(-20).reduce((a,b)=>a+b)/20,ma50=c.slice(-50).reduce((a,b)=>a+b)/50;
  const vr=v[v.length-1]/(v.slice(-20,-1).reduce((a,b)=>a+b)/19);
  const hi20=Math.max(...rows.slice(-21,-1).map(x=>x[3])),lo20=Math.min(...rows.slice(-20).map(x=>x[4]));
  const hi60=Math.max(...rows.slice(-60).map(x=>x[3])),chg=(last/rows[rows.length-1][5]-1)*100,rr=rsi(c);
  let score=0;const reasons=[],risks=[];
  const mom5=(last/c[c.length-6]-1)*100,mom20=(last/c[c.length-21]-1)*100;
  if(last>ma20&&ma20>ma50){score+=30;reasons.push("Uptrend MA20>MA50")}else if(last>ma20){score+=20;reasons.push("Di atas MA20")}else if(ma20>ma50){score+=10;reasons.push("MA20>MA50")}else risks.push("Di bawah MA20");
  if(vr>=1.5){score+=25;reasons.push(`Volume ${vr.toFixed(1)}x rata-rata`)}else if(vr>=1.2){score+=18;reasons.push(`Volume ${vr.toFixed(1)}x`)}else if(vr>=0.9){score+=10}else if(vr>=0.6){score+=5}else risks.push("Volume sepi");
  const distHi=(hi20-last)/last*100;
  if(last>=hi20*0.99){score+=25;reasons.push("Tembus/dekat high 20 hari")}else if(distHi<=3){score+=18;reasons.push("Dekat high 20 hari")}else if(distHi<=7){score+=10}else if(distHi<=12){score+=5}
  if(rr&&rr>=50&&rr<=70){score+=20;reasons.push(`RSI ${Math.round(rr)} sehat`)}else if(rr&&rr>=40&&rr<50){score+=12}else if(rr&&rr>70&&rr<=75){score+=8;risks.push(`RSI ${Math.round(rr)} mulai panas`)}else if(rr&&rr>75){score-=10;risks.push(`RSI ${Math.round(rr)} overbought`)}else if(rr&&rr>=30&&rr<40){score+=5;risks.push(`RSI ${Math.round(rr)} lemah`)}else if(rr)risks.push(`RSI ${Math.round(rr)} oversold`);
  if(mom5>3){score+=8;reasons.push(`Momentum 5 hari +${mom5.toFixed(1)}%`)}else if(mom5>0){score+=4}else if(mom5<-5){score-=8;risks.push(`Momentum 5 hari ${mom5.toFixed(1)}%`)}
  if(mom20>10){score+=7;reasons.push(`Tren 20 hari +${mom20.toFixed(1)}%`)}else if(mom20>0){score+=3}else if(mom20<-10){score-=7;risks.push(`Tren 20 hari ${mom20.toFixed(1)}%`)}
  score=Math.max(0,Math.min(100,score));
  const entry=rnd(last),target=rnd(Math.max(hi60,last*1.08));let sl=rnd(Math.min(lo20,ma20)*0.99);if(sl>=entry)sl=rnd(entry*0.95);
  const date=new Date(rows[rows.length-1][0]*1000+7*3600*1000).toISOString().slice(0,10);
  return{ticker:t,open:rnd(rows[rows.length-1][5]),close:rnd(last),chg:+chg.toFixed(2),rsi:rr?Math.round(rr):null,vol_ratio:+vr.toFixed(2),volume:v[v.length-1],div_amount:lastDiv?lastDiv.amount:null,div_date:lastDiv?new Date(lastDiv.date*1000+7*3600*1000).toISOString().slice(0,10):null,div_yield:lastDiv?+(lastDiv.amount/last*100).toFixed(2):null,entry,target,sl,rr:entry>sl?+((target-entry)/(entry-sl)).toFixed(2):0,score,reasons,risks,date};
}
export default{async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==="/api/screen"){
    const part=Math.min(3,Math.max(0,parseInt(url.searchParams.get("part")||"0")||0));
    const slice=TICKERS.slice(part*35,(part+1)*35);
    const cache=caches.default;const key=new Request(url.origin+"/api/screen-cache-v13-"+part);
    let hit=await cache.match(key);if(hit)return hit;
    const settled=await Promise.allSettled(slice.map(analyze));
    const out=settled.filter(s=>s.status==="fulfilled").map(s=>s.value).sort((a,b)=>b.score-a.score||b.rr-a.rr);
    const body=JSON.stringify({date:out.length?out.map(o=>o.date).sort().pop():"-",results:out});
    const resp=new Response(body,{headers:{"content-type":"application/json","cache-control":"public, max-age=3600"}});
    await cache.put(key,resp.clone());return resp;
  }
  if(url.pathname==="/api/chart"){
    const t=(url.searchParams.get("t")||"").toUpperCase();
    if(!/^[A-Z0-9]{2,6}$/.test(t))return new Response(JSON.stringify({error:"ticker invalid"}),{status:400,headers:{"content-type":"application/json"}});
    const tf=["1d","3d","7d","15d","30d","6m"].includes(url.searchParams.get("tf"))?url.searchParams.get("tf"):"6m";
    const cfg={"1d":["1y","1d",1],"3d":["1y","1d",3],"7d":["1y","1d",7],"15d":["1y","1d",15],"30d":["1y","1d",30],"6m":["1y","1d",130]}[tf];
    const cache=caches.default;const key=new Request(url.origin+"/api/chart-cache-v8-"+t+"-"+tf);
    let hit=await cache.match(key);if(hit)return hit;
    const r=await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${t}.JK?range=${cfg[0]}&interval=${cfg[1]}&events=div`,{headers:{"User-Agent":"Mozilla/5.0"}});
    const d=await r.json();const res=d.chart&&d.chart.result&&d.chart.result[0];
    if(!res)return new Response(JSON.stringify({error:"data tidak ditemukan"}),{status:404,headers:{"content-type":"application/json"}});
    const ts=res.timestamp,q=res.indicators.quote[0];const rows=[];
    for(let i=0;i<ts.length;i++)if(q.close[i])rows.push([ts[i],q.close[i],q.volume[i]||0,q.high[i],q.low[i],q.open[i]||q.close[i]]);
    const fullRows=rows.slice();
    const c=fullRows.map(x=>x[1]);
    const ma=n=>c.map((_,i)=>i<n-1?null:+(c.slice(i-n+1,i+1).reduce((a,b)=>a+b)/n).toFixed(2));
    const ma20=ma(20),ma50=ma(50),ma200=ma(200);
    const last=c[c.length-1],m20=ma20[ma20.length-1],m50=ma50[ma50.length-1],m200=ma200[ma200.length-1];
    const ema=(arr,n)=>{const k=2/(n+1);let e=arr[0];const out=[e];for(let i=1;i<arr.length;i++){e=arr[i]*k+e*(1-k);out.push(e)}return out};
    const macdArr=ema(c,12).map((v,i)=>v-ema(c,26)[i]);const signalArr=ema(macdArr,9);
    const macd=macdArr[macdArr.length-1],sig=signalArr[signalArr.length-1],rr=rsi(c);
    let pts=0;const reasons=[];
    if(last>m20){pts++;reasons.push("Harga di atas MA20")}else{pts--;reasons.push("Harga di bawah MA20")}
    if(m20>m50){pts++;reasons.push("MA20 di atas MA50 (tren naik)")}else{pts--;reasons.push("MA20 di bawah MA50 (tren turun)")}
    if(m200){if(last>m200){pts++;reasons.push("Harga di atas MA200 (tren panjang naik)")}else{pts--;reasons.push("Harga di bawah MA200 (tren panjang turun)")}}
    if(macd>sig){pts++;reasons.push("MACD di atas signal (momentum naik)")}else{pts--;reasons.push("MACD di bawah signal (momentum turun)")}
    if(rr&&rr>75)reasons.push(`RSI ${Math.round(rr)} overbought, rawan koreksi`);else if(rr&&rr<30)reasons.push(`RSI ${Math.round(rr)} oversold, peluang rebound`);else if(rr)reasons.push(`RSI ${Math.round(rr)} netral-sehat`);
    const verdict=pts>=3?"Cenderung NAIK":pts<=-3?"Cenderung TURUN":"SIDEWAYS / belum jelas";
    const hi60=Math.max(...fullRows.slice(-60).map(x=>x[3])),lo20=Math.min(...fullRows.slice(-20).map(x=>x[4]));
    const entry=rnd(last),target=rnd(Math.max(hi60,last*1.08));let sl=rnd(Math.min(lo20,m20)*0.99);if(sl>=entry)sl=rnd(entry*0.95);
    const divs=(res.events&&res.events.dividends?Object.values(res.events.dividends):[]).sort((a,b)=>b.date-a.date).slice(0,5).map(d=>({amount:d.amount,date:new Date(d.date*1000+7*3600*1000).toISOString().slice(0,10),kind:(()=>{const m=new Date(d.date*1000+7*3600*1000).getUTCMonth()+1;return m>=8?'interim':'final'})()}));
    const view=fullRows.slice(-cfg[2]);const off=fullRows.length-view.length;const body=JSON.stringify({ticker:t,dates:view.map(x=>{const d=new Date(x[0]*1000+7*3600*1000);return cfg[1]==="1d"?d.toISOString().slice(0,10):d.toISOString().slice(5,16).replace("T"," ")}),closes:c.slice(off),opens:view.map(x=>x[5]),highs:view.map(x=>x[3]),lows:view.map(x=>x[4]),ma20:ma20.slice(off),ma50:ma50.slice(off),ma200:ma200.slice(off),last:rnd(last),chg:+((last/fullRows[fullRows.length-1][5]-1)*100).toFixed(2),rsi:rr?Math.round(rr):null,verdict,pts,reasons,entry,target,sl,support:rnd(lo20),resistance:rnd(hi60),dividends:divs,volume:(()=>{const lastDay=new Date(fullRows[fullRows.length-1][0]*1000+7*3600*1000).toISOString().slice(0,10);return fullRows.filter(x=>new Date(x[0]*1000+7*3600*1000).toISOString().slice(0,10)===lastDay).reduce((a,x)=>a+(x[2]||0),0)})()});
    const resp=new Response(body,{headers:{"content-type":"application/json","cache-control":"public, max-age=3600"}});
    await cache.put(key,resp.clone());return resp;
  }
  return env.ASSETS.fetch(req);
}};
