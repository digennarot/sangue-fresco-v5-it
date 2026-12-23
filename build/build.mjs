// Genera il compendio Avventura da sorgente.md. Uso: node build/build.mjs   (Foundry chiuso o modulo non caricato)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { correzioni, guidaStoria, comincia, consultazione, nonLeggere } from "./testo.mjs";

const QUI = import.meta.dirname, MODULO = path.join(QUI, "..");
const FOUNDRY = process.env.FOUNDRY_INSTALL ?? path.join(process.env.LOCALAPPDATA, "Programs/Foundry Virtual Tabletop/resources/app");
const { ClassicLevel } = createRequire(path.join(FOUNDRY, "package.json"))("classic-level");

const DADI = { S: ["success", "successo"], C: ["critical", "critico"], V: ["failure", "faccia vuota"], HS: ["hunger-success", "successo Fame"], HC: ["hunger-critical", "critico Fame"], BF: ["bestial-failure", "fallimento bestiale"] };
const ID = k => crypto.createHash("sha256").update("sangue-fresco:" + k).digest("hex").slice(0, 16);
const stats = { coreVersion: "14.370", systemId: "wod5e", systemVersion: "5.3.29", createdTime: 0, modifiedTime: 0, lastModifiedBy: null };
const wod = "systems/wod5e/assets/icons/";

/* ---------- Testo ---------- */
const GLOBALI = [["contatto di sguardi", "contatto di sguardo"], ["dad**i** normali", "dadi normali"], ["stabilità dal **Narratore**", "stabilita dal **Narratore**"], ["tutti i tuoi i tuoi risparmi", "tutti i tuoi risparmi"],
  ["della Besta,", "della Bestia,"], ["excarcerati", "ex carcerati"], ["**Investigare****:**", "**Investigare:**"], ["volumi e tombe nascoste", "volumi e tomi nascosti"], ["darti quello che ti serve_", "darti quello che ti serve._"],
  ["abbandonarsi a una furia cieca", "abbandonarsi a una furia cieca."], ["si accorgerà di me.", "si accorgerà di me.”"], ["uno di questi: sono", "uno di questi simboli, {S} {C} {HS} {HC}, sono"],
  ["ti hanno solo reso/a ancora migliore", "ti hanno solo fatto migliorare ancora"], ["corpineutri", "corpi neutri"], ["che la stanotte la", "che stanotte la"], ["per uno<br>nuovo", "per un<br>nuovo"], ["**Armi** **Ferine**", "**Armi Ferine**"]];
const usate = new Set();
const righe = fs.readFileSync(path.join(QUI, "sorgente.md"), "utf8").split(/\r?\n/).map((r, i) => {
  for (const [da, a] of correzioni[i + 1] ?? []) { assert(r.includes(da), `riga ${i + 1}: manca «${da}»`); r = r.replace(da, a); }
  for (const g of GLOBALI) if (r.includes(g[0]) && !(g[1].startsWith(g[0]) && r.includes(g[1]))) { r = r.replaceAll(g[0], g[1]); usate.add(g); }
  return r;
});
for (const g of GLOBALI) assert(usate.has(g), `correzione mai usata: ${g[0]}`);
const riga = n => righe[n - 1];

const PROPRI = "Blake Parker Markus Dean Jackie Sage Fame Bestia Broken Wheel Cicero Violet Club Armitage Hotel Camarilla Seconda Inquisizione Inquisizione Masquerade Principe Sangue Rossore Impeto Volontà Umanità Macchie Risonanza Narratore Test Dadi Danno Mondo Tenebra Clan Rimorso Discipline Disciplina Risveglio Ventrue Vampiri Azioni".split(" ");
/** I titoli dell'originale sono in maiuscolo o in title case: qui solo iniziale e nomi propri. */
function titolo(t) {
  t = t.replace(/[*_]/g, "").replace(/:$/, "").trim();
  const mappa = new Map(PROPRI.map(p => [p.toLowerCase(), p]));
  t = t.toLowerCase().replace(/[a-zà-ú]+/g, p => mappa.get(p) ?? p);
  t = t.replace(/\btest\b/gi, "test").replace(/\bdanno\b/gi, "danno").replace(/\bdadi\b/gi, "dadi").replace(/\bazioni\b/gi, "azioni").replace("a Seconda", "a seconda").replace(/^\((.*)\)$/, "$1");
  return t.replace(/[a-zà-ú]/i, c => c.toUpperCase());
}
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Markdown in linea → HTML. Il PDF ha spezzato grassetti e corsivi: li ricompongo come stati, carattere per carattere. */
function inline(t, { leggi = false } = {}) {
  t = t.replace(/__{2,}/g, "\u0001").replace(/^■\s*/, "");
  const pezzi = []; let b = false, i = false, buf = "";
  const chiudi = () => { if (buf) pezzi.push({ t: buf, b, i }); buf = ""; };
  for (let k = 0; k < t.length; k++) {
    if (t.startsWith("**", k)) { chiudi(); b = !b; k++; }
    else if (t[k] === "_") { chiudi(); i = !i; }
    else buf += t[k];
  }
  chiudi();
  // spazi fuori dai marcatori e davanti alla punteggiatura
  for (let k = 1; k < pezzi.length; k++) {
    if (/[’(“]\s+$/.test(pezzi[k - 1].t)) pezzi[k - 1].t = pezzi[k - 1].t.trimEnd();
    if (/^\s*[.,;:!?)”]/.test(pezzi[k].t)) { pezzi[k].t = pezzi[k].t.trimStart(); pezzi[k - 1].t = pezzi[k - 1].t.trimEnd(); }
  }
  const uniti = [];
  for (const p of pezzi) {
    if (leggi) p.i = false;
    const u = uniti.at(-1);
    if (u && (!p.t.trim() || (u.b === p.b && u.i === p.i))) u.t += p.t; else uniti.push({ ...p });
  }
  return uniti.map(p => {
    const [, a, m, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(p.t);
    let h = esc(m); if (!h) return a + z;
    if (p.i) h = `<em>${h}</em>`; if (p.b) h = `<strong>${h}</strong>`;
    return a + h + z;
  }).join("").replace(/\u0001/g, "______").replace(/ {2,}/g, " ").replace(/ +([,;:!?)”]|\.(?!\.))/g, "$1")
    .replace(/'/g, "’").replace(/(^|[^\p{L}])((?:[dns]?e|a|da|su|que)?ll|l|un|d|c|s)’ (?=[aeiouhàèé])/giu, "$1$2’").replace(/“/g, "«").replace(/”/g, "»").replace(/\{(HS|HC|BF|S|C|V)\}/g, (_, d) =>
      `<img class="sf-dado${d.length > 1 ? " fame" : ""}" src="${wod}dice/vampire/${DADI[d][0]}.png" alt="${DADI[d][1]}" title="${DADI[d][1]}">`).trim();
}

