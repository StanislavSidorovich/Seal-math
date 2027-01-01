// Welcome slides and the first tour of the screens.

// ─── P3: Onboarding ───────────────────────────────────────────────────────────
const onboardingSteps = [
  {
    titleKey:"onboard1_title",
    textKey:"onboard1_text",
    emoji:"🌊"
  },
  {
    titleKey:"onboard2_title",
    text:"",  // rendered as grade picker
    emoji:"📚",
    gradePickerStep: true
  },
  {
    titleKey:"onboard3_title",
    textKey:"onboard3_text",
    emoji:"🐧"
  },
  {
    titleKey:"onboard4_title",
    textKey:"onboard4_text",
    emoji:"🎁"
  }
];

// Maps grade choice → starting island
const GRADE_STARTS = { "1-2": 0, "3": 1, "4": 2, "5+": 4 };

let onboardStep = 0;
let onboardGrade = null;   // the school year tapped on the welcome slides
let onboardWorld = 0;      // the island that was open before any tap

function showOnboarding() {
  const modal = $("onboardingModal");
  if (!modal) return;
  onboardStep = 0;
  onboardGrade = null;
  onboardWorld = state.unlockedWorld;
  renderOnboardStep();
  modal.hidden = false;
}

function renderOnboardStep() {
  const step  = onboardingSteps[onboardStep];
  const total = onboardingSteps.length;
  const modal = $("onboardingModal");
  if (!modal) return;
  modal.querySelector(".onboard-emoji").textContent = step.emoji;
  modal.querySelector(".onboard-title").textContent = t(step.titleKey);
  const textEl = modal.querySelector(".onboard-text");

  if (step.gradePickerStep) {
    textEl.innerHTML = `<p style="margin:0 0 12px;color:var(--muted)">${t("onboard2_intro")}</p>
      <div class="grade-grid">
        <button class="grade-btn" data-grade="1-2">${t("grade1_2")}<small>${t("grade1_2_age")}</small></button>
        <button class="grade-btn" data-grade="3">${t("grade3")}<small>${t("grade3_age")}</small></button>
        <button class="grade-btn" data-grade="4">${t("grade4")}<small>${t("grade4_age")}</small></button>
        <button class="grade-btn" data-grade="5+">${t("grade5plus")}<small>${t("grade5plus_age")}</small></button>
      </div>`;
    textEl.querySelectorAll(".grade-btn").forEach(btn => {
      btn.classList.toggle("selected", btn.dataset.grade === onboardGrade);
      btn.addEventListener("click", () => {
        textEl.querySelectorAll(".grade-btn").forEach(b=>b.classList.remove("selected"));
        btn.classList.add("selected");
        onboardGrade = btn.dataset.grade;
        const startIsland = GRADE_STARTS[onboardGrade] ?? 0;
        state.unlockedWorld = Math.max(onboardWorld, startIsland);
        selectedWorld = startIsland;
        save();
      });
    });
  } else {
    textEl.innerHTML = t(step.textKey); // allow emoji
  }

  modal.querySelector(".onboard-dots").innerHTML = onboardingSteps.map((_,i)=>
    `<span class="onboard-dot ${i===onboardStep?"active":""}"></span>`).join("");
  const nextBtn = modal.querySelector(".onboard-next");
  nextBtn.textContent = onboardStep < total-1 ? t("onboardNext") : t("onboardStart");
  const skipBtn = modal.querySelector(".onboard-skip");
  if (skipBtn) skipBtn.textContent = t("onboardSkip");
}

function advanceOnboarding() {
  if (onboardStep < onboardingSteps.length-1) {
    onboardStep++;
    renderOnboardStep();
  } else {
    closeOnboarding();
  }
}

function closeOnboarding() {
  const modal = $("onboardingModal");
  if (modal) modal.hidden = true;
  state.onboarded = true;
  save();
  // First-run coach-mark tour follows the welcome slides (new players only —
  // existing saves never pass through here again, so they're never interrupted).
  if (!state.tourDone) setTimeout(startTour, 380);
}

