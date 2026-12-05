/* GMD 엔터테인먼트 배경음악 + 화면 틀 (fun.html 과 어드민 위 오버레이에서 같이 씀)
   GMDBGM.mount({ host, start, audio, onExit })
   - host  : 틀을 넣을 요소 (iframe 과 음악 버튼이 들어감)
   - start : 처음 열 페이지 (play.html 등)
   - audio : 이미 재생을 시작한 <audio> (어드민 버튼 터치 순간에 시작한 것), 없으면 새로 만듦
   - onExit: 엔터 밖(어드민)으로 나갈 때 부를 함수, 없으면 그 주소로 이동 */
window.GMDBGM = (() => {
  "use strict";
  const PAGES = ["play.html", "game.html", "story.html", "fortune.html", "arena.html"];
  const TRACKS = [
    { src: "./bgm/delivery-coupang.mp3", title: "배송 배송 쿠팡 배송" },
    { src: "./bgm/delivery-battlefield.mp3", title: "배송 전쟁터" }
  ];
  const CSS = `
  .gb-view{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#0b1530}
  .gb-mu{position:absolute;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:50;display:flex;align-items:center;gap:6px;
    padding:5px;border-radius:999px;background:rgba(12,20,44,.72);border:1px solid rgba(255,255,255,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
    color:#fff;box-shadow:0 8px 22px -10px rgba(0,0,0,.6);font-family:"Pretendard Variable","Pretendard",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
  .gb-mu button{border:0;cursor:pointer;color:#fff;font:inherit;background:transparent;padding:0}
  .gb-disc{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:16px;background:conic-gradient(from 0deg,#ffb347,#ff6fa8,#8f7bff,#5fd0ff,#ffb347)!important}
  .gb-mu.playing .gb-disc{animation:gbSpin 3.2s linear infinite}
  @keyframes gbSpin{to{transform:rotate(1turn)}}
  .gb-disc span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#0e1838}
  .gb-info{display:none;align-items:center;gap:4px;padding-right:6px}
  .gb-mu.open .gb-info{display:flex}
  .gb-ttl{max-width:150px;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .gb-ctl{width:30px;height:30px;border-radius:50%;font-size:14px;background:rgba(255,255,255,.1)!important}
  .gb-bars{display:inline-flex;gap:2px;align-items:flex-end;height:12px;margin-right:2px}
  .gb-bars i{width:3px;height:4px;border-radius:2px;background:#5ff0a8}
  .gb-mu.playing .gb-bars i{animation:gbEq .9s ease-in-out infinite}
  .gb-mu.playing .gb-bars i:nth-child(2){animation-delay:.15s}.gb-mu.playing .gb-bars i:nth-child(3){animation-delay:.3s}
  @keyframes gbEq{50%{height:12px}}
  .gb-hint{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:49;padding:9px 14px;border-radius:999px;
    background:rgba(12,20,44,.85);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:13px;font-weight:600;white-space:nowrap;pointer-events:none;
    font-family:"Pretendard Variable","Pretendard",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
  @media (prefers-reduced-motion: reduce){.gb-mu *{animation:none!important}}`;

  const pos = () => { try { const o = JSON.parse(sessionStorage.getItem("gmdBgmPos") || "null"); if (o && TRACKS[o.i]) return o; } catch (e) {} return { i: 0, t: 0 }; };
  const wanted = () => { try { return localStorage.getItem("gmdBgm") !== "off"; } catch (e) { return true; } };

  /* 버튼을 누른 그 순간(사용자 터치 안)에 불러야 소리가 바로 나옴 */
  function startAudio(){
    const st = pos(), au = new Audio(TRACKS[st.i].src);
    au.preload = "auto"; au.volume = .55; au.dataset.i = st.i;
    if (wanted()) { const p = au.play(); if (p && p.catch) p.catch(() => {}); }
    if (st.t > 1) au.addEventListener("loadedmetadata", function f(){ au.removeEventListener("loadedmetadata", f); try { au.currentTime = Math.min(st.t, au.duration - 1); } catch (e) {} });
    return au;
  }
  function safePage(p){
    if (!p) return "play.html";
    return PAGES.includes(String(p).split(/[?#]/)[0]) ? p : "play.html";
  }

  function mount(o){
    if (!document.getElementById("gb-css")) { const s = document.createElement("style"); s.id = "gb-css"; s.textContent = CSS; document.head.appendChild(s); }
    const host = o.host, au = o.audio || startAudio();
    let i = +(au.dataset.i || 0), wantOn = wanted(), timer = 0, hiddenPause = false;
    const view = document.createElement("iframe");
    view.className = "gb-view"; view.title = "엔터테인먼트"; view.allow = "autoplay; fullscreen; clipboard-write";
    view.src = "./" + safePage(o.start);
    const mu = document.createElement("div"); mu.className = "gb-mu";
    mu.innerHTML = '<button class="gb-disc" type="button" aria-label="배경음악 메뉴"><span>🎵</span></button><div class="gb-info"><span class="gb-bars" aria-hidden="true"><i></i><i></i><i></i></span>'
      + '<span class="gb-ttl"></span><button class="gb-ctl" data-a="play" type="button" aria-label="재생/일시정지">⏸</button><button class="gb-ctl" data-a="next" type="button" aria-label="다음 곡">⏭</button></div>';
    const hint = document.createElement("div"); hint.className = "gb-hint"; hint.hidden = true; hint.textContent = "🎵 화면을 한 번 누르면 음악이 나와요";
    host.append(view, mu, hint);
    const q = s => mu.querySelector(s);

    function ui(){
      const p = !au.paused;
      mu.classList.toggle("playing", p);
      q('[data-a="play"]').textContent = p ? "⏸" : "▶";
      q(".gb-disc span").textContent = p ? "🎵" : "🔇";
      q(".gb-ttl").textContent = TRACKS[i].title;
      if (p) hint.hidden = true;
    }
    function play(){ const p = au.play(); return (p && p.then ? p : Promise.resolve()).then(() => { ui(); return true; }, () => { ui(); return false; }); }
    function setTrack(n){ i = n; au.dataset.i = n; au.src = TRACKS[n].src; ui(); }
    function save(){ try { sessionStorage.setItem("gmdBgmPos", JSON.stringify({ i, t: au.currentTime || 0 })); } catch (e) {} }
    function kick(){ if (wantOn && au.paused) play(); }
    function setWant(v){ wantOn = v; try { localStorage.setItem("gmdBgm", v ? "on" : "off"); } catch (e) {} }

    const onEnded = () => { setTrack((i + 1) % TRACKS.length); play(); };
    const onVis = () => {
      if (document.hidden) { if (!au.paused) { hiddenPause = true; au.pause(); } }
      else if (hiddenPause) { hiddenPause = false; play(); }
    };
    au.addEventListener("ended", onEnded); au.addEventListener("play", ui); au.addEventListener("pause", ui);
    document.addEventListener("visibilitychange", onVis);
    host.addEventListener("pointerdown", kick, true);
    timer = setInterval(() => { if (!au.paused) save(); }, 1500);

    q(".gb-disc").addEventListener("click", () => { mu.classList.toggle("open"); kick(); });
    q('[data-a="play"]').addEventListener("click", () => { if (au.paused) { setWant(true); play(); } else { setWant(false); au.pause(); } });
    q('[data-a="next"]').addEventListener("click", () => { setWant(true); setTrack((i + 1) % TRACKS.length); play(); });

    function exit(href){
      save(); au.pause(); clearInterval(timer);
      au.removeEventListener("ended", onEnded); document.removeEventListener("visibilitychange", onVis);
      if (o.onExit) o.onExit(href); else location.href = href;
    }
    view.addEventListener("load", () => {
      let w; try { w = view.contentWindow; w.document; } catch (e) { return; }
      const path = w.location.pathname.split("/").pop() || "";
      if (!PAGES.includes(path)) { exit(w.location.href); return; }       /* 어드민 등 엔터 밖으로 나감 */
      if (o.onPage) o.onPage(path + w.location.search + w.location.hash, w.document.title);
      w.document.addEventListener("pointerdown", kick, { capture: true, passive: true });
      w.document.addEventListener("keydown", kick, true);
      w.document.addEventListener("click", e => {
        const a = e.target.closest && e.target.closest("a[href]");
        if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (a.target === "_top") { e.preventDefault(); exit(a.href); return; }   /* '← 어드민' 같은 바깥 링크 */
        if (a.target && a.target !== "_self") return;
        const u = new URL(a.href, w.location.href);
        if (u.origin !== w.location.origin || (u.pathname === w.location.pathname && u.hash)) return;
        e.preventDefault(); w.location.replace(u.href);       /* 안쪽 이동은 방문 기록을 안 쌓음 → 폰 '뒤로'가 엔터를 닫음 */
      });
    });

    ui();
    if (wantOn) setTimeout(() => { if (au.paused) play().then(ok => { if (!ok) { hint.hidden = false; setTimeout(() => hint.hidden = true, 6000); } }); }, 400);
    return { exit, audio: au, view };
  }
  return { mount, startAudio, safePage };
})();
