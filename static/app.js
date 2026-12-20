(function () {
  "use strict";

  const data = JSON.parse(document.getElementById("ruqyah-data").textContent);
  const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
  const $ = (sel) => document.querySelector(sel);
  const state = { q: "", cat: "all" };

  // ---------- recherche insensible aux accents et aux voyelles arabes ----------
  const norm = (s) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // accents latins
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "") // tashkil et signes coraniques
      .replace(/[ٱأإآ]/g, "ا")
      .replace(/[’'ʿ`-]/g, "")
      .replace(/œ/g, "oe");

  const index = data.entrees.map((e) => ({
    e,
    text: norm(
      [
        e.titre_fr, e.reference, e.traduction_fr, e.translitteration, e.texte_arabe,
        (e.situations || []).join(" "), cats[e.categorie]?.nom_fr, e.note, e.degre,
        (e.preuves || []).map((p) => `${p.recueil} ${p.numero} ${p.resume_fr}`).join(" "),
      ].join(" ")
    ),
  }));

  // ---------- utilitaires ----------
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 1800);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("Texte copié");
  }

  // ---------- rendu ----------
  function renderChips() {
    const counts = {};
    data.entrees.forEach((e) => (counts[e.categorie] = (counts[e.categorie] || 0) + 1));
    const items = [{ id: "all", nom_fr: "Tout", icone: "✨" }, ...data.categories];
    $("#chips").innerHTML = items
      .map((c) => {
        const n = c.id === "all" ? data.entrees.length : counts[c.id] || 0;
        return `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${state.cat === c.id}">${c.icone} ${esc(c.nom_fr)} <small>(${n})</small></button>`;
      })
      .join("");
  }

  function card(e) {
    const cat = cats[e.categorie];
    const isQuran = e.type === "coran";
    const proofs = (e.preuves || [])
      .map(
        (p) => `<div class="proof">
          <strong>${esc(p.recueil)} ${esc(p.numero)}</strong>
          ${p.degre ? `<span class="badge grade">${esc(p.degre)}</span>` : ""} —
          <a href="${esc(p.lien)}" target="_blank" rel="noopener">vérifier sur sunnah.com ↗</a>
          <p>${esc(p.resume_fr)}</p>
          ${p.extrait_arabe ? `<p class="arabic hadith" lang="ar" dir="rtl">${esc(p.extrait_arabe)}</p>` : ""}
        </div>`
      )
      .join("");
    const steps = (e.etapes_pratiques || []).map((s) => `<li>${esc(s)}</li>`).join("");

    return `<article class="card" id="${esc(e.id)}">
      <div class="card-head">
        <h3>${esc(e.titre_fr)}</h3>
        <div class="badges">
          <span class="badge ${isQuran ? "coran" : ""}">${isQuran ? "Coran" : "Hadith · " + esc(e.degre || "Sahih")}</span>
          <span class="badge">${cat ? cat.icone + " " + esc(cat.nom_fr) : ""}</span>
        </div>
      </div>
      <p class="ref">📌 ${esc(e.reference)}</p>

      <div class="block b-ar">
        <div class="block-label">Texte arabe</div>
        <p class="arabic ${isQuran ? "" : "hadith"}" lang="ar" dir="rtl">${esc(e.texte_arabe)}</p>
      </div>
      <div class="block b-tr">
        <div class="block-label">Translittération</div>
        <p class="translit">${esc(e.translitteration)}</p>
      </div>
      <div class="block b-fr">
        <div class="block-label">Traduction du sens</div>
        <p class="trad">${esc(e.traduction_fr)}</p>
      </div>

      <div class="meta-grid">
        <div class="meta-box"><h4>🔁 Répétitions</h4>${esc(e.nombre_repetitions)}</div>
        <div class="meta-box"><h4>🧭 Étapes pratiques</h4><ol>${steps}</ol></div>
      </div>
      ${e.note ? `<p class="note">${esc(e.note)}</p>` : ""}
      ${proofs ? `<details class="proofs"><summary>Preuve(s) et référence(s) — ${e.preuves.length}</summary>${proofs}</details>` : ""}

      <div class="actions">
        <button class="btn play" data-play="${esc(e.id)}">${playLabel(e)}</button>
        <span class="play-status" data-status="${esc(e.id)}"></span>
        <button class="btn" data-copy="ar" data-id="${esc(e.id)}">📋 Copier l'arabe</button>
        <button class="btn" data-copy="all" data-id="${esc(e.id)}">📋 Copier tout</button>
        <button class="btn" data-share="${esc(e.id)}">🔗 Lien</button>
      </div>
    </article>`;
  }

  function render() {
    const words = norm(state.q).split(/\s+/).filter(Boolean);
    const results = index
      .filter(({ e, text }) => (state.cat === "all" || e.categorie === state.cat) && words.every((w) => text.includes(w)))
      .map(({ e }) => e);
    $("#count").textContent = `${results.length} texte${results.length > 1 ? "s" : ""} affiché${results.length > 1 ? "s" : ""}`;
    $("#list").innerHTML = results.length
      ? results.map(card).join("")
      : `<p class="empty">Aucun résultat. Essayez un autre mot (ex. « protection », « guérison », « cauchemar »).</p>`;
  }

  function renderSources() {
    const s = data.meta.sources;
    const labels = {
      coran_texte: "Texte du Coran",
      coran_traduction: "Traduction du Coran",
      coran_translitteration: "Translittération du Coran",
      hadiths: "Hadiths",
    };
    $("#sources-list").innerHTML = Object.keys(s)
      .map((k) => `<li><strong>${esc(labels[k] || k)} :</strong> ${esc(s[k])}</li>`)
      .join("");
  }

  // ---------- préférences d'affichage ----------
  const prefs = JSON.parse(localStorage.getItem("roqya-prefs") || "{}");
  function applyPrefs() {
    ["ar", "tr", "fr"].forEach((k) => {
      const on = prefs[k] !== false;
      $(`#show-${k}`).checked = on;
      document.body.classList.toggle(`hide-${k}`, !on);
    });
    const size = prefs.size || 1.7;
    $("#ar-size").value = size;
    document.documentElement.style.setProperty("--ar-size", size + "rem");
  }
  function savePrefs() {
    localStorage.setItem("roqya-prefs", JSON.stringify(prefs));
    applyPrefs();
  }

  // ---------- événements ----------
  $("#q").addEventListener("input", (ev) => {
    state.q = ev.target.value;
    render();
  });
  $("#chips").addEventListener("click", (ev) => {
    const b = ev.target.closest(".chip");
    if (!b) return;
    state.cat = b.dataset.cat;
    renderChips();
    render();
  });
  ["ar", "tr", "fr"].forEach((k) =>
    $(`#show-${k}`).addEventListener("change", (ev) => {
      prefs[k] = ev.target.checked;
      savePrefs();
    })
  );
  $("#ar-size").addEventListener("input", (ev) => {
    prefs.size = parseFloat(ev.target.value);
    savePrefs();
  });
  $("#list").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.play) {
      togglePlay(b.dataset.play);
      return;
    }
    if (b.dataset.share) {
      const url = location.href.split("#")[0] + "#" + b.dataset.share;
      copy(url);
      return;
    }
    const e = data.entrees.find((x) => x.id === b.dataset.id);
    if (!e) return;
    if (b.dataset.copy === "ar") copy(e.texte_arabe);
    else
      copy(
        [e.titre_fr, e.reference, "", e.texte_arabe, "", e.translitteration, "", e.traduction_fr,
         "", "Répétitions : " + e.nombre_repetitions].join("\n")
      );
  });

  // ---------- audio ----------
  function playLabel(e) {
    if (e && e.audio && e.audio.length) return "🔊 Écouter la récitation";
    return "🔊 Écouter";
  }
  const player = { id: null, audio: null, token: 0 };
  const pad = (n) => String(n).padStart(3, "0");

  function setStatus(id, txt) {
    const el = document.querySelector(`[data-status="${id}"]`);
    if (el) el.textContent = txt;
    const btn = document.querySelector(`[data-play="${id}"]`);
    if (btn) {
      const e = data.entrees.find((x) => x.id === id);
      btn.textContent = txt ? "⏹ Arrêter" : playLabel(e);
    }
  }

  function stopPlay() {
    player.token++;
    if (player.audio) { player.audio.pause(); player.audio.src = ""; player.audio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (player.id) setStatus(player.id, "");
    player.id = null;
  }

  function togglePlay(id) {
    const wasSame = player.id === id;
    stopPlay();
    if (wasSame) return;
    const e = data.entrees.find((x) => x.id === id);
    if (!e) return;
    player.id = id;
    const repeat = parseInt($("#repeat").value, 10) || 1;
    if (e.audio && e.audio.length) playAyat(e, repeat, player.token);
    else if (e.audio_fichier) playFile(e, repeat, player.token);
    else speak(e, repeat, player.token);
  }

  function playAyat(e, repeat, token) {
    const reciter = $("#reciter").value;
    const total = e.audio.length;
    let i = 0, round = 1;
    const next = () => {
      if (token !== player.token) return;
      if (i >= total) { i = 0; round++; }
      if (round > repeat) { stopPlay(); toast("Récitation terminée"); return; }
      const [s, a] = e.audio[i];
      setStatus(e.id, `Verset ${i + 1}/${total}` + (repeat > 1 ? ` · ${round}/${repeat}` : ""));
      const au = new Audio(`https://everyayah.com/data/${reciter}/${pad(s)}${pad(a)}.mp3`);
      player.audio = au;
      i++;
      au.onended = next;
      au.onerror = () => { if (token === player.token) { stopPlay(); toast("Audio indisponible (connexion ?)"); } };
      au.play().catch(() => { if (token === player.token) { stopPlay(); toast("Lecture bloquée par le navigateur"); } });
    };
    next();
  }

  function playFile(e, repeat, token) {
    let round = 1;
    const once = () => {
      if (token !== player.token) return;
      if (round > repeat) { stopPlay(); toast("Lecture terminée"); return; }
      setStatus(e.id, repeat > 1 ? `Lecture ${round}/${repeat}` : "Lecture…");
      const au = new Audio(e.audio_fichier);
      player.audio = au;
      round++;
      au.onended = once;
      au.onerror = () => { if (token === player.token) { stopPlay(); toast("Audio indisponible (connexion ?)"); } };
      au.play().catch(() => { if (token === player.token) { stopPlay(); toast("Lecture bloquée par le navigateur"); } });
    };
    once();
  }

  function speak(e, repeat, token) {
    if (!("speechSynthesis" in window)) { stopPlay(); toast("Synthèse vocale non disponible"); return; }
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => /^ar/i.test(v.lang));
    if (voices.length && !voice) toast("Aucune voix arabe installée : la lecture peut être incorrecte");
    const text = e.texte_arabe.replace(/\([^)]*\)/g, "").replace(/—/g, "،");
    let round = 1;
    const once = () => {
      if (token !== player.token) return;
      if (round > repeat) { stopPlay(); return; }
      setStatus(e.id, repeat > 1 ? `Lecture ${round}/${repeat}` : "Lecture…");
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : "ar-SA";
      if (voice) u.voice = voice;
      u.rate = 0.85;
      u.onend = () => { round++; once(); };
      u.onerror = () => { if (token === player.token) stopPlay(); };
      speechSynthesis.speak(u);
    };
    once();
  }
  if ("speechSynthesis" in window) speechSynthesis.getVoices();

  // les préférences audio sont mémorisées
  ["reciter", "repeat"].forEach((k) => {
    if (prefs[k]) $(`#${k}`).value = prefs[k];
    $(`#${k}`).addEventListener("change", (ev) => { prefs[k] = ev.target.value; savePrefs(); });
  });
  $("#q").addEventListener("input", stopPlay);
  $("#chips").addEventListener("click", stopPlay);

  applyPrefs();
  renderChips();
  renderSources();
  render();
  if (location.hash.length > 1) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) el.scrollIntoView();
  }
})();
