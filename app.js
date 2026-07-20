// ============================================================
//  BabyBett – frontend-logikk (Firebase Firestore)
// ============================================================
//  Samme mønster som «Del din glede»-veggen: ingen innlogging,
//  alle kan opprette, alle kan se, alle kan slette. Innlegg
//  vises i sanntid via onSnapshot.
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const cfg = window.BABYBETT_CONFIG || {};
const fbConfig = cfg.firebaseConfig || {};
const COLLECTION = cfg.collectionName || "babybett";

// --- Babyer ---
// kjonnKjent = null  → kjønn er ukjent, brukeren gjetter
// kjonnKjent = "..." → kjønn er kjent, kjønnsfeltet skjules
const BABIES = {
  ingrid: {
    navn: "Ingrid",
    emoji: "👶",
    kjonnKjent: null,
    bannerTekst: "Kjønnet er ikke avslørt ennå – gjett i vei! 🎁",
  },
  rebecca: {
    navn: "Rebecca",
    emoji: "👧",
    kjonnKjent: "Jente",
    bannerTekst: "Det blir jente! 💖 (så kjønn trenger du ikke gjette)",
  },
};

const babyId = new URLSearchParams(location.search).get("baby");
const baby = BABIES[babyId];

// --- DOM ---
const form = document.getElementById("bet-form");
const formMsg = document.getElementById("form-message");
const submitBtn = document.getElementById("submit-btn");
const consent = document.getElementById("consent");
const listEl = document.getElementById("bets-list");
const statusEl = document.getElementById("book-status");
const countEl = document.getElementById("bet-count");
const pageTitle = document.getElementById("page-title");
const formTitle = document.getElementById("form-title");
const bookTitle = document.getElementById("book-title");
const babyBanner = document.getElementById("baby-banner");
const genderField = document.getElementById("gender-field");

// Modal
const overlay = document.getElementById("confirm-overlay");
const confirmText = document.getElementById("confirm-text");
const confirmDeleteBtn = document.getElementById("confirm-delete");
const confirmCancelBtn = document.getElementById("confirm-cancel");
let pendingDelete = null; // { id, name }

// --- Sjekk at en gyldig baby er valgt ---
if (!baby) {
  form.hidden = true;
  setStatus(
    "Ingen baby er valgt. Gå tilbake og velg Ingrid eller Rebecca.",
    "error"
  );
  const link = document.createElement("p");
  link.style.textAlign = "center";
  link.innerHTML = '<a class="btn btn-primary" style="display:inline-block;text-decoration:none" href="index.html">← Til forsiden</a>';
  statusEl.after(link);
} else {
  setupBabyUi();

  // --- Sjekk konfigurasjon ---
  if (!fbConfig.apiKey || String(fbConfig.apiKey).startsWith("DIN_")) {
    setStatus(
      "⚠️ Firebase er ikke satt opp ennå. Fyll inn firebaseConfig i config.js. Se README for detaljer.",
      "error"
    );
    submitBtn.disabled = true;
  } else {
    start();
  }
}

function setupBabyUi() {
  document.title = "BabyBett – bett på " + baby.navn;
  if (pageTitle) pageTitle.textContent = baby.emoji + " Bett på " + baby.navn;
  if (formTitle) formTitle.textContent = "Legg inn ditt bett på " + baby.navn;

  // Banner
  if (babyBanner) {
    babyBanner.hidden = false;
    babyBanner.textContent = baby.emoji + " " + baby.bannerTekst;
  }

  // Skjul kjønnsfeltet når kjønnet allerede er kjent
  if (baby.kjonnKjent && genderField) {
    genderField.hidden = true;
  }

  // Gjettebok-tittel (beholder teller-elementet)
  if (bookTitle && countEl) {
    bookTitle.textContent = "Gjetteboken for " + baby.navn + " ";
    bookTitle.appendChild(countEl);
  }
}

function start() {
  const app = initializeApp(fbConfig);
  const db = getFirestore(app);
  const col = collection(db, COLLECTION);

  // ---------- Innsending ----------
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    setMessage("", "");

    const name = form.name.value.trim();
    if (!name) {
      setMessage("Du må skrive inn navnet ditt.", "error");
      form.name.focus();
      return;
    }
    if (!consent.checked) {
      setMessage("Du må krysse av for at gjetningene dine blir offentlige.", "error");
      consent.focus();
      return;
    }

    const row = {
      baby: babyId,
      navn: name,
      gjettetNavn: emptyToNull(form.guessed_name.value),
      kjonn: baby.kjonnKjent ? null : emptyToNull(form.gender.value),
      fodselsdato: emptyToNull(form.birth_date.value),
      klokkeslett: emptyToNull(form.birth_time.value),
      vekt: numOrNull(form.weight_grams.value),
      lengde: numOrNull(form.length_cm.value),
      bonus: emptyToNull(form.bonus.value),
      kommentar: emptyToNull(form.comment.value),
      opprettet: serverTimestamp(),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Sender …";

    try {
      await addDoc(col, row);
      form.reset();
      setMessage("Takk! Bettet ditt er lagt til i gjetteboken. 🎉", "success");
    } catch (err) {
      console.error(err);
      setMessage("Noe gikk galt: " + err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send inn bett";
    }
  });

  // ---------- Sanntidslytter: last inn og vis bett ----------
  const q = query(col, orderBy("opprettet", "desc"));
  onSnapshot(
    q,
    (snapshot) => {
      const bets = [];
      snapshot.forEach((d) => {
        const data = d.data();
        // Vis kun bett for den valgte babyen
        if (data.baby === babyId) bets.push({ id: d.id, ...data });
      });
      renderBets(bets);
    },
    (err) => {
      console.error(err);
      setStatus("Klarte ikke å laste inn bett: " + err.message, "error");
    }
  );

  // ---------- Sletting (bekreftelse i modal) ----------
  confirmDeleteBtn.addEventListener("click", async function () {
    if (!pendingDelete) return;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Sletter …";
    try {
      await deleteDoc(doc(db, COLLECTION, pendingDelete.id));
      closeModal();
    } catch (err) {
      console.error(err);
      alert("Klarte ikke å slette bettet: " + err.message);
      closeModal();
    }
  });
}

