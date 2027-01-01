// Эскизы трёх экранов. Рисует картинку внутри настоящего #miniStage; правил и движения здесь нет.
const A = (...names) => freshIds(names.map(n => SK_ART[n]).join("@@")).split("@@");
const box = (x, y, w, html, extra = "") => `<div class="sk-abs" style="left:${x}px;top:${y}px;width:${w}px;${extra}">${html}</div>`;
const seal = (mood = "") => miniSealHtml(mood);
const fishArt = (w, flip, c = 0) => `<div style="--fish:${MINI_FISH_COLORS[c][0]};--fish-deep:${MINI_FISH_COLORS[c][1]};width:${w}px;${flip ? "transform:scaleX(-1)" : ""}">${miniArt("fish")}</div>`;
const headArt = () => `<svg viewBox="0 0 260 220"><use href="#sausage-head"/></svg>`;
const hud = (pct, n) => `<div class="sk-top"><div class="sk-way"><i style="width:${pct}%"></i><em>${A("flag")[0]}</em><b style="left:${pct}%">${headArt()}</b></div><div class="sk-fish">${miniArt("fish")}${n}</div></div>`;
const ARROW = `<svg viewBox="0 0 22 24"><path d="M18 3L4 12L18 21Z" fill="#fff" stroke="#17324f" stroke-width="3" stroke-linejoin="round"/></svg>`;
const finger = (x, y, dir) => `<div class="sk-finger ${dir}" style="left:${x}px;top:${y}px">${dir ? ARROW + ARROW : ""}</div>`;
const say = (x, y, text) => `<div class="sk-say" style="left:${x}px;top:${y}px">${text}</div>`;

