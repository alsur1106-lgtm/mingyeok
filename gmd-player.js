/* GMD 엔터테인먼트 공용: 닉네임 · 점수 등록 · 순위표
   - 서버: 모의투자 아레나와 같은 구글 Apps Script (action=gscore / grank / rank)
   - 닉네임은 아레나와 공유: 아레나에 로그인돼 있으면 그 닉네임·열쇠를 그대로 씀 */
window.GMD = (() => {
  "use strict";
  const BACKEND = "https://script.google.com/macros/s/AKfycbz5_NZjWmz-nDvOvvYInWvhuBxo7fjDGMOETXhqMBO6hKPHe19Alt1_PNq_LVadXWdD/exec";
  const LS = "gmd_player_v1", ARENA_LS = "gmd_arena_v1";

  function player(){
    try { const o = JSON.parse(localStorage.getItem(LS) || "null"); if (o && o.nick && o.key) return o; } catch (e) {}
    try { const a = JSON.parse(localStorage.getItem(ARENA_LS) || "null"); if (a && a.key && a.S && a.S.nick) return { nick: a.S.nick, key: a.key, arena: true }; } catch (e) {}
    return null;
  }
  function newKey(){
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  }
  const validNick = n => typeof n === "string" && n.length >= 2 && n.length <= 12 && !/[<>&"']/.test(n);

  async function post(o){
    const r = await fetch(BACKEND, { method: "POST", body: JSON.stringify(o) });
    const j = await r.json();
    if (j && !j.ok && !j.error) j.error = "old";     /* 게임 기능이 없는 예전 서버 */
    return j;
  }
  /* 점수 등록. 닉네임이 없으면 {ok:false, error:"nonick"} */
  async function submit(game, score, meta){
    const p = player();
    if (!p) return { ok: false, error: "nonick" };
    try { return await post({ action: "gscore", game, nick: p.nick, key: p.key, score: Math.floor(score), meta: meta || {} }); }
    catch (e) { return { ok: false, error: "net" }; }
  }
  /* 처음 닉네임 정하기 (점수와 함께 등록). 성공하면 이 기기에 저장 */
  async function register(nick, game, score, meta){
    nick = String(nick || "").trim();
    if (!validNick(nick)) return { ok: false, error: "bad" };
    const p = { nick, key: newKey() };
    let r;
    try { r = await post({ action: "gscore", game, nick, key: p.key, score: Math.floor(score || 0), meta: meta || {} }); }
    catch (e) { return { ok: false, error: "net" }; }
    if (r && r.ok) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) {} }
    return r;
  }
  /* 순위표. 서버가 아직 게임 기능을 모르면 {ok:false, error:"old"} */
  async function rank(game){
    try {
      const r = await fetch(BACKEND + "?action=" + (game === "arena" ? "rank" : "grank&game=" + game) + "&t=" + Date.now(), { cache: "no-store" });
      const j = await r.json();
      if (!j.ok) return { ok: false, error: "old" };
      let rows = j.rows || [];
      if (game === "arena") rows = rows.filter(x => x.capital > 0).sort((a, b) => b.ret - a.ret).map(x => ({ nick: x.nick, score: x.ret, meta: { equity: x.equity, liq: x.liq } }));
      return { ok: true, rows };
    } catch (e) { return { ok: false, error: "net" }; }
  }
  function errText(e){
    return e === "taken" ? "이미 다른 사람이 쓰는 닉네임이에요" : e === "bad" ? "닉네임은 2~12자, 특수문자 < > & \" ' 는 안 돼요"
      : e === "old" ? "순위표 서버 업데이트 전이에요 (관리자 작업 필요)" : e === "net" ? "서버에 연결하지 못했어요" : "등록하지 못했어요";
  }
  /* ---------- 게임 끝 화면용 "점수 등록 상자" ---------- */
  let styled = false;
  function css(){
    if (styled) return; styled = true;
    const st = document.createElement("style");
    st.textContent = `.gmd-sb{margin:12px 0 4px;padding:12px;border-radius:14px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.12);font-size:13px;line-height:1.5;text-align:center}
      .gmd-sb b{color:#ffd166}.gmd-sb .r{font-size:15px;font-weight:800;margin-top:2px}
      .gmd-sb input{width:100%;margin-top:8px;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:16px;text-align:center}
      .gmd-sb button{width:100%;margin-top:8px;padding:10px;border:0;border-radius:10px;cursor:pointer;font:inherit;font-weight:800;color:#0b1530;background:linear-gradient(120deg,#5ff0a8,#5fd0ff)}
      .gmd-sb .e{color:#ff9a9a;font-size:12px;min-height:16px;margin-top:6px}.gmd-sb a{color:#9fc0ff;font-size:12px}`;
    document.head.appendChild(st);
  }
  function mk(t, c, x){ const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  async function place(game, nick){
    const r = await rank(game);
    if (!r.ok) return null;
    const i = r.rows.findIndex(x => String(x.nick).toLowerCase() === String(nick).toLowerCase());
    return i < 0 ? null : { pos: i + 1, total: r.rows.length };
  }
  function scoreBox(game, score, meta){
    css();
    const box = mk("div", "gmd-sb");
    const link = () => { const a = mk("a", null, "순위표 전체 보기 →"); a.href = "./play.html?rank=" + game; return a; };
    async function send(){
      box.textContent = "순위표에 등록하는 중…";
      show(await submit(game, score, meta));
    }
    async function show(r){
      box.textContent = "";
      if (!r.ok) {
        if (r.error === "nonick") return askNick();
        box.append(mk("div", "e", errText(r.error))); return;
      }
      const p = player(), pl = await place(game, p.nick);
      box.append(mk("div", null, "👤 " + p.nick + (r.improved ? " · 내 최고 기록 갱신!" : " · 최고 " + Number(r.best).toLocaleString("ko-KR") + "점")));
      if (pl) box.append(mk("div", "r", "🏆 " + pl.total + "명 중 " + pl.pos + "위"));
      box.append(link());
    }
    function askNick(){
      box.textContent = "";
      box.append(mk("div", null, "닉네임을 정하면 순위표에 올라가요"));
      const inp = mk("input"); inp.maxLength = 12; inp.placeholder = "닉네임 (2~12자)";
      const btn = mk("button", null, "등록하기"); btn.type = "button";
      const err = mk("div", "e");
      btn.addEventListener("click", async () => {
        btn.disabled = true; btn.textContent = "확인 중…";
        const r = await register(inp.value, game, score, meta);
        btn.disabled = false; btn.textContent = "등록하기";
        if (!r.ok) { err.textContent = errText(r.error); return; }
        box.textContent = "순위 확인 중…"; show(r);
      });
      inp.addEventListener("keydown", e => { if (e.key === "Enter") btn.click(); e.stopPropagation(); });
      box.append(inp, btn, err);
    }
    send();
    return box;
  }

  return { player, submit, register, rank, validNick, errText, scoreBox };
})();
