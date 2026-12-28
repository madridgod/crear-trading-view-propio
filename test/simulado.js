const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1366,height:800}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
let fail=false,older=0,socks=[],opens=0;const ms={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5};
const px=t=>90000+4000*Math.sin(t/3e8)+1500*Math.sin(t/4e7)+300*Math.sin(t/7e6);
const bar=(t,m)=>{const o=px(t),c=px(t+m);return[t,o.toFixed(2),(Math.max(o,c)+80).toFixed(2),(Math.min(o,c)-80).toFixed(2),c.toFixed(2),String(100+50*Math.sin(t/1e7)),t+m-1]};
await p.route('https://data-api.binance.vision/**',r=>{if(fail)return r.abort();const u=new URL(r.request().url()),q=u.searchParams,h={'access-control-allow-origin':'*'};let j;
 if(u.pathname.endsWith('klines')){const m=ms[q.get('interval')];let e=+(q.get('endTime')||Date.now());if(q.get('endTime'))older++;e-=e%m;j=[];for(let i=999;i>=0;i--)j.push(bar(e-i*m,m))}
 else if(u.pathname.endsWith('exchangeInfo'))j=q.get('symbol')?{symbols:[{filters:[{filterType:'PRICE_FILTER',tickSize:'0.01000000'}]}]}:{symbols:['BTC','ETH','SOL','LINK','ADA','WBTC'].flatMap(b=>['EUR','USDT'].map(c=>({symbol:b+c,baseAsset:b,quoteAsset:c})))};
 else if(u.pathname.endsWith('24hr'))j=JSON.parse(q.get('symbols')).map((s,i)=>({symbol:s,lastPrice:String(90000/9**i),openPrice:String(89000/9**i)}));
 else {const s=q.get('symbol');if(s&&!/USDT$/.test(s))return r.fulfill({status:400,headers:h,json:{code:-1121}});j=s?{symbol:s}:[{symbol:'SOLUSDT'},{symbol:'LINKUSDT'}]}
 r.fulfill({headers:h,json:j})});
await p.routeWebSocket(/data-stream/,w=>{opens++;socks.push(w)});
const kl=(sym,i,t,c)=>socks.at(-1).send(JSON.stringify({data:{e:'kline',s:sym,k:{t,i,o:'90000',h:'95000',l:'89000',c:String(c),v:'5'}}}));
const ev=x=>p.evaluate(x),ok=(n,v)=>{if(!v)process.exitCode=1;console.log(v?'OK  ':'FAIL',n)};
await p.goto('file://'+require('path').join(__dirname,'../mi-terminal.html'));await p.waitForTimeout(1200);
ok('carga y en vivo',await ev('bars.length>=1000')&&(await p.textContent('#status'))=='En vivo');
// indicadores contra cálculo de referencia
ok('RSI Wilder (ref 70.46/66.25)',await ev(`(()=>{const r=rsi([44.34,44.09,44.15,43.61,44.33,44.83,45.10,45.42,45.84,46.08,45.89,46.03,45.61,46.28,46.28,46.00]);return Math.abs(r[14]-70.46)<.1&&Math.abs(r[15]-66.25)<.1})()`));
ok('SMA/EMA/BB',await ev(`JSON.stringify([sma([1,2,3,4],3),ema([1,2,3,5],3)])==='[[null,null,2,3],[null,null,2,3.5]]'&&Math.abs(bollinger([2,4,4,4,5,5,7,9],8).up[7]-9)<1e-9`));
ok('MACD',await ev(`(()=>{const v=bars.map(b=>b.close),m=macd(v);return m.line[24]===null&&m.line[25]!==null&&m.signal[32]===null&&m.signal[33]!==null})()`));
const T=await ev('bars.at(-1).time*1000'),n=await ev('bars.length');
kl('BTCUSDT','1h',T,94321);await p.waitForTimeout(100);ok('actualiza vela',await ev('bars.at(-1).close===94321')&&await ev('bars.length')==n);
kl('BTCUSDT','1h',T+36e5,94000);await p.waitForTimeout(100);ok('vela nueva',await ev('bars.length')==n+1);
kl('ETHUSDT','1h',T+36e5,1);await p.waitForTimeout(100);ok('ignora otro par',await ev('bars.at(-1).close===94000'));
await p.click('text="MACD"');await p.click('text="Bollinger"');await p.waitForTimeout(400);ok('paneles 3',await ev('chart.panes().length')==3);
await p.screenshot({path:require('os').tmpdir()+'/a.png'});
await p.click('text="RSI"');await p.click('text="MACD"');ok('panel único',await ev('chart.panes().length')==1);
await p.click('text="RSI"');
await ev('chart.timeScale().setVisibleLogicalRange({from:5,to:120})');await p.waitForTimeout(900);
ok('historial antiguo x'+older,older>=1&&await ev('bars.length>1900&&bars.every((b,i)=>!i||b.time>bars[i-1].time)'));
for(const t of ['1m','1D','1S']){await p.click(`#tfs >> text="${t}"`);await p.waitForTimeout(500);ok('tf '+t,(await p.textContent('#status'))=='En vivo')}
await p.fill('#search','link');await p.click('text="Añadir"');await p.waitForTimeout(600);ok('añade link→LINKUSDT, primero en la lista',await ev("st.symbol==='LINKUSDT'&&document.querySelector('#list li').dataset.s==='LINKUSDT'"));
await p.fill('#search','solana');await p.waitForTimeout(100);ok('busca por nombre',(await p.textContent('#results [aria-selected=true] span'))==='SOL / USDT');
await p.fill('#search','AAPL');await p.waitForTimeout(100);ok('aviso sin resultados',/Sin resultados/.test(await p.textContent('#results')));await p.fill('#search','');
await p.click('[aria-label="Quitar ADAUSDT"]');await p.waitForTimeout(200);
await p.reload();await p.waitForTimeout(800);ok('persistencia',await ev("st.symbol==='LINKUSDT'&&st.tf==='1w'&&!st.watch.includes('ADAUSDT')"));
const o=opens;await socks.at(-1).close();await p.waitForTimeout(1800);ok('reconecta',opens>o&&(await p.textContent('#status'))=='En vivo');
await p.setViewportSize({width:390,height:800});await p.waitForTimeout(400);ok('sin desborde móvil',await ev('document.documentElement.scrollWidth<=390'));console.log(await ev("document.documentElement.scrollWidth+' '+[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>391&&!e.closest('aside')).slice(0,6).map(e=>e.tagName+e.id+Math.round(e.getBoundingClientRect().right))"));await p.screenshot({path:require('os').tmpdir()+'/m.png'});
fail=true;await p.click('#tfs >> text="1h"');await p.waitForTimeout(400);ok('error visible',await p.isVisible('#msg'));fail=false;await p.click('#retry');await p.waitForTimeout(600);ok('reintento',await ev('bars.length>=1000')&&!await p.isVisible('#msg'));
console.log('errores:',errs);if(errs.length)process.exitCode=1;await b.close()})()