// ── Горка: одна точка схода. z = 1 у нижнего края, дальше больше; u от -1 до 1 поперёк жёлоба.
function slideScene(stage, mode) {
  const w = stage.clientWidth, h = stage.clientHeight, hz = h * .29, half = Math.min(w * .6, h * .62), cx = w / 2;
  const P = (u, z) => [cx + u * half / z, hz + (h - hz) / z];
  const pt = (u, z) => P(u, z).map(v => v.toFixed(1)).join(" ");
  const far = 46;
  let s = "", things = [];
  s += `<path d="M0 ${hz}H${w}V${h}H0Z" fill="#f3faff"/>`;
  // пятна снега по берегам
  for (let z = 1.1; z < 9; z *= 1.34) for (const k of [-1, 1]) s += `<path d="M${pt(k * 1.75, z)}Q${pt(k * 2.3, z * 1.02)} ${pt(k * 2.8, z * .97)}" fill="none" stroke="#c3def2" stroke-width="${7 / z}" stroke-linecap="round"/>`;
  s += `<path d="M${pt(-1.22, .9)}L${pt(-1.22, far)}H${P(1.22, far)[0]}L${pt(1.22, .9)}Z" fill="#fff" stroke="#17324f" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<path d="M${pt(-1.05, .9)}L${pt(-1.05, far)}H${P(1.05, far)[0]}L${pt(1.05, .9)}Z" fill="url(#skIce)"/>`;
  s += `<path d="M${pt(-1.05, .9)}L${pt(-1.05, far)}L${pt(-.86, far)}L${pt(-.86, .9)}ZM${pt(1.05, .9)}L${pt(1.05, far)}L${pt(.86, far)}L${pt(.86, .9)}Z" fill="#6fb0e0" opacity=".45"/>`;
  for (const u of [-.42, .06, .5]) s += `<path d="M${pt(u, .9)}L${pt(u, far)}" stroke="#fff" stroke-width="2.5" opacity=".55"/>`;
  for (const [u, z] of [[-.6, 1.12], [.35, 1.7], [-.3, 2.3], [.62, 3], [.1, 1.3]]) s += `<path d="M${pt(u - .12, z)}Q${pt(u, z * 1.03)} ${pt(u + .12, z)}" fill="none" stroke="#fff" stroke-width="${6 / z}" opacity=".85" stroke-linecap="round"/>`;
  const crack = (z1, z2) => {
    const n = 9, a = [], b = [];
    for (let i = 0; i <= n; i++) { const u = -1.05 + 2.1 * i / n, j = i % 2 ? .035 : -.02; a.push(pt(u, z1 * (1 + j))); b.unshift(pt(u, z2 * (1 - j))); }
    s += `<path d="M${a.join("L")}L${b.join("L")}Z" fill="url(#skWater)" stroke="#17324f" stroke-width="${6.5 / z2 + .8}" stroke-linejoin="round"/>`;
    s += `<path d="M${b.slice(1, -1).join("L")}" fill="none" stroke="#fff" stroke-width="${7 / z2}" transform="translate(0 ${-5 / z2})" stroke-linejoin="round"/>`;
    for (const u of [-1.13, 1.13]) { const [x, y] = P(u, z1), k = h * .2 / z1; things.push([z1, box(x - k * .2, y - k, k * .62, A("flag")[0])]); }
  };
  const boost = (u, z) => { for (let i = 0; i < 3; i++) { const a = z * (1 + i * .11), d = .17;
    s += `<path d="M${pt(u - d, a)}L${pt(u, a * 1.1)}L${pt(u + d, a)}L${pt(u + d, a * 1.05)}L${pt(u, a * 1.16)}L${pt(u - d, a * 1.05)}Z" fill="#3fdcae" stroke="#17324f" stroke-width="${3.4 / z + .8}" stroke-linejoin="round"/>`; } };
  const drift = (u, z, k = .62) => { const [x, y] = P(u, z), W = half * k / z; things.push([z, box(x - W / 2, y - W * .4, W, A("drift")[0])]); };
  const fish = (u, z, up = 0, c = 0) => { const [x, y] = P(u, z), W = half * .27 / z; things.push([z, box(x - W / 2, y - W * .8 - up * h / z, W, fishArt(W, false, c))]); };
  for (const [u, z] of [[-1.62, 1.55], [1.66, 1.9], [-1.7, 2.6], [1.6, 3.3], [-1.6, 4.4], [1.7, 5.4], [-2.6, 2.1], [2.7, 2.5], [-3, 3.5], [3.1, 4], [-1.65, 7], [1.65, 8]]) { const [x, y] = P(u, z), W = h * .26 / z; things.push([z, box(x - W / 2, y - W * 1.3, W, A("pine")[0])]); }

  const sealW = Math.min(w * .4, h * .34), at = (u, z, up = 0, tilt = 0, mood = "") => {
    const [x, y] = P(u, z), [back, front] = A("tube-back", "tube-front"), T = sealW * 1.02;
    const sh = `<div class="sk-abs" style="left:${x - T / 2}px;top:${y - T * .16}px;width:${T}px;height:${T * .24}px;border-radius:50%;background:#17324f;opacity:${up ? .2 : .25}"></div>`;
    things.push([z, sh + `<div class="sk-abs" style="left:${x - T / 2}px;top:${y - T * .4 - up}px;width:${T}px;transform:rotate(${tilt}deg);transform-origin:50% 90%">
      ${back}<div class="sk-abs" style="left:9%;bottom:${T * .07}px;width:${sealW * .88}px">${seal(mood)}</div><div class="sk-abs" style="left:0;top:0;width:100%">${front}</div></div>`]);
    return [x, y - T * .4 - up, T];
  };
  let over = "";
  if (mode === "ride") {
    fish(.52, 1.78); fish(.48, 2.1, 0, 2); fish(.36, 2.5); fish(.18, 3, 0, 1); crack(3.5, 4.25); boost(.05, 5.2); drift(-.52, 2.15); drift(.5, 6.6, .55);
    at(.22, 1.22, 0, 9, "");
    over = hud(34, 4) + finger(w * .27, h - 40, "h");
  } else if (mode === "jump") {
    crack(1.22, 1.62); fish(.52, 1.45, .2); fish(.66, 1.75, .25, 2); fish(.55, 2.3, .22, 1); drift(-.5, 3.4); boost(.3, 4.2);
    const [x, y] = at(-.1, 1.3, h * .15, -8, "happy"); over = hud(58, 7) + say(x - sealW * .95, y - sealW * .62, "Хоп!") + finger(w * .8, h - 44, "");
  } else {
    crack(1.15, 1.62); drift(.5, 2.7); fish(-.3, 2.3); fish(-.2, 2.8, 0, 1); boost(0, 4);
    const [x, y, T] = at(0, 1.34, -h * .012, 7, "oops");
    things.push([1.2, box(x - T * .72, y + T * .05, T * 1.44, A("splash")[0])]);
    over = hud(46, 5) + say(x + T * .2, y - sealW * .6, "Плюх!");
  }
  things.sort((a, b) => b[0] - a[0]);
  const ridge = `<div style="left:${Math.min(0, (w - 620) / 2)}px;width:${Math.max(w, 620)}px;bottom:${h - hz - 1}px">${miniArt("ice-ridge")}</div>`;
  const sea = `<path d="M0 ${hz - 1}H${w}V${hz + h * .012}H0Z" fill="#3f93cf"/>`;
  stage.innerHTML = [[12, 13, 70], [66, 17, 58]].map(([x, y, W]) => `<div style="left:${x}%;top:${y}%;width:${W}px;opacity:.85">${miniArt("cloud")}</div>`).join("") + ridge +
    `<svg class="sk-scene" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="skIce" x2="0" y2="1"><stop stop-color="#d9f0ff"/><stop offset="1" stop-color="#9fd0f2"/></linearGradient><linearGradient id="skWater" x2="0" y2="1"><stop stop-color="#1c6fae"/><stop offset="1" stop-color="#46b3e6"/></linearGradient></defs>${s}${sea}</svg>` +
    `<div class="sk-scene">${things.map(t => t[1]).join("")}</div>` + over;
}