// ---------- Rendering ----------
function renderBets(bets) {
  statusEl.hidden = true;
  countEl.textContent = bets.length ? "(" + bets.length + ")" : "";
  listEl.innerHTML = "";

  if (!bets.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Ingen bett ennå – bli den første til å gjette! 🍼";
    listEl.appendChild(p);
    return;
  }

  for (const bet of bets) {
    listEl.appendChild(buildCard(bet));
  }
}

function buildCard(bet) {
  const card = document.createElement("article");
  card.className = "bet-card";

  // Header: navn + dato
  const head = document.createElement("div");
  head.className = "bet-head";
  const nameEl = document.createElement("span");
  nameEl.className = "bet-name";
  nameEl.textContent = bet.navn || "Ukjent";
  const dateEl = document.createElement("span");
  dateEl.className = "bet-date";
  dateEl.textContent = formatTimestamp(bet.opprettet);
  head.append(nameEl, dateEl);
  card.appendChild(head);

  // "Har gjettet på …"
  if (bet.gjettetNavn) {
    const g = document.createElement("p");
    g.className = "bet-guessed";
    g.append(document.createTextNode("Har gjettet på "));
    const who = document.createElement("span");
    who.className = "who";
    who.textContent = bet.gjettetNavn;
    g.appendChild(who);
    g.appendChild(document.createTextNode(":"));
    card.appendChild(g);
  }

  // Detaljliste
  const details = [
    ["Kjønn", bet.kjonn],
    ["Fødselsdato", bet.fodselsdato ? formatDate(bet.fodselsdato) : null],
    ["Klokkeslett", bet.klokkeslett ? formatTime(bet.klokkeslett) : null],
    ["Vekt", bet.vekt != null ? formatWeight(bet.vekt) : null],
    ["Lengde", bet.lengde != null ? bet.lengde + " cm" : null],
  ].filter(([, v]) => v != null && v !== "");

  if (details.length) {
    const ul = document.createElement("ul");
    ul.className = "bet-details";
    for (const [k, v] of details) {
      const li = document.createElement("li");
      const ks = document.createElement("span");
      ks.className = "k";
      ks.textContent = k + ": ";
      li.append(ks, document.createTextNode(v));
      ul.appendChild(li);
    }
    card.appendChild(ul);
  }

  // Bonus
  if (bet.bonus) {
    const b = document.createElement("p");
    b.className = "bet-extra";
    const k = document.createElement("span");
    k.className = "k";
    k.textContent = "Bonus: ";
    b.append(k, document.createTextNode(bet.bonus));
    card.appendChild(b);
  }

  // Kommentar
  if (bet.kommentar) {
    const c = document.createElement("p");
    c.className = "bet-comment";
    c.textContent = "„" + bet.kommentar + "”";
    card.appendChild(c);
  }

  // Slett-knapp
  const actions = document.createElement("div");
  actions.className = "bet-actions";
  const del = document.createElement("button");
  del.type = "button";
  del.className = "btn-delete";
  del.textContent = "🗑 Slett bett";
  del.addEventListener("click", () => askDelete(bet));
  actions.appendChild(del);
  card.appendChild(actions);

  return card;
}

// ---------- Modal ----------
function askDelete(bet) {
  pendingDelete = { id: bet.id, name: bet.navn };
  const who = bet.navn ? bet.navn : "dette bettet";
  confirmText.textContent =
    "Er du sikker på at du vil slette bettet til " + who + "? Dette kan ikke angres.";
  overlay.hidden = false;
  confirmDeleteBtn.focus();
}

function closeModal() {
  overlay.hidden = true;
  pendingDelete = null;
  confirmDeleteBtn.disabled = false;
  confirmDeleteBtn.textContent = "Ja, slett bettet";
}

confirmCancelBtn.addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !overlay.hidden) closeModal();
});

// ---------- Hjelpefunksjoner ----------
function emptyToNull(v) {
  const t = (v || "").trim();
  return t === "" ? null : t;
}
function numOrNull(v) {
  const t = (v || "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const MONTHS = [
  "januar", "februar", "mars", "april", "mai", "juni",
  "juli", "august", "september", "oktober", "november", "desember",
];

function formatDate(iso) {
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts.map(Number);
  if (!m || !d) return iso;
  return d + ". " + MONTHS[m - 1] + " " + y;
}

function formatTime(t) {
  return String(t).slice(0, 5);
}

function formatWeight(grams) {
  const s = String(grams).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return s + " gram";
}

function formatTimestamp(ts) {
  // Firestore Timestamp -> Date. Kan være null rett etter innsending.
  if (!ts) return "nettopp";
  const d = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getDate() + ". " + MONTHS[d.getMonth()] + " " + d.getFullYear() +
    ", " + pad(d.getHours()) + ":" + pad(d.getMinutes())
  );
}

function setMessage(text, kind) {
  formMsg.textContent = text;
  formMsg.className = "form-message" + (kind ? " " + kind : "");
}
function setStatus(text, kind) {
  statusEl.hidden = false;
  statusEl.textContent = text;
  statusEl.className = "book-status" + (kind ? " " + kind : "");
}
