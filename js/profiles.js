// Choosing and editing players, the player's name in the top bar, welcome back.

const PROFILE_EMOJIS  = ["🦭","🐧","🐻","🦊","🐳","🦁","🐼","🦋","🐸","🦄",
                          "🐨","🐯","🦀","🦆","🐬","🦭","🐺","🦝","🦥","🐙"];

// ═══════════════════════════════════════════════════════════════
// PROFILE SCREEN
// ═══════════════════════════════════════════════════════════════
function showProfileScreen() {
  // Nothing keeps running while the players are swapped: a game would pay out,
  // and Back would ask about a mission nobody can see. The mission itself is in
  // state.activeTrip and resumes when its player comes back.
  leaveMissionScreen();
  stopMiniGame();
  $("miniGame").hidden = true;
  const app = $("app");
  const ps  = $("profileScreen");
  if (app) app.hidden = true;
  _onPlayersScreen = true;
  syncMusic();     // silent here: this screen has no switch for it
  if (ps)  ps.style.display = "";
  // Bind add button once
  const addBtn = $("profileAddBtn");
  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = "1";
    addBtn.addEventListener("click", () => openProfileEdit(null));
  }
  // Bind the language picker once; selecting re-renders this screen in that
  // language and remembers the choice for boot + the next new profile.
  const langSel = $("profileLangSelect");
  if (langSel && !langSel.dataset.bound) {
    langSel.dataset.bound = "1";
    langSel.querySelectorAll(".profile-lang-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        currentLang = btn.dataset.lang;
        setAppLang(currentLang);
        const prof = getActiveProfile();
        if (prof) { prof.lang = currentLang; saveProfiles(profiles); }
        applyProfileScreenLang();
      });
    });
  }
  applyProfileScreenLang();
}

// Refresh every translatable bit of the profile screen for the current lang.
function applyProfileScreenLang() {
  applyLangToDOM();           // static [data-i18n] labels + button
  const langSel = $("profileLangSelect");
  if (langSel) langSel.querySelectorAll(".profile-lang-btn").forEach(b =>
    b.classList.toggle("active", b.dataset.lang === currentLang));
  renderProfileList();        // cards use t()
}

function renderProfileList() {
  const list = $("profileList");
  if (!list) return;
  if (profiles.length === 0) {
    list.innerHTML = `<div class="profile-empty">${t("noPlayers")}<br>${t("tapToCreate")}</div>`;
    return;
  }
  list.innerHTML = profiles.map(p => {
    const last = p.lastPlayed ? formatLastPlayed(p.lastPlayed) : t("lastNever");
    const safeName = escapeHtml(p.name);
    const safeId = escapeHtml(p.id);
    return `<div class="profile-card" data-pid="${safeId}">
      <button class="profile-play-btn" data-pid="${safeId}" aria-label="${t("playAs")} ${safeName}">
        <span class="profile-card-emoji">${escapeHtml(p.emoji)}</span>
        <div class="profile-card-info">
          <strong class="profile-card-name">${safeName}</strong>
          <span class="profile-card-sub">${t("profLevel")} ${Number(p.state?.level)||1} · ${(p.state?.animals?.length||0) + bonusFriendsDue(p.state).length}/${animals.length} ${t("profFriends")} · ${last}</span>
        </div>
      </button>
      <button class="profile-edit-btn" data-pid="${safeId}" aria-label="${t("editLabel")} ${safeName}">✏️</button>
    </div>`;
  }).join("");

  list.querySelectorAll(".profile-play-btn").forEach(btn => {
    btn.addEventListener("click", () => selectProfile(btn.dataset.pid));
  });
  list.querySelectorAll(".profile-edit-btn").forEach(btn => {
    btn.addEventListener("click", e => { e.stopPropagation(); openProfileEdit(btn.dataset.pid); });
  });
}

function formatLastPlayed(ts) {
  if (!ts) return t("lastNever");
  const diff = Date.now() - ts;
  const days = Math.floor(diff / 86400000);
  if (days === 0) return t("lastToday");
  if (days === 1) return t("lastYesterday");
  if (days < 7)  return t("lastDaysAgo").replace("{n}", days);
  return new Date(ts).toLocaleDateString();
}

function selectProfile(id) {
  activeProfileId = id;
  setActiveProfileId(id);
  const prof = getActiveProfile();
  if (!prof) return;
  state = loadProfileState(prof);
  currentLang = prof.lang || "en";
  selectedWorld = Math.min(state.unlockedWorld, worlds.length - 1);
  parentGateVerified = false; // re-lock the Parent tab for the newly active player
  launchGame();
}