// Финиш горки: съехал в море.
function slideSea(stage) {
  const w = stage.clientWidth, h = stage.clientHeight, T = Math.min(w * .5, h * .4), [back, front] = A("tube-back", "tube-front"), y = h * .36;
  stage.innerHTML = `<div style="left:0;right:0;top:${h * .55}px;bottom:0;background:linear-gradient(#6fc4ec,#2b7fc0)"></div>
    <div style="left:${Math.min(0, (w - 520) / 2)}px;width:${Math.max(w, 520)}px;top:${h * .55 - 108}px">${miniArt("snow-hills")}</div><div style="left:0;right:0;top:${h * .555}px;bottom:0;background:linear-gradient(#6fc4ec,#2b7fc0)"></div>
    <svg class="sk-scene" viewBox="0 0 ${w} ${h}"><path d="M-5 ${h * .36}C${w * .12} ${h * .4} ${w * .16} ${h * .6} ${w * .36} ${h * .58}L${w * .33} ${h * .66}C${w * .14} ${h * .7} ${w * .06} ${h * .6} -5 ${h * .58}Z" fill="#dff2ff" stroke="#17324f" stroke-width="3.4" stroke-linejoin="round"/><path d="M${w * .37} ${h * .5}Q${w * .5} ${h * .2} ${w * .7} ${h * .3}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/></svg>
    <div style="left:-4%;width:108%;top:${h * .62}px">${miniArt("waves")}</div>
    <div style="left:${w * .08}px;top:${h * .86}px;width:${w * .36}px">${miniArt("ice-floe")}</div><div style="left:${w * .14}px;top:${h * .86 - w * .2}px;width:${w * .25}px">${animalSvg(1)}</div>
    <div style="left:${w * .46}px;top:${h * .66}px;width:${T * 1.05}px;opacity:.95">${A("splash")[0]}</div>
    <div style="left:${w * .44}px;top:${y}px;width:${T}px;transform:rotate(16deg)">${back}<div class="sk-abs" style="left:9%;bottom:${T * .07}px;width:${T * .86}px">${seal("happy")}</div><div class="sk-abs" style="left:0;top:0;width:100%">${front}</div></div>` + hud(97, 11) + say(w * .06, h * .17, "Ура! Доехали!");
}

