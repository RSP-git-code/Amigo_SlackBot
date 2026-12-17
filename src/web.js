// A tiny local web page for the breather: a full-screen, website-style loading animation done purely in CSS
// (a drip coffee maker brewing into a glass mug, steam, a countdown). Esc or any key closes it.
// Served from this laptop only (127.0.0.1), static, no cookies, no data about the user.
const http = require('http');
const { spawn } = require('child_process');

function page(minutes = 5) {
  const secs = Math.min(30, Math.max(1, Math.round(minutes))) * 60;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Time for a breather</title>
<style>
:root{--cream:#FFF4E2;--ink:#0A0E1C;--navy:#1A2342;--espresso:#4A2A18;--bean:#8A5230;--beanD:#5E3419;--gold:#FFD66B;--pink:#FF9AA9;--cof1:#6b4529;--cof2:#2F190D}
*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;font-family:"Segoe UI","Trebuchet MS",system-ui,sans-serif;color:var(--espresso)}
body{color:var(--cream);background:radial-gradient(circle at 50% 46%,#1D2748,var(--ink) 80%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
.blob{position:fixed;border-radius:50%;filter:blur(60px);opacity:.22;background:#3d52d5}
.b1{width:340px;height:340px;left:-80px;top:-60px}.b2{width:420px;height:420px;right:-120px;bottom:-140px;background:#ff9d4d;opacity:.12;animation:drift 9s ease-in-out infinite alternate}
@keyframes drift{to{transform:translate(-40px,-30px)}}
h1{font-size:clamp(34px,5.4vw,60px);font-weight:900;letter-spacing:-.5px;-webkit-text-stroke:10px var(--ink);paint-order:stroke fill;text-shadow:0 0 28px rgba(255,190,120,.35);animation:pop .7s cubic-bezier(.2,1.7,.4,1) .15s both;position:relative;height:1.15em;min-width:12em;text-align:center}
h1 span{position:absolute;inset:0;white-space:nowrap}
h1 .t2{animation:swapIn .6s cubic-bezier(.2,1.7,.4,1) 10.2s both}
h1 .t1{animation:swapOut .35s ease 10s both}
@keyframes pop{from{transform:scale(0) rotate(-6deg)}to{transform:scale(1)}}
@keyframes swapOut{to{transform:scale(0);opacity:0}}
@keyframes swapIn{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
/* the scene is drawn at a fixed 600x520 and scaled to fit the window */
.stage{position:relative;width:600px;height:520px}
.scene{position:absolute;left:0;top:0;width:600px;height:520px;transform-origin:0 0;animation:sceneIn .8s cubic-bezier(.2,1.5,.4,1) .3s both}
@keyframes sceneIn{from{opacity:0;transform:var(--sc) translateY(40px)}to{opacity:1;transform:var(--sc)}}
.scene>*{position:absolute}
.table{left:-40px;top:470px;width:680px;height:44px;background:linear-gradient(#323A5E,#1E2440);border-radius:10px;box-shadow:0 -2px 0 rgba(160,180,255,.28),0 14px 30px rgba(0,0,0,.45)}
.cupShadow{left:326px;top:458px;width:186px;height:22px;border-radius:50%;background:rgba(0,0,0,.55);filter:blur(7px)}
.warm{left:120px;top:110px;width:600px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(255,170,90,.26),rgba(255,170,90,0) 68%);opacity:0;animation:warm 4s ease-out 5s both}
@keyframes warm{to{opacity:1}}
/* clear glass mug that fills up */
.mug{left:330px;top:270px;width:170px;height:200px;border:6px solid rgba(255,255,255,.9);border-top:none;border-radius:0 0 36px 36px;background:linear-gradient(90deg,rgba(255,255,255,.34),rgba(255,255,255,.1) 40%,rgba(255,255,255,.22));box-shadow:inset 0 0 0 1px rgba(190,150,110,.35);overflow:hidden;z-index:3}
.mug:after{content:"";position:absolute;left:12%;top:8%;width:9%;height:70%;border-radius:10px;background:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,0));z-index:2}
.fill{left:0;right:0;bottom:0;position:absolute;height:0;background:linear-gradient(var(--cof1),var(--cof2) 70%);animation:fill 4.8s linear 5s both}
.fill:before{content:"";position:absolute;left:0;right:0;top:-2px;height:10px;background:#A8703F;border-radius:50%/100%;opacity:.9;animation:wob 1.1s ease-in-out infinite alternate}
@keyframes fill{to{height:152px}}
@keyframes wob{from{transform:scaleX(1.02) translateY(0)}to{transform:scaleX(.98) translateY(2px)}}
.handle{left:496px;top:318px;width:64px;height:92px;border:13px solid rgba(255,255,255,.92);border-left:none;border-radius:0 52px 52px 0;box-shadow:0 0 0 1px rgba(190,150,110,.3);z-index:3}
/* drip coffee maker: column, brew head with a water window, spout and a status light */
.col{left:226px;top:96px;width:84px;height:374px;border-radius:18px 0 0 6px;background:linear-gradient(90deg,#59639A,#3B4470 55%,#2A3158);box-shadow:inset 3px 0 0 rgba(255,255,255,.18),0 14px 30px rgba(0,0,0,.4);z-index:2}
.head{left:226px;top:96px;width:262px;height:112px;border-radius:22px 22px 14px 14px;background:linear-gradient(#6A75B0,#454F85 60%,#363E6E);box-shadow:inset 0 3px 0 rgba(255,255,255,.22),0 10px 22px rgba(0,0,0,.45);z-index:4}
.win{left:250px;top:112px;width:92px;height:60px;border-radius:10px;background:rgba(10,14,28,.55);border:3px solid rgba(255,255,255,.55);overflow:hidden;z-index:5}
.win i{position:absolute;left:0;right:0;bottom:0;height:100%;background:linear-gradient(#7fb4ff,#3f77d4);opacity:.9;animation:water 4.8s linear 5s both}
@keyframes water{from{height:100%}to{height:10%}}
.led{left:452px;top:122px;width:14px;height:14px;border-radius:50%;background:#5b6390;z-index:5;animation:led 1s ease 4.6s both}
@keyframes led{to{background:#ffb34d;box-shadow:0 0 14px 4px rgba(255,170,70,.8)}}
.knob{left:366px;top:126px;width:60px;height:34px;border-radius:17px;background:#2A3158;box-shadow:inset 0 2px 0 rgba(255,255,255,.18);z-index:5;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;letter-spacing:.14em;color:#cfd6ff}
.nozzle{left:392px;top:206px;width:40px;height:16px;border-radius:0 0 12px 12px;background:linear-gradient(#2A3158,#1B2040);z-index:4}
.stream{left:411px;top:220px;width:9px;height:0;border-radius:5px;background:linear-gradient(90deg,#4a2c18,#6b4529 45%,#3a2113);z-index:5;opacity:0;animation:stream 4.8s linear 5s both}
@keyframes stream{0%{height:0;opacity:0}5%{height:240px;opacity:1}94%{height:96px;opacity:1}100%{height:60px;opacity:0}}
/* steam, glow and sparkles after the pour */
.steam{top:204px;width:20px;height:74px;border-radius:50%;background:linear-gradient(rgba(255,255,255,.9),rgba(255,255,255,0));filter:blur(7px);opacity:0;z-index:4;animation:steam 2.8s ease-out infinite both}
.st1{left:372px;animation-delay:9.9s}.st2{left:412px;animation-delay:10.8s}.st3{left:452px;animation-delay:10.3s}
@keyframes steam{0%{opacity:0;transform:translateY(40px) scaleX(.8)}30%{opacity:.85}100%{opacity:0;transform:translateY(-50px) scaleX(1.5)}}
.star{width:34px;height:34px;z-index:8;background:var(--gold);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);opacity:0;animation:twinkle 1.6s ease-in-out infinite}
.s1{left:300px;top:80px;animation-delay:10s}.s2{left:560px;top:150px;animation-delay:10.5s}.s3{left:20px;top:200px;animation-delay:10.2s}.s4{left:540px;top:380px;animation-delay:10.8s}.s5{left:210px;top:120px;animation-delay:10.4s}
@keyframes twinkle{0%,100%{opacity:0;transform:scale(.2) rotate(0)}50%{opacity:1;transform:scale(1) rotate(45deg)}}
.timer{text-align:center;font-size:clamp(28px,4vw,44px);font-weight:900;font-variant-numeric:tabular-nums;animation:pop .6s cubic-bezier(.2,1.7,.4,1) 1s both}
.timer small{display:block;font-size:.34em;font-weight:600;opacity:.7;letter-spacing:.03em}
.hint{font-size:15px;opacity:.7;animation:pop .6s ease 1.4s both}
kbd{border:2px solid var(--cream);border-radius:6px;padding:1px 7px;font-weight:700;background:rgba(255,244,226,.12);color:var(--cream)}
.done h1 .t2{animation:none;opacity:1;transform:none}.done h1 .t1{display:none}
</style></head><body>
<div class="blob b1"></div><div class="blob b2"></div>
<h1><span class="t1">Time for a breather</span><span class="t2">You've earned it</span></h1>
<div class="stage" id="stage"><div class="scene" id="scene">
  <div class="warm"></div><div class="table"></div><div class="cupShadow"></div>
  <div class="mug"><div class="fill"></div></div><div class="handle"></div>
  <div class="stream"></div>
  <div class="col"></div><div class="head"></div><div class="win"><i></i></div><div class="led"></div><div class="knob">BREW</div><div class="nozzle"></div>
  <i class="steam st1"></i><i class="steam st2"></i><i class="steam st3"></i>
  <i class="star s1"></i><i class="star s2"></i><i class="star s3"></i><i class="star s4"></i><i class="star s5"></i>
</div></div>
<div class="timer"><span id="t">${Math.floor(secs / 60)}:00</span><small>breather left, step away from the screen</small></div>
<div class="hint">Press <kbd>Esc</kbd> or any key to close</div>
<script>
var left=${secs},t=document.getElementById('t'),st=document.getElementById('stage'),sc=document.getElementById('scene');
function fit(){var k=Math.min(innerWidth*.92/600,(innerHeight-270)/520);k=Math.max(.35,Math.min(k,1.3));st.style.width=600*k+'px';st.style.height=520*k+'px';var v='scale('+k+')';sc.style.setProperty('--sc',v);sc.style.transform=v}
fit();addEventListener('resize',fit);
function fmt(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
var iv=setInterval(function(){left--;t.textContent=fmt(Math.max(left,0));if(left<=0){clearInterval(iv);document.body.className='done';t.textContent='Welcome back!'}},1000);
function bye(){try{window.close()}catch(e){}document.body.innerHTML='<h1 style="margin:auto;font-size:40px;-webkit-text-stroke:0;color:#FFF4E2">Enjoy your break. You can close this tab. â˜•</h1>'}
addEventListener('keydown',function(e){if(e.key!=='F5'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)bye()});
</script></body></html>`;
}

function start(port = 3939) {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/' || u.pathname === '/breather') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(page(parseInt(u.searchParams.get('min'), 10) || 5));
    }
    res.writeHead(404); res.end('Not found');
  });
  server.on('error', e => console.warn('[web] breather page unavailable:', e.code || e.message));
  server.listen(port, '127.0.0.1', () => console.log(`[web] breather page: http://localhost:${port}/breather`));
  return server;
}
const urlFor = (port = 3939, minutes = 5) => `http://localhost:${port}/breather?min=${minutes}`;
// Opens the page in the default browser. Only the fixed local URL is ever passed. Meant for a single-laptop demo (config: breather_autoopen).
function openInBrowser(url) {
  if (!/^http:\/\/localhost:\d+\/breather(\?min=\d+)?$/.test(url)) return false;
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(cmd, args, { stdio: 'ignore', detached: true }).unref(); return true; } catch { return false; }
}
module.exports = { start, page, urlFor, openInBrowser };