// ─── Profile Edit Modal ───────────────────────────────────────────────────────
function openProfileEdit(id) {
  const modal   = $("profileEditModal");
  const title   = $("profileEditTitle");
  const nameInp = $("profileNameInput");
  const emojiRow= $("profileEmojiRow");
  const actions = $("profileModalActions");
  if (!modal) return;

  const existing = id ? profiles.find(p => p.id === id) : null;
  let chosenEmoji = existing?.emoji || "🦭";

  title.textContent     = existing ? t("editPlayerTitle") : t("newPlayerTitle");
  nameInp.value         = existing?.name || "";
  nameInp.placeholder   = t("namePh");

  // Emoji picker
  emojiRow.innerHTML = PROFILE_EMOJIS.map(e =>
    `<button class="emoji-pick-btn ${e===chosenEmoji?"selected":""}" data-emoji="${e}" aria-label="${e}">${e}</button>`
  ).join("");
  emojiRow.querySelectorAll(".emoji-pick-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      chosenEmoji = btn.dataset.emoji;
      emojiRow.querySelectorAll(".emoji-pick-btn").forEach(b => b.classList.toggle("selected", b===btn));
    });
  });

  // QA M-02: an empty Name silently became the literal "Player", so a
  // multi-child household could end up with several identical "Player"
  // entries and no way to tell them apart. The field implies validation, so
  // give it some — inline, next to the input, rather than an alert() a
  // pre-reader can't dismiss meaningfully.
  const nameErr = $("profileNameError");
  const clearNameError = () => { if (nameErr) nameErr.hidden = true; nameInp.classList.remove("input-invalid"); };
  const showNameError = () => {
    if (nameErr) { nameErr.textContent = t("nameRequired"); nameErr.hidden = false; }
    nameInp.classList.add("input-invalid");
    nameInp.focus();
  };
  clearNameError();
  nameInp.oninput = clearNameError;

  // Action buttons
  if (existing) {
    actions.innerHTML = `
      <button class="primary profile-save-btn" id="pmSave">${t("savePlayer")}</button>
      <button class="secondary profile-dupe-btn" id="pmDupe">${t("dupePlayer")}</button>
      <button class="secondary danger profile-delete-btn" id="pmDelete">${t("deletePlayer")}</button>`;
    actions.querySelector("#pmSave").addEventListener("click", () => {
      const name = nameInp.value.trim();
      if (!name) { showNameError(); return; }
      existing.name  = name;
      existing.emoji = chosenEmoji;
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
    actions.querySelector("#pmDupe").addEventListener("click", () => {
      if (profiles.length >= MAX_PROFILES) { alert(t("maxPlayers")); return; }
      const dupe = JSON.parse(JSON.stringify(existing));
      dupe.id   = Date.now().toString(36) + Math.random().toString(36).slice(2,6);
      dupe.name = existing.name + " 2";
      dupe.createdAt = Date.now();
      profiles.push(dupe);
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
    actions.querySelector("#pmDelete").addEventListener("click", () => {
      if (!confirm(t("deletePlayerConfirm").replace("{name}", existing.name))) return;
      profiles = profiles.filter(p => p.id !== existing.id);
      if (activeProfileId === existing.id) { activeProfileId = null; setActiveProfileId(""); }
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
  } else {
    // New profile
    actions.innerHTML = `<button class="primary profile-save-btn" id="pmCreate">${t("createPlayer")}</button>`;
    actions.querySelector("#pmCreate").addEventListener("click", () => {
      if (profiles.length >= MAX_PROFILES) { alert(t("maxPlayers")); return; }
      const name = nameInp.value.trim();
      if (!name) { showNameError(); return; }
      const p = createProfile(name, chosenEmoji);
      profiles.push(p);
      saveProfiles(profiles);
      closeProfileEdit();
      renderProfileList();
    });
  }

  const cancelBtn = $("profileModalCancel");
  if (cancelBtn) { cancelBtn.onclick = closeProfileEdit; }

  modal.hidden = false;
  setTimeout(() => nameInp.focus(), 80);
}

function closeProfileEdit() {
  const modal = $("profileEditModal");
  if (modal) modal.hidden = true;
}

// ─── Profile topbar ───────────────────────────────────────────────────────────
function updateProfileTopbar() {
  const prof = getActiveProfile();
  const emojiEl = $("profileTopbarEmoji");
  const nameEl  = $("profileTopbarName");
  if (emojiEl) emojiEl.textContent = prof?.emoji || "🦭";
  if (nameEl)  nameEl.textContent  = prof?.name  || "Player";
}

function showWelcomeBack() {
  const overlay = $("welcomeBackOverlay");
  if (!overlay) return;
  const world  = worlds[Math.min(state.unlockedWorld, worlds.length-1)];
  const wName  = t(`world${world.id}`) || world.name;
  const toNext = 100 - (state.xp % 100);
  const streak = state.streak.count;
  const friendCount = state.animals.length;
  const ru = currentLang === "ru";
  const streakMsg  = streak >= 3 ? (ru ? `🔥 Серия ${ruN(streak, "day")} — продолжай!` : `🔥 ${streak}-day streak — keep it up!`) :
                     streak === 1 ? (ru ? `С возвращением! Серия начата.` : `You came back! Streak started.`) :
                                     (ru ? `Возвращайся завтра, чтобы начать серию!` : `Come back tomorrow to start a streak!`);
  overlay.innerHTML = `
    <div class="welcome-back-box">
      <div class="wb-seal">${animalSvgLarge(1,charName("Pip"))}</div>
      <h2 class="wb-title">${ru ? "С возвращением!" : "Welcome back!"}</h2>
      <div class="wb-stats">
        <div class="wb-stat"><span class="wb-num">${wName}</span><span class="wb-lbl">${ru ? "текущий остров" : "current island"}</span></div>
        <div class="wb-stat"><span class="wb-num">${state.level}</span><span class="wb-lbl">${ru ? "уровень" : "level"}</span></div>
        <div class="wb-stat"><span class="wb-num">${friendCount}/${animals.length}</span><span class="wb-lbl">${ru ? "друзей спасено" : "friends rescued"}</span></div>
      </div>
      <p class="wb-streak">${streakMsg}</p>
      <p class="wb-xp">${ru ? `${toNext} правильных ответов до уровня ${state.level+1}!` : `${toNext} correct answers to level ${state.level+1}!`}</p>
      <button class="primary wb-btn" id="wbCloseBtn">${ru ? "Поехали! 🚀" : "Let's go! 🚀"}</button>
    </div>`;
  overlay.hidden = false;
  const btn = overlay.querySelector("#wbCloseBtn");
  if (btn) btn.addEventListener("click", () => { overlay.hidden = true; });
}