// ── First-run coach-mark tour ──────────────────────────────────────────────
// Spotlights the real nav tabs and the Sea School building one at a time, then
// lands the player on Adventure. Handles the mobile edge case where the nav is
// a collapsed hamburger drawer (opens it for tab steps, closes it for the
// in-scene School step).
let tourStep = 0;

function tourStepsDef() {
  const ru = currentLang === "ru";
  // On an upright phone the sections are in the bottom row, not in the menu.
  const row = $("bottomNav");
  const inRow = !!row && window.getComputedStyle?.(row)?.display === "grid";
  const section = view => () => document.querySelector(inRow ? `.bnav-btn[data-view="${view}"]` : `.tab[data-view="${view}"]`);
  return [
    { view:"adventure", openTabs:!inRow, target:section("adventure"),
      text: ru ? "Здесь ты играешь и спасаешь друзей по островам! 🌊"
               : "Here you play and rescue friends across the islands! 🌊" },
    { view:"seal", openTabs:!inRow, target:section("seal"),
      text: ru ? "Тут наряжаешь Сосиску — костюмы, друзья и питомцы. 🎨"
               : "Dress up your seal — costumes, friends and pets. 🎨" },
    { view:"town", openTabs:false, scroll:true, target:() => document.querySelector('.town-school'),
      text: ru ? "🎓 Морская школа: таблица умножения и правила. Заглядывай, когда нужно вспомнить!"
               : "🎓 Sea School: the times table and rules. Pop in whenever you need a reminder!" },
    { view:"daily", openTabs:true, target:() => document.querySelector('.tab[data-view="daily"]'),
      text: ru ? "Заходи каждый день за наградой и не теряй серию! ⭐"
               : "Come back each day for a treat and keep your streak going! ⭐" },
  ];
}

function startTour() {
  const overlay = $("tourOverlay");
  if (!overlay) return;
  tourStep = 0;
  overlay.hidden = false;
  showTourStep();
}

function showTourStep() {
  const overlay = $("tourOverlay");
  if (!overlay || overlay.hidden) return;
  const steps = tourStepsDef();
  const step  = steps[tourStep];
  const ru    = currentLang === "ru";

  if (step.view) switchView(step.view);
  const tabs = $("tabs");
  if (tabs) tabs.classList.toggle("open", !!step.openTabs);

  $("tourText").textContent = step.text;
  $("tourSkip").textContent = ru ? "Пропустить" : "Skip";
  $("tourNext").textContent = tourStep < steps.length - 1
    ? (ru ? "Дальше →" : "Next →")
    : (ru ? "Играть! 🎮" : "Play! 🎮");

  // Wait for the view switch + drawer transition (max-height .25s) to settle
  // before measuring the target's on-screen position.
  setTimeout(() => {
    if (overlay.hidden) return;
    const el = step.target && step.target();
    if (!el) { nextTour(); return; }               // target missing → don't stall
    if (step.scroll) el.scrollIntoView({ block: "center", behavior: "auto" });
    requestAnimationFrame(() => positionTour(el));
  }, 300);
}

function positionTour(el) {
  const pad = 8, gap = 14;
  const r   = el.getBoundingClientRect();
  const spot = $("tourSpot");
  spot.style.left   = (r.left - pad) + "px";
  spot.style.top    = (r.top  - pad) + "px";
  spot.style.width  = (r.width  + pad * 2) + "px";
  spot.style.height = (r.height + pad * 2) + "px";

  const tip = $("tourTip");
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const vw = window.innerWidth, vh = window.innerHeight;
  let top = r.bottom + gap;
  if (top + th > vh - 10) top = r.top - th - gap;  // no room below → go above
  top = Math.max(10, Math.min(top, vh - th - 10));
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(10, Math.min(left, vw - tw - 10));
  tip.style.left = left + "px";
  tip.style.top  = top  + "px";
}

function nextTour() {
  const steps = tourStepsDef();
  if (tourStep < steps.length - 1) { tourStep++; showTourStep(); }
  else endTour();
}

function endTour() {
  const overlay = $("tourOverlay");
  if (overlay) overlay.hidden = true;
  const tabs = $("tabs");
  if (tabs) tabs.classList.remove("open");
  switchView("adventure");
  state.tourDone = true;
  save();
}
