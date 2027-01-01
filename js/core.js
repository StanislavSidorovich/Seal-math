// Small helpers every other file uses, and the version shown in About.
// Loaded first.

// Shown in the About modal. MUST be kept in step with `versionName` in
// android/app/build.gradle — it sat at 1.0.0 through five releases (QA M-05),
// which made every user-reported "I'm on version X" untrustworthy.
const GAME_VERSION = "2.7.4";

// ─── Learning Mode (lang = "learn") ─────────────────────────────────────────
// Shows English + Russian translation below every string.
// Stored per-profile in profile.lang.

const todayKey = () => new Date().toISOString().slice(0, 10);

function isPlainObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }

function $(id) { return document.getElementById(id); }
// Escapes user-typed text (currently: profile names) before it's interpolated
// into an innerHTML template, so a name containing "<" or "&" can't break the
// markup or inject elements. Developer-authored strings (animal/building/
// shop names etc.) come from constant arrays, not player input, so they
// don't need this.
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}

function toast(message) {
  if (trip.active && !$("challenge").hidden) { showMissionNote(message); return; }
  const el = document.createElement("div");
  el.className   = "toast";
  el.textContent = message;
  el.setAttribute("role","status");
  $("toastStack").appendChild(el);
  setTimeout(()=>el.remove(), 3000);
}

function shuffle(arr) { return arr.sort(()=>Math.random()-.5); }