// ── Акула
// Плывущий Сосиска: новое туловище и настоящая голова, поэтому шапка, очки и шарф остаются на нём.
const swimmer = (W, tilt = 0, mood = "", bare) => {
  const wear = (bare ? [] : equippedOverlayParts()).filter(ridesHead).map(p => `<use href="#${p}" width="260" height="220"/>`).join("");
  const face = mood === "happy" ? miniArt("face-happy") : mood === "oops" ? miniArt("face-wince") : "";
  return `<div style="width:${W}px;transform:scaleX(-1) rotate(${tilt}deg)"><svg viewBox="26 8 232 130">${A("seal-swim")[0].replace(/^<svg[^>]*>|<\/svg>\s*$/g, "")}<use href="#sausage-head" width="260" height="220"/>${face.replace("<svg", '<svg width="260" height="220"')}${wear}</svg></div>`;
};
const shark = (W, arm = true, tilt = 0) => { const [a, b] = A("shark", "shark-arm"); return `<div style="width:${W}px;position:relative;transform:rotate(${tilt}deg)">${a}${arm ? `<div class="sk-abs" style="inset:0">${b}</div>` : ""}</div>`; };
function sharkScene(stage, mode) {
  const w = stage.clientWidth, h = stage.clientHeight; stage.innerHTML = ""; addMiniScenery(stage, "catchfish");
  stage.querySelectorAll(".ms-weed").forEach(e => e.remove());
  const wide = w > 500, S = wide ? 250 : 205, W = wide ? 150 : 122;
  let b = "";
  const stream = (x, y, L, H) => { let s = `<path d="M0 ${H * .5}C${L * .2} ${-H * .1} ${L * .35} ${H * .1} ${L * .55} ${H * .05}S${L * .9} ${H * .1} ${L} ${H * .3}L${L} ${H * .8}C${L * .8} ${H * .7} ${L * .7} ${H * 1.02} ${L * .5} ${H * .98}S${L * .15} ${H * 1.05} 0 ${H * .5}Z" fill="#c9fbff" opacity=".42"/>`;
    for (const [a, q, l] of [[.12, .42, .2], [.3, .22, .24], [.42, .78, .26], [.62, .3, .25], [.72, .62, .2]]) s += `<path d="M${a * L} ${q * H}q${l * L / 2} ${-H * .09} ${l * L} 0m-9 -8l10 8l-11 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    return box(x, y, L, `<svg viewBox="0 0 ${L} ${H}">${s}</svg>`); };
  const kelp = (x, H, k = 1) => box(x, h - H + 8, H / 2 * k, A("kelp")[0]);
  const fish = (x, y, c = 0) => box(x, y, wide ? 42 : 34, fishArt(wide ? 42 : 34, false, c));
  if (mode === "swim") {
    const y = h * .36;
    b += stream(w * .5, h * .17, w * .56, h * .2) + kelp(w * (wide ? .74 : .72), h * .5);
    b += fish(w * .68, h * .33, 0) + fish(w * .78, h * .25, 2) + fish(w * .89, h * .2, 1);
    b += box(wide ? 14 : -62, h * .44, S, shark(S, true, -6));
    b += box(w * (wide ? .45 : .4), y + h * .06, W, swimmer(W, 10));
    b += hud(41, 5) + finger(w * (wide ? .52 : .58), h * .8, "v");
  } else if (mode === "tickle") {
    b += kelp(w * .78, h * .4) + fish(w * .82, h * .3) + fish(w * .9, h * .24, 2);
    b += box(-34, h * .4, S, shark(S, true, -4)) + box(w * .47, h * .44, W, swimmer(W, -12, "happy"));
    b += [[.5, .42], [.86, .5], [.6, .66], [.92, .6]].map(([x, y]) => box(w * x, h * y, 20, `<svg viewBox="0 0 20 20"><path d="M10 1L12.500 7.500L19 10L12.500 12.500L10 19L7.500 12.500L1 10L7.500 7.500Z" fill="#ffe15a" stroke="#17324f" stroke-width="2"/></svg>`)).join("");
    b += hud(56, 7) + say(w * .5, h * .31, "Хи-хи-хи!") + say(w * .05, h * .24, "Салки!");
  } else {
    // Голова пролезла, пузо нет: скала закрывает середину акулы.
    const sx = wide ? 120 : 4, x0 = sx + S * .2, x1 = sx + S * .47, g0 = h * .46, g1 = h * .585, m = (x0 + x1) / 2, k = S * .07;
    b += box(sx, h * .41, S, shark(S, false, -3));
    b += `<svg class="sk-scene" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="skCliff"><stop stop-color="#c3d3e6"/><stop offset=".5" stop-color="#8ba3c0"/><stop offset="1" stop-color="#566f92"/></linearGradient></defs><g fill="url(#skCliff)" stroke="#17324f" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M${x0 - k} -6L${x0 - k * .3} ${h * .16}L${x0 - k} ${h * .3}L${x0 + k * .3} ${g0 - 14}Q${m} ${g0 + 16} ${x1 - k * .2} ${g0 - 12}L${x1 + k * .8} ${h * .32}L${x1 + k * .1} ${h * .18}L${x1 + k} -6Z"/>
      <path d="M${x0 - k * 1.5} ${h + 6}L${x0 - k * .6} ${h * .84}L${x0 - k} ${h * .7}L${x0 + k * .2} ${g1 + 12}Q${m} ${g1 - 16} ${x1 - k * .2} ${g1 + 14}L${x1 + k * .7} ${h * .72}L${x1 + k * .2} ${h * .86}L${x1 + k * 1.5} ${h + 6}Z"/>
      <path d="M${m - k} ${h * .2}l${k} ${h * .05}l${-k * .6} ${h * .05}M${m + k * .7} ${h * .74}l${-k} ${h * .05}l${k * .7} ${h * .05}" fill="none" stroke-width="2.6" opacity=".5"/><path d="M${x0 + k * .6} ${g1 + 16}Q${m} ${g1 - 2} ${x1 - k} ${g1 + 14}" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/></g></svg>`;
    b += box(w * .655, h * .5, W * .9, swimmer(W * .9, 8, "happy")) + fish(w * .7, h * .7) + fish(w * .84, h * .75, 2) + fish(w * .74, h * .8, 1);
    b += hud(95, 12) + say(w * .38, h * .29, "Ой, застряла!");
  }
  stage.insertAdjacentHTML("beforeend", b);
}

// ── Выбор игры
function pickScene(stage) {
  $("miniTitle").textContent = "Во что поиграем?"; $("miniText").textContent = "Нажми на картинку.";
  $("skipMiniBtn").style.display = "none";
  const sealIn = (css, mood) => `<div style="${css}">${seal(mood)}</div>`;
  const card = (id, css) => `<div class="paircard" style="${css}"><div style="width:96%">${animalSvg(id)}</div></div>`;
  const [tb, tf] = A("tube-back", "tube-front"), sea = "background:linear-gradient(#8fe6f5,#3fb7d8 45%,#1b86b0)";
  const floor = `<div style="left:50%;bottom:-3cqh;width:max(100cqw,260px);margin-left:calc(max(100cqw,260px)/-2)">${miniArt("sea-floor")}</div>`;
  const f = (css, c, flip) => `<div style="${css};--fish:${MINI_FISH_COLORS[c][0]};--fish-deep:${MINI_FISH_COLORS[c][1]};${flip ? "transform:scaleX(-1)" : ""}">${miniArt("fish")}</div>`;
  const tiles = [
    ["Горка", "slide", `<div style="inset:0;background:linear-gradient(#7fb9f2,#dff1ff 40%)"></div><div style="left:-20cqw;width:140cqw;top:calc(46cqh - 19cqw)">${miniArt("ice-ridge")}</div>
      <svg style="inset:0;width:100%;height:100%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 46H100V100H0Z" fill="#f3faff"/><path d="M44 46H56L104 104H-4Z" fill="#a9d6f4" stroke="#17324f" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <div style="left:8cqw;bottom:42cqh;width:22cqh">${A("pine")[0]}</div><div style="right:9cqw;bottom:36cqh;width:26cqh">${A("pine")[0]}</div>
      <div style="left:50%;bottom:6cqh;width:74cqh;margin-left:-37cqh;transform:rotate(7deg)">${tb}<div class="sk-abs" style="left:9%;bottom:9%;width:86%">${seal("happy")}</div><div class="sk-abs" style="left:0;top:0;width:100%">${tf}</div></div>`, 1],
    ["Уплыви от акулы", "shark", `<div style="inset:0;${sea}"></div>${floor}<div style="left:-8cqh;bottom:4cqh;width:88cqh">${shark(100).replace("width:100px", "width:100%")}</div><div style="right:3cqw;top:13cqh;width:60cqh">${swimmer(100, 10).replace("width:100px", "width:100%")}</div>`, 1],
    ["Поймай рыбу", "fish", `<div style="inset:0;${sea}"></div>${floor}${f("left:10cqw;top:14cqh;width:46cqh", 0)}${f("right:9cqw;top:34cqh;width:52cqh", 1, 1)}${f("left:17cqw;top:58cqh;width:42cqh", 2)}`],
    ["Найди пингвина", "penguin", `<div style="inset:0;background:linear-gradient(#a9b6f0,#ffdfe6 42%,#5fa0e0 42%,#2f6db8)"></div><div style="left:-20cqw;width:140cqw;top:calc(42cqh - 19cqw)">${miniArt("ice-ridge")}</div><div style="left:50%;top:13cqh;width:54cqh;margin-left:-27cqh">${animalSvg(1)}</div><div style="left:50%;top:42cqh;width:62cqh;margin-left:-31cqh">${miniArt("iceberg")}</div><div style="left:5cqw;top:56cqh;width:34cqh">${miniArt("iceberg")}</div><div style="right:5cqw;top:60cqh;width:34cqh">${miniArt("iceberg")}</div>`],
    ["Лови снежки", "snow", `<div style="inset:0;background:linear-gradient(#5b9fdc,#cfe8fa 75%)"></div><div style="left:-30cqw;width:160cqw;bottom:-2cqh">${miniArt("snow-hills")}</div>${[[22, 10], [48, 24], [74, 8], [36, 42]].map(([x, y]) => `<div style="left:${x}cqw;top:${y}cqh;width:15cqh">${miniArt("snowball")}</div>`).join("")}${sealIn("left:calc(50% - 8cqh);bottom:3cqh;width:66cqh")}<div style="left:calc(50% - 46cqh);bottom:5cqh;width:46cqh">${miniArt("bucket")}</div>`],
    ["Найди пару", "pairs", `<div style="inset:0;background:linear-gradient(#1b2f6e,#4f86c4)"></div><div style="left:-10cqw;width:120cqw;top:0;height:80cqh;opacity:.8">${miniArt("aurora")}</div>${card(6, "left:calc(50% - 56cqh);top:50%;translate:0 -50%;rotate:-7deg;background:#ffb765")}${card(6, "right:calc(50% - 56cqh);top:50%;translate:0 -50%;rotate:7deg;background:#ffb765")}`],
  ];
  stage.innerHTML = tiles.map(([n, id, pic, isNew]) => `<button data-game="${id}"><div class="pic">${pic}</div><div class="name">${n}</div>${isNew ? '<span class="new">Новая</span>' : ""}</button>`).join("");
}

window.skShow = name => {
  for (const id of ["welcomeBackOverlay", "onboardingModal", "briefingModal"]) $(id).hidden = true;
  try { endTour(); } catch (e) {}
  state.equipped.head = 4; state.equipped.neck = 5;          // шляпа и шарф: наряд должен быть виден везде
  switchView("adventure"); $("miniGame").hidden = false; $("challenge").hidden = true;
  document.querySelector(".hero").hidden = true; stopMiniGame(); syncPlayMode(); scrollTo(0, 0);
  if (name === "slide-old") return startIceSlide();
  const stage = $("miniStage"), [kind, mode] = name.split("-");
  stage.innerHTML = ""; stage.className = `mini-stage sk sk-${{ slide: "slide", shark: "sea", pick: "pick", debug: "debug" }[kind]}`;
  if (kind === "debug") { stage.innerHTML = `<div style="background:#fff;inset:0"><svg viewBox="0 0 260 220" style="width:100%"><use href="#sausage-body-v2"/></svg>${swimmer(310, 0, "", 1)}${swimmer(310)}</div>`; return; }
  if (kind === "pick") return pickScene(stage);
  $("miniTitle").textContent = kind === "slide" ? "Ледяная горка" : "Уплыви от акулы";
  $("miniText").textContent = kind === "slide" ? "Веди пальцем влево и вправо. Нажми — прыжок!" : "Веди пальцем вверх и вниз. Плыви за рыбками!";
  if (mode === "sea") slideSea(stage); else if (kind === "slide") slideScene(stage, mode); else sharkScene(stage, mode);
};