function blocchi(testo) {           // [{n, testo}] → blocchi
  const out = [];
  for (const { n, t: r } of testo) {
    const t = r.trim();
    if (!t || t === "---" || t.startsWith("<!--")) { out.push(null); continue; }
    let m;
    if ((m = /^#+\s*(.+)$/.exec(t))) out.push({ k: "h", t: m[1], n });
    else if ((m = /^\*\*([A-ZÀ-Ú ]{6,})\*\* (.+)$/.exec(t))) out.push({ k: "h", t: m[1], n }, { k: "p", t: m[2], n });
    else if (/^(- |■)/.test(t)) for (const v of t.split(/\s*■\s*/).filter(v => v && v !== "-")) out.push({ k: "li", t: v.replace(/^- /, ""), n });
    else if (out.at(-1)) out.at(-1).t += " " + t;
    else out.push({ k: "p", t, n });
  }
  return out.filter(Boolean);
}
function html(bl, livello = 2, regola = false) {
  let h = "", lista = false;
  for (const { k, t, n } of bl) {
    if (lista && k !== "li") { h += "</ul>"; lista = false; }
    if (k === "h") h += `<h${livello}>${inline(titolo(t))}</h${livello}>`;
    else if (k === "li") { if (!lista) { h += "<ul>"; lista = true; } h += `<li>${inline(t)}</li>`; }
    else {
      const soloCorsivo = /^(\*\*)?_/.test(t) && !inline(t).replace(/<(em|strong)>.*?<\/\1>/g, "").replace(/[\s.,;:!?«»()…]/g, "");
      const leggi = n && !regola && !nonLeggere.has(n) && (soloCorsivo || (n >= 359 && n <= 399 && t.startsWith("**_")));
      h += leggi ? `<blockquote class="sf-leggi"><p>${inline(t, { leggi: true })}</p></blockquote>` : `<p>${inline(t)}</p>`;
    }
  }
  return (h + (lista ? "</ul>" : "")).replaceAll(`</p></blockquote><blockquote class="sf-leggi"><p>`, "</p><p>");
}
const viste = new Set();
function pezziHtml(pezzi, liv, regola) {
  return pezzi.map(p => {
    if (p === "{TABELLA_AZIONI}") return tabellaAzioni();
    if (p.box) return `<section class="sf-regola">${pezziHtml(p.box, 3, true)}</section>`;
    let src;
    if (typeof p === "string") src = [{ t: p }];
    else if (typeof p === "number") src = [{ n: p, t: riga(p) }];
    else if (p.j) { const c = p.j.map(n => riga(n).trim()); const lista = c[0].startsWith("- ");
      src = [{ n: p.j[0], t: (lista ? "- " : "") + c.map(x => x.replace(/^- /, "")).join(" ").replace(/_ _/g, " ") }]; }
    else src = Array.from({ length: p[1] - p[0] + 1 }, (_, i) => ({ n: p[0] + i, t: riga(p[0] + i) }));
    for (const s of p.j ?? src.map(s => s.n)) viste.add(s);
    return html(blocchi(src), liv, regola);
  }).join("").replaceAll("</ul><ul>", "");
}
function tabellaAzioni() {
  const r = Array.from({ length: 10 }, (_, i) => 1919 + i).filter(n => n !== 1920).map(n => (viste.add(n), riga(n).slice(1, -1).split("|")));
  const cella = (c, tag) => { const v = c.replace(/\*\*<br>\*\*|<br>/g, " ").replace(/\*\*/g, ""); const basso = tag === "td" && c.includes("**") && Number(v) <= 3;
    return `<${tag}>${basso ? `<span class="sf-basso">${v}</span>` : tag === "td" && c.includes("**") ? `<strong>${v}</strong>` : v}</${tag}>`; };
  viste.add(1920);
  return `<table><thead><tr>${r[0].map(c => cella(c, "th")).join("")}</tr></thead><tbody>${r.slice(1).map(x => `<tr>${x.map((c, i) => cella(c, i ? "td" : "th")).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ---------- Documenti ---------- */
const cartelle = [], actors = [], items = [], journal = [], tables = [];
const cartella = (k, name, type, padre = null, color = "#5c0f14") => { cartelle.push({ _id: ID("f:" + k), name, type, folder: padre, sorting: "m", sort: cartelle.length * 1000, color, flags: {}, _stats: stats }); return ID("f:" + k); };
const fD = cartella("d", "Sangue Fresco", "JournalEntry"), fDP = cartella("dp", "Diari dei personaggi", "JournalEntry", fD);
const fA = cartella("a", "Sangue Fresco", "Actor"), fPG = cartella("pg", "Personaggi", "Actor", fA), fPNG = cartella("png", "Personaggi del Narratore", "Actor", fA), fINQ = cartella("inq", "Inquisitori", "Actor", fA), fVIT = cartella("vit", "Vittime", "Actor", fA);
const fT = cartella("t", "Sangue Fresco", "RollTable"), fI = cartella("i", "Sangue Fresco", "Item");

const pagina = (k, name, content, { level = 1, own = -1, sort = 0 } = {}) => ({ _id: ID("p:" + k), name, type: "text", title: { show: true, level }, text: { format: 1, content }, sort, ownership: { default: own }, flags: {}, _stats: stats });
const diario = (k, name, pages, own = 0, folder = fD) => { pages.forEach((p, i) => p.sort = (i + 1) * 100000); journal.push({ _id: ID("j:" + k), name, pages, folder, sort: (journal.length + 1) * 1000, ownership: { default: own }, flags: {}, _stats: stats }); };
const oggetto = (k, name, type, img, system) => ({ _id: ID("i:" + k), name, type, img, system, effects: [], folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: stats });
const attore = (k, name, type, folder, img, system, its = []) => actors.push({ _id: ID("a:" + k), name, type, img, system, items: its, effects: [], folder, sort: actors.length * 1000, ownership: { default: 0 },
  prototypeToken: { name, actorLink: type !== "spc", texture: { src: img }, displayName: 20, disposition: type === "spc" ? 0 : 1 }, flags: {}, _stats: stats });
const riserva = (k, vie) => Object.fromEntries(vie.map((v, i) => [ID(`d:${k}:${i}`), { path: VIE[v] ?? v }]));

const crea = (k, name, mappa, own) => diario(k, name, mappa.map(([pk, t, pz, level]) => pagina(pk, t, pezziHtml(pz, 2), { level })), own);
crea("comincia", "Comincia da qui", comincia, 2);
crea("storia", "Guida alla storia", guidaStoria, 0);
crea("consultazione", "Guida di consultazione", consultazione, 2);
const intest = ["", "Personaggio", "Giocatore", "Clan", "Rapporti"];
diario("mappa", "Mappa relazionale", [pagina("mappa", "Mappa relazionale", `<p>Per ogni personaggio annotate che cosa prova per gli altri. Aggiornate la mappa quando i rapporti cambiano.</p><table><thead><tr>${intest.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${[1, 2, 3, 4, 5].map(n => `<tr><th>${n}</th><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table>`, { own: 3 })], 3);

/* ---------- Personaggi ---------- */
const ATT = { Forza: "strength", Destrezza: "dexterity", Costituzione: "stamina", Carisma: "charisma", Persuasione: "manipulation", Autocontrollo: "composure", Intelligenza: "intelligence", Prontezza: "wits", Fermezza: "resolve" };
const ABI = { Allerta: "awareness", "Armi da Fuoco": "firearms", Atletica: "athletics", "Autorità": "leadership", Bassifondi: "streetwise", Convincere: "persuasion", Criminalità: "larceny", Finanza: "finance", "Furtività": "stealth", Galateo: "etiquette", Guidare: "drive", Intimidire: "intimidation", Intuito: "insight", Investigare: "investigation", Mischia: "melee", Occulto: "occult", Politica: "politics", Rissa: "brawl", Sopravvivenza: "survival", Sotterfugio: "subterfuge", Tecnologia: "technology" };
const DIS = { Dominazione: "dominate", Ascendente: "presence", Auspex: "auspex", Oscurazione: "obfuscate", Potenza: "potence", Proteide: "protean", "Animalità": "animalism", "Stregoneria del Sangue": "sorcery" };
const VIE = { ...Object.fromEntries(Object.entries(ATT).map(([n, k]) => [n, "attributes." + k])), ...Object.fromEntries(Object.entries(ABI).map(([n, k]) => [n, "skills." + k])), ...Object.fromEntries(Object.entries(DIS).map(([n, k]) => [n, "disciplines." + k])) };
const AZ = { Attacco: ["Forza", "Rissa"], Pistola: ["Autocontrollo", "Armi da Fuoco"], Morso: ["Forza", "Rissa"], Investigare: ["Intelligenza", "Investigare"], Scassinare: ["Destrezza", "Criminalità"], Intuito: ["Intelligenza", "Intuito"], "Movimento Silenzioso": ["Destrezza", "Furtività"] };
const TIRI = { Comando: ["Carisma", "Dominazione"], "Annebbiare la Mente": ["Carisma", "Dominazione"], "Percepire l’Invisibile": ["Prontezza", "Auspex"], "Percepire la Bestia": ["Prontezza", "Animalità"] };
const CACCIA = { Marsh: ["Forza", "Rissa"], Rain: ["Persuasione", "Sotterfugio"] };
const PG = [["Alex", 2064], ["Blake", 2268], ["Jay", 2471], ["Marsh", 2677], ["Rain", 2877], ["Sam", 3076], ["Terry", 3277], [null, 3484]];
const pallini = t => (t.match(/●/g) ?? []).length;
const scarti = [];

for (let p = 0; p < 7; p++) {
  const [nome, da] = PG[p], fine = PG[p + 1][1];
  let src = Array.from({ length: fine - da }, (_, i) => ({ n: 0, t: riga(da + i) }));
  if (nome === "Blake") { const i = src.findIndex(x => x.t.startsWith("Aleister")); src.splice(i, 5, { n: 0, t: [0, 2, 4].map(d => src[i + d].t).join(" ").replace("_** **_", " ") }); }
  if (nome === "Rain") { const i = src.findIndex(x => x.t.startsWith("**_Criminalità_**")); src[i].t = ""; const j = src.findIndex(x => x.t.startsWith("- (Scassinare")); src[j].t = "- Criminalità (Scassinare Serrature): ●●○○○"; }
  const sez = []; for (const b of blocchi(src)) (b.k === "h" ? sez.push({ t: b.t, b: [] }) : 0) || sez.at(-1).b.push(b);
  for (const s of sez) s.b = s.b.filter(b => b.k !== "h");
  const S = t => { const s = sez.find(s => s.t === t); assert(s, `${nome}: manca ${t}`); return s; };
  const iAz = sez.indexOf(S("AZIONI")), iDis = sez.indexOf(S("DISCIPLINE"));
  // Paragrafi finiti in coda al Segreto nell'impaginato
  const segreto = sez.at(-1); assert(/ricordo che ti perseguita/.test(segreto.t));
  S("INFORMAZIONI SUI FRATELLI").b.push(...segreto.b.splice(1));
  // Caratteristiche
  const tratti = [...S("ATTRIBUTI").b, ...S("ABILITÀ").b].filter(b => b.k === "li").map(b => /^(.+?)(?: \((.+)\))?: ([●○]+)$/.exec(b.t));
  assert(tratti.every(Boolean), nome); const val = {}, attributes = {}, skills = {};
  for (const [, n, spec, dots] of tratti) { val[n] = pallini(dots);
    if (ATT[n]) attributes[ATT[n]] = { value: val[n] };
    else { assert(ABI[n], n); skills[ABI[n]] = { value: val[n], bonuses: spec ? [{ source: spec, value: 1, paths: ["skills." + ABI[n]], displayWhenInactive: true }] : [] }; } }
  assert.equal(Object.keys(attributes).length, 9, nome);
  // Discipline: nome e pallini possono comparire in quest'ordine o nell'altro
  const disc = [], fineDis = sez.indexOf(S("INFORMAZIONI SUI FRATELLI")); let sospesi = 0;
  for (const s of sez.slice(iDis + 1, fineDis)) { const n = pallini(s.t), nm = s.t.replace(/[●○]/g, "").trim();
    if (nm) { disc.push({ nm, v: n || sospesi, b: s.b }); sospesi = 0; }
    else if (disc.length && !disc.at(-1).v) { disc.at(-1).v = n; disc.at(-1).b.push(...s.b); } else sospesi = n; }
  const its = [], disciplines = {};
  const tiro = (k, name, vie, tot, desc) => { const base = vie.reduce((a, v) => a + (val[v] ?? 0), 0), mod = tot - base; if (mod) scarti.push(`${nome}, ${name}: ${tot} = ${vie.join(" + ")} ${mod > 0 ? "+" : ""}${mod}`);
    its.push(oggetto(`${nome}:${k}`, name, "customRoll", wod + "items/custom-roll.png", { description: `${desc}<p><em>Riserva: ${vie.map(v => `${v} ${val[v] ?? 0}`).join(" + ")}${mod ? `, modificatore ${mod > 0 ? "+" : ""}${mod}` : ""}.</em></p>`, modifier: mod, dicepool: riserva(nome + k, vie), source: { book: "Sangue Fresco", page: "" } })); };
  for (const d of disc) { const id = DIS[d.nm]; assert(id && d.v > 0, `${nome}: ${d.nm}`); val[d.nm] = d.v;
    const txt = d.b.map(b => b.t).join(" "), parti = txt.split(/\*\*([^*]+)\*\* - /);
    disciplines[id] = { value: d.v, visible: true, description: `<p>${inline(parti[0])}</p>` };
    d.p = []; for (let i = 1; i < parti.length; i += 2) { const pn = parti[i], pt = parti[i + 1].trim(); d.p.push(pn);
      its.push(oggetto(`${nome}:pot:${pn}`, pn, "power", wod + "items/discipline.png", { description: `<p>${inline(pt)}</p>`, level: d.v === 2 && i > 1 ? 2 : 1, cost: /Fai una \*\*Prova di Risveglio/.test(pt) ? 1 : 0, discipline: id, dicepool: TIRI[pn] ? riserva(nome + pn, TIRI[pn]) : {}, source: { book: "Sangue Fresco", page: "" } }));
      if (TIRI[pn]) { const at = Number(/(\d+) dadi/.exec(pt)[1]), so = TIRI[pn].reduce((a, v) => a + (val[v] ?? 0), 0); assert.equal(so, at, `${nome} ${pn}`); } }
    d.html = `<h3>${d.nm} ${"●".repeat(d.v)}</h3><p>${inline(parti[0])}</p>` + d.p.map((pn, i) => `<p><strong>${pn}</strong>: ${inline(parti[i * 2 + 2])}</p>`).join(""); }
  assert.equal(its.length, 3, `${nome}: tre poteri`);
  // Azioni
  const az = S("AZIONI").b; let nAz = 0;
  for (let i = 0; i < az.length; i++) { const m = /^\*\*(.+?):\*\* (.+)$/.exec(az[i].t); if (!m) continue; nAz++;
    const desc = `<p>${inline(m[2])}</p>` + (az[i + 1] && !/^\*\*.+?:\*\*/.test(az[i + 1].t) ? `<p>${inline(az[i + 1].t)}</p>` : "");
    if (m[1] === "Attacco") { const v = [...m[2].matchAll(/(\d+) dadi \(([^)]*)\)/g)]; assert(v.length, nome);
      for (const [, n, q] of v) /Pistola/.test(q) ? tiro("pistola", "Attacco (pistola, +2 danni)", AZ.Pistola, +n, desc) : tiro("mani", "Attacco (a mani nude)", AZ.Attacco, +n, desc); continue; }
    const tot = Number(/^(\d+) dad/.exec(m[2])[1]);
    const soc = { Convincere: "Convincere", Intimidire: "Intimidire" }[m[1]];
    const migliore = (val.Carisma >= val.Persuasione) ? "Carisma" : "Persuasione";
    tiro(m[1], m[1], soc ? [migliore, soc] : AZ[m[1]], tot, desc); }
  const cb = S("INFORMAZIONI SUI FRATELLI").b.find(b => b.t.includes("Tiro di Caccia Veloce")), ct = /\*\*Tiro di Caccia Veloce:\*\* (.+)$/.exec(cb.t)[1];
  tiro("caccia", "Caccia Veloce", CACCIA[nome] ?? ["Persuasione", "Convincere"], +/(\d+) dadi/.exec(ct)[1], `<p>${inline(ct)}</p>`);
  if (nome === "Marsh") tiro("nascosto", "Restare nascosto (contro Auspex)", ["Prontezza", "Oscurazione"], 6, "<p>Per Manto d’Ombre e Passaggio Inosservato, quando qualcuno cerca di rilevarti con Auspex.</p>");
  const clan = S("CLAN").b[0].t.replace(/[*_]/g, ""), par = b => `<p>${inline(b.t)}</p>`;
  its.push(oggetto(nome + ":clan", clan, "clan", "icons/svg/blood.svg", { description: S("BACKGROUND DEL CLAN").b.map(par).join(""), bane: S("DEBOLEZZA DI CLAN").b.map(par).join(""), source: { book: "Sangue Fresco", page: "" } }));
  its.forEach((o, i) => o.sort = i * 1000);
  const desc = S("DESCRIZIONE").b, amb = desc.map(b => /^\*\*(Ambizione|Desiderio):\*\* (.+)$/.exec(b.t)).filter(Boolean), testa = n => amb.find(a => a[1] === n)[2];
  attore(nome, nome, "vampire", fPG, "icons/svg/cowled.svg", { attributes, skills, disciplines, health: { max: 5, value: 5 }, willpower: { max: 5, value: 5 }, humanity: { value: 7, stains: 0 }, hunger: { value: 2, max: 5 }, blood: { potency: 0 },
    headers: { ambition: testa("Ambizione"), desire: testa("Desiderio"), chronicle: "Sangue Fresco" }, equipment: S("EQUIPAGGIAMENTO").b.map(par).join(""),
    biography: html(S("BACKGROUND").b) + `<h3>È andato tutto storto</h3>` + html(sez.find(s => s.t.startsWith("È ANDATO")).b) }, its);
  const blocco = (s, l = 2) => `<h${l}>${inline(titolo(s.t))}</h${l}>` + html(s.b, 3);
  const primo = sez.slice(1, iAz).filter(s => s.t !== "CLAN").map(s => blocco(s.t === "BACKGROUND DEL CLAN" ? { ...s, t: "Clan" } : s)).join("").replace("<h2>Clan</h2>", `<h2>Clan ${clan}</h2>`);
  const secondo = ["AZIONI", "EQUIPAGGIAMENTO", "COME TIRARE"].map(t => blocco(S(t))).join("") + `<p>Gli attributi e le abilità sono sulla scheda: @UUID[Actor.${ID("a:" + nome)}]{${nome}}.</p>`;
  const resto = sez.slice(fineDis); const vuote = { ABBRACCIO: 1, SIRE: 1, SEGRETO: 1 };
  const terzo = `<h2>Discipline</h2>` + disc.map(d => d.html).join("") + resto.map(s => vuote[s.t] ? `<h2>${titolo(s.t)}</h2>` : s.t.startsWith("**_") ? `<p><em>${s.t.replace(/[*_]/g, "")}</em></p>` + html(s.b) : blocco(s)).join("");
  diario("pg" + nome, nome, [pagina(nome + 1, nome, primo), pagina(nome + 2, "Profilo del personaggio", secondo, { own: 0 }), pagina(nome + 3, "Profilo del Fratello", terzo, { own: 0 })], 0, fDP);
}

/* ---------- PNG, vittime, nemici ---------- */
const spc = (k, nome, folder, img, { tipo = "mortal", note, segreti = "", riservaTutti = 0, diff = null, arma = null, eta = "", luogo = "" }) => {
  const its = [], ex = {};
  if (arma) { ex[arma.ab] = { value: arma.n, active: true };
    its.push(oggetto(k + ":arma", arma.nome, "weapon", arma.dist ? "icons/svg/target.svg" : "icons/svg/sword.svg", { weaponType: arma.dist ? "ranged" : "melee", weaponvalue: arma.danno, description: `<p>Attacco ${arma.n}, danno +${arma.danno}${arma.extra ?? ""}.</p>`, dicepool: riserva(k, ["exceptionaldicepools." + arma.ab]) })); }
  attore(k, nome, "spc", folder, img, { spcType: tipo, hasSkillAttributeData: false, health: arma && folder === fINQ ? { max: 6, value: 6 } : undefined, bio: { age: { trueage: eta } }, headers: { concept: luogo, chronicle: "Sangue Fresco" },
    standarddicepools: { physical: { value: riservaTutti }, social: { value: riservaTutti }, mental: { value: riservaTutti } }, exceptionaldicepools: ex,
    generaldifficulty: { normal: diff ?? 0, strongest: diff ?? 0 }, settings: { generalDifficultyEnabled: diff !== null, genericNotesEnabled: true }, genericNotes: note, privatenotes: segreti }, its);
};
const lista = (a, b) => html(blocchi(Array.from({ length: b - a + 1 }, (_, i) => ({ n: 0, t: riga(a + i) }))), 3);
const P = "icons/svg/mystery-man.svg", VAMP = "icons/svg/blood.svg";
const markus = lista(453, 459) + lista(469, 469);
spc("Markus Dean", "Markus Dean", fPNG, VAMP, { tipo: "vampire", luogo: "Capo degli Anarchici", note: "<p>Leader della fazione Anarchica. Uomo molto alto e dal fisico imponente, in un completo moderno di buona sartoria.</p>", segreti: (markus + "<ul><li><em>La Camarilla locale è consapevole che si tratti di un rivale pericoloso.</em></li></ul>").replaceAll("</ul><ul>", "") });
spc("Jackie", "Jackie", fPNG, VAMP, { tipo: "vampire", luogo: "Anarchici", note: "<p>Alleata di Markus. Si sposta in una limousine nera guidata da un dipendente mortale.</p>", segreti: lista(787, 797) });
spc("Sage", "Sage", fPNG, VAMP, { tipo: "vampire", luogo: "Anarchici, Broken Wheel", note: "<p>Una bruna dall’aria seria, in jeans e gilet di pelle.</p>", segreti: lista(859, 869) });
spc("Parker", "Parker", fPNG, P, { luogo: "Guardia riluttante", riservaTutti: 4, note: `<p>${inline(riga(343))}</p>` });
spc("Ray", "Ray", fPNG, P, { luogo: "Portiere del Cicero", note: `<p>${inline(riga(701))}</p><p>${inline(riga(703))}</p>` + lista(705, 711) + lista(719, 719) + `<p>${inline(riga(721))}</p>` });
spc("Allison", "Allison", fPNG, P, { tipo: "ghoul", luogo: "Ghoul della Camarilla, Armitage Hotel", note: `<p>Un’alta donna asiatica in completo blu e bianco, con gioielli coordinati.</p><p>${inline(riga(1009))}</p><p>${inline(riga(1011))}</p>` });

function celle(da, a) { return Array.from({ length: a - da + 1 }, (_, i) => riga(da + i)).filter(r => /^\|\d+\|/.test(r)).map(r => { const c = r.slice(1, -1).split("|"); return c.map((x, i) => i === c.length - 1 ? x : x.replace(/<br>/g, " ").trim()); }); }
function testoCella(t) {
  t = t.replace(/-_<br>_/g, "").replace(/_<br>_/g, " ").replace(/\*\*<br>\*\*/g, " ").replace(/(\S)\*\*(Intimidito|e|Riserva|Destrezza|Intelligenza)/g, "$1 **$2").replace(/\*\*(e|per)(?=\s|\*)/g, "** $1");
  return t.split("■").map(b => b.replace(/^(<br>)+|(<br>)+$/g, "").trim()).filter(Boolean).map(b => {
    const m = /^(\*\*[^*]+\*\*)<br>([\s\S]+)$/.exec(b); const p = x => `<p>${inline(x.replace(/<br>/g, " "))}</p>`;
    return m ? p(m[1]) + p(m[2]) : p(b);
  }).join("");
}
const RIS = { Melanconic: "Melanconica" };
const tabella = (k, name, desc, voci) => tables.push({ _id: ID("t:" + k), name, img: "icons/svg/d10-grey.svg", description: desc, formula: "1d10", replacement: true, displayRoll: true, folder: fT, sort: tables.length * 1000, ownership: { default: 0 }, flags: {}, _stats: stats,
  results: voci.map((v, i) => ({ _id: ID(`r:${k}:${i}`), type: "document", name: v.nome, img: v.img, description: "", documentUuid: "Actor." + ID("a:" + v.k), weight: 1, range: [i + 1, i + 1], drawn: false, flags: {}, _stats: stats })) });
const COMB = { "Dee": { nome: "Shotgun", ab: "firearms", n: 6, danno: 4, dist: true }, "Red": { nome: "Pistola", ab: "firearms", n: 6, danno: 2, dist: true } };
for (const [k, name, da, a] of [["cicero", "Il Cicero", 1303, 1321], ["violet", "Violet Club", 1333, 1351], ["strade", "Le Strade", 1363, 1381]]) {
  const f = cartella("v" + k, name, "Actor", fVIT), r = celle(da, a); assert.equal(r.length, 10, k);
  tabella(k, name, `<p>Vittime: ${name}.</p>`, r.map(([, chi, ris, testo]) => {
    const [n, eta = ""] = chi.split(", "), key = `${k}:${n}`; ris = RIS[ris] ?? ris;
    spc(key, n, f, P, { eta, luogo: name, note: `<p><strong>Risonanza:</strong> ${ris}</p>` + testoCella(testo), arma: COMB[n], riservaTutti: { Natalie: 4, "Andrés": 4 }[n] ?? 0 });
    return { k: key, nome: chi, img: P }; }));
}
const ARMI = [["Mitra", 4, "firearms"], ["Paletto", 0, "melee", " e impalettamento"], ["Fucile d’Assalto", 4, "firearms"], ["Pistola", 2, "firearms"], ["Pistola", 2, "firearms"], ["Revolver", 2, "firearms"], ["Shotgun", 3, "firearms"], ["Pistola", 2, "firearms"], ["Shotgun", 3, "firearms"], ["Coltello", 1, "melee"]];
const inq = [...celle(1395, 1399).map(c => [...c.slice(0, 3), c[3].replace(/\s*(\d)$/, ""), c[3].at(-1), ...c.slice(4)]), ...celle(1409, 1413)];
const RUOLI = { "Kerry Aldano": "Inquisitore esperto", "Jules Walker": "Inquisitore esperto", "Toby Nicholson": "Recluta", "Padre Avery": "Recluta", "Gabriella Osorio": "Recluta" };
tabella("inquisizione", "Nemici: l’Inquisizione", "<p>Un nemico per personaggio rende lo scontro interessante.</p>", inq.map(([, chi, att, armaTxt, tu, ris, testo], i) => {
  const [n, eta] = chi.split(", "), [nome, danno, ab, extra] = ARMI[i]; assert(armaTxt.startsWith(nome) && armaTxt.includes("+" + danno), chi + armaTxt); assert(/^[2-4]$/.test(tu), chi);
  spc("inq:" + n, n, fINQ, "icons/svg/target.svg", { eta, luogo: RUOLI[n] ?? "Inquisitore", diff: +tu, arma: { nome, ab, n: parseInt(att), danno, dist: ab === "firearms", extra },
    note: `<p><strong>Attacco:</strong> ${esc(att)} (${nome}, danno +${danno}${extra ?? ""})<br><strong>Difficoltà a Tiro Singolo:</strong> ${tu}<br><strong>Risonanza:</strong> ${ris}</p>` + testoCella(testo) });
  return { k: "inq:" + n, nome: chi, img: "icons/svg/target.svg" }; }));

items.push({ ...oggetto("pistola", "Pistola", "weapon", "icons/svg/target.svg", { weaponType: "ranged", weaponvalue: 2, description: "<p>La pistola offerta da Markus (o da Allison). Danno +2. Il tiro usa Autocontrollo + Armi da Fuoco.</p>", dicepool: riserva("pistola", ["attributes.composure", "skills.firearms"]), source: { book: "Sangue Fresco", page: "" } }), folder: fI });

/* ---------- Collegamenti ---------- */
const NOMI = { Markus: "Markus Dean", "Markus Dean": "Markus Dean", Jackie: "Jackie", Sage: "Sage", Parker: "Parker", Ray: "Ray", Allison: "Allison", Dee: "cicero:Dee", "Andrés": "violet:Andrés", Red: "strade:Red" };
for (const n of PG.slice(0, 7)) NOMI[n[0]] = n[0];
const idAttori = new Set(actors.map(a => a._id)), dovePagina = {};
for (const j of journal) for (const p of j.pages) dovePagina[p._id] = j._id;
for (const j of journal) for (const p of j.pages) {
  let c = p.text.content.replace(/\[\[(?:(t):)?(\w+)\|([^\]]+)\]\]/g, (_, t, k, testo) => {
    const id = ID((t ? "t:" : "p:") + k); assert(t ? tables.some(x => x._id === id) : dovePagina[id], "link " + k);
    return t ? `@UUID[RollTable.${id}]{${testo}}` : `@UUID[JournalEntry.${dovePagina[id]}.JournalEntryPage.${id}]{${testo}}`; });
  if (j.name === "Guida alla storia") { const gia = new Set(); c = c.replace(/<strong>([^<]+)<\/strong>/g, (m, n) => { const k = NOMI[n]; if (!k || gia.has(k)) return m; gia.add(k); assert(idAttori.has(ID("a:" + k)), k); return `<strong>@UUID[Actor.${ID("a:" + k)}]{${n}}</strong>`; }); }
  p.text.content = c;
}

/* ---------- Controlli e scrittura ---------- */
const tutto = [...cartelle, ...actors, ...items, ...journal, ...tables, ...journal.flatMap(j => j.pages), ...actors.flatMap(a => a.items)].map(d => d._id);
assert.equal(new Set(tutto).size, tutto.length, "ID duplicati");
assert.deepEqual([actors.length, tables.length, journal.length], [7 + 6 + 30 + 10, 4, 11]);
for (const j of journal) for (const p of j.pages) {
  const c = p.text.content; assert(c.length > 80, p.name);
  const nudo = c.replace(/@UUID\[[^\]]+\]/g, "");
  assert(!/\*\*|\[\[|undefined|\{[A-Z]+\}| _|_ |<br>\s*<br>/.test(nudo.replace(/_{6}/g, "")), `${j.name}/${p.name}: residui di Markdown: ${/.{30}(\*\*|\[\[|undefined| _|_ ).{20}/.exec(nudo)?.[0]}`);
  for (const t of ["p", "ul", "li", "em", "strong", "blockquote", "section", "table"]) assert.equal(c.split(`<${t}>`).length + c.split(`<${t} `).length, c.split(`</${t}>`).length + 1, `${p.name}: <${t}>`);
  if ((c.match(/«/g) ?? []).length !== (c.match(/»/g) ?? []).length) console.warn("virgolette spaiate:", j.name, "/", p.name);
}
// Righe della parte narrativa rimaste fuori dai diari
const fuori = []; for (let n = 9; n <= 2050; n++) { const t = riga(n)?.trim(); if (t && !viste.has(n) && !/^(#|---|<!--|\|)/.test(t)) fuori.push(`${n}: ${t.slice(0, 90)}`); }
fs.writeFileSync(path.join(QUI, "rapporto.txt"), `RIGHE NON IMPORTATE\n${fuori.join("\n")}\n\nRISERVE CHE NON COINCIDONO CON ATTRIBUTO + ABILITÀ\n${scarti.join("\n")}\n`);

const avventura = { _id: ID("avventura"), name: "Sangue Fresco", img: null, caption: "<p>Lo Starter Set di Vampiri: la Masquerade, quinta edizione</p>",
  description: "<p>Sette Fratelli appena Abbracciati si svegliano in una cella frigorifera. Importa tutto e comincia dalla pagina <strong>Come usare questo modulo</strong>, nel diario <strong>Guida alla storia</strong>.</p>",
  actors, items, journal, tables, folders: cartelle, combats: [], scenes: [], macros: [], cards: [], playlists: [], folder: null, sort: 0, flags: {}, _stats: stats };
const dest = path.join(MODULO, "packs/avventura"); fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(path.dirname(dest), { recursive: true });
const db = new ClassicLevel(dest, { keyEncoding: "utf8", valueEncoding: "json" });
await db.put("!adventures!" + avventura._id, avventura); await db.compactRange("!", "~"); await db.close();
fs.writeFileSync(path.join(QUI, "avventura.json"), JSON.stringify(avventura, null, 1));
console.log(`${actors.length} schede, ${journal.length} diari (${journal.flatMap(j => j.pages).length} pagine), ${tables.length} tabelle; ${fuori.length} righe non importate`);
