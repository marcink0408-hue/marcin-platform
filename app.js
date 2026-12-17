import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, onValue, set, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyBEtK6o8FZp77jirfXeHM-pnVtsMATr3-g",
    authDomain: "monopoly-go-c374f.firebaseapp.com",
    databaseURL: "https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "monopoly-go-c374f",
    storageBucket: "monopoly-go-c374f.firebasestorage.app",
    messagingSenderId: "742516847762",
    appId: "1:742516847762:web:63310d925413276fe1624b"
};

const MEDIA = { prad: { jednostka: "kWh" }, gaz: { jednostka: "m³" }, woda: { jednostka: "m³" } };

let db, firebaseReady = false;
try {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    firebaseReady = true;
    setSync("ok", "Połączono z Firebase");
} catch (e) {
    console.error("Błąd Firebase:", e);
    setSync("error", "Błąd Firebase (sprawdź firebaseConfig)");
}

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".tab-panel");

function setSync(kind, text) {
    const dot = document.getElementById("sync-dot");
    const txt = document.getElementById("sync-text");
    if (!dot || !txt) return;
    dot.className = "sync-dot " + kind;
    txt.textContent = text;
}

function isTyping() {
    const a = document.activeElement;
    return a && a.tagName === "INPUT";
}

function showTab(key) {
    tabs.forEach(t => { const act = t.dataset.tab === key; t.classList.toggle("active", act); t.setAttribute("aria-selected", act); });
    panels.forEach(p => { const act = p.dataset.panel === key; p.classList.toggle("active", act); });
}
tabs.forEach(t => t.addEventListener("click", () => showTab(t.dataset.tab)));

function formatPL(num, dec = 2) {
    if (!Number.isFinite(num)) return "–";
    return num.toFixed(dec).replace(".", ",");
}

// ========== PRĄD ==========
function gPrad(id) { return parseFloat(document.getElementById(id).value) || 0; }
function calcPrad() {
    const am = Math.max(0, gPrad("curr-peak-am-prad") - gPrad("prev-peak-am-prad"));
    const pm = Math.max(0, gPrad("curr-peak-pm-prad") - gPrad("prev-peak-pm-prad"));
    const off = Math.max(0, gPrad("curr-offpeak-prad") - gPrad("prev-offpeak-prad"));
    const used = am + pm + off;
        const rd = new Date(document.getElementById("reading-date-prad").value);
    const ps = new Date(document.getElementById("period-start-date-prad").value);
    const pe = new Date(document.getElementById("period-end-date-prad").value);
    if (isNaN(rd) || isNaN(ps) || isNaN(pe)) return;
    const totalDays = Math.max(1, Math.round((pe - ps) / 86400000));
    let daysPassed = Math.round((rd - ps) / 86400000);
    if (daysPassed < 1) daysPassed = 1;
    if (daysPassed > totalDays) daysPassed = totalDays;
    const daysRemaining = Math.max(0, totalDays - daysPassed);
    const daily = used / daysPassed;
    const ratio = daysRemaining > 0 && daysPassed > 0 ? daysRemaining / daysPassed : 0;
    const totalPred = used * (1 + ratio);
    const predExtra = totalPred - used;
        const sellAm = gPrad("price-sell-am-prad"), sellPm = gPrad("price-sell-pm-prad"), sellOff = gPrad("price-sell-off-prad");
    const distAm = gPrad("price-dist-am-prad"), distPm = gPrad("price-dist-pm-prad"), distOff = gPrad("price-dist-off-prad");
    const fixed = gPrad("fixed-fees-prad");
    const vat = (gPrad("vat-rate-prad") || 23) / 100;
    const costSellVar = am * sellAm + pm * sellPm + off * sellOff;
    const costDistVar = am * distAm + pm * distPm + off * distOff;
    const fixedSell = 8.50, fixedDist = fixed - fixedSell;
    const costSell = costSellVar + fixedSell;
    const costDist = costDistVar + fixedDist;
    const costNetto = costSell + costDist;
    const costVat = costNetto * vat;
    const costBrutto = costNetto + costVat;
    const avgPrice = totalPred > 0 ? costBrutto / totalPred : 0;
        document.getElementById("days-passed-prad").textContent = daysPassed;
    document.getElementById("total-days-prad").textContent = totalDays;
    document.getElementById("days-percent-prad").textContent = ((daysPassed / totalDays) * 100).toFixed(1) + "% okresu";
    document.getElementById("used-so-far-prad").textContent = Math.round(used * 10) / 10;
    document.getElementById("daily-kwh-prad").textContent = "≈ " + formatPL(daily, 1) + " kWh/dzień";
    document.getElementById("zone-am-prad").textContent = formatPL(am, 1) + " kWh";
    document.getElementById("zone-pm-prad").textContent = formatPL(pm, 1) + " kWh";
    document.getElementById("zone-off-prad").textContent = formatPL(off, 1) + " kWh";
    document.getElementById("days-remaining-prad").textContent = daysRemaining + " dni";
    document.getElementById("predicted-extra-prad").textContent = formatPL(predExtra, 1) + " kWh";
    document.getElementById("total-predicted-prad").textContent = formatPL(totalPred, 1) + " kWh";
    const pct = Math.min(100, (daysPassed / totalDays) * 100);
    document.getElementById("progress-bar-prad").style.width = pct + "%";
    document.getElementById("progress-percentage-prad").textContent = pct.toFixed(0) + "%";
    document.getElementById("progress-current-mark-prad").textContent = "Dzień " + daysPassed + " / " + totalDays;
    document.getElementById("progress-start-label-prad").textContent = ps.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });
    document.getElementById("progress-end-label-prad").textContent = pe.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });
    document.getElementById("cost-sell-prad").textContent = formatPL(costSell) + " zł";
    document.getElementById("cost-dist-prad").textContent = formatPL(costDist) + " zł";
    document.getElementById("cost-netto-prad").textContent = formatPL(costNetto) + " zł";
    document.getElementById("cost-vat-prad").textContent = formatPL(costVat) + " zł";
    document.getElementById("cost-brutto-prad").textContent = formatPL(costBrutto) + " zł";
    document.getElementById("avg-price-prad").textContent = formatPL(avgPrice, 2);
    document.getElementById("status-amount-prad").textContent = formatPL(costBrutto) + " zł";
    document.getElementById("status-kwh-prad").textContent = formatPL(totalPred, 0) + " kWh";
        const prevYear = 61, ratioY = totalPred / prevYear;
    const cmp = document.getElementById("comparison-text-prad");
    if (ratioY > 1.5) cmp.innerHTML = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>61 kWh</strong>. Aktualne prognozowane (<strong>" + formatPL(totalPred, 0) + " kWh</strong>) jest ok. <strong>" + Math.round((ratioY - 1) * 100) + "%</strong> wyższe.";
    else if (ratioY < 0.8) cmp.innerHTML = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>61 kWh</strong>. Aktualne jest wyraźnie niższe.";
    else cmp.innerHTML = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>61 kWh</strong>. Aktualne jest na podobnym lub nieco wyższym poziomie.";
    const badge = document.getElementById("status-badge-prad"), title = document.getElementById("status-title-prad"), desc = document.getElementById("status-description-prad"), card = document.getElementById("status-card-prad"), amt = document.getElementById("status-amount-prad");
    if (daysRemaining === 0) {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-800 border border-slate-200"; badge.textContent = "Okres zamknięty";
        title.textContent = "Rachunek: " + formatPL(costBrutto) + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-slate-800";
        desc.textContent = "Zużycie: " + formatPL(used, 0) + " kWh (AM " + formatPL(am, 0) + " + PM " + formatPL(pm, 0) + " + off " + formatPL(off, 0) + "). Zgodne z fakturą.";
        card.className = "bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all duration-300"; amt.className = "text-3xl font-black text-slate-700 mt-0.5";
    } else {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200"; badge.textContent = "Prognoza";
        title.textContent = "Szacowany rachunek: " + formatPL(costBrutto) + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-emerald-700";
        desc.textContent = "Przy tempie ~" + formatPL(daily, 1) + " kWh/dzień do końca okresu zużyjesz ok. " + formatPL(totalPred, 0) + " kWh.";
        card.className = "bg-emerald-50/30 rounded-2xl p-6 shadow-sm border-2 border-emerald-200 transition-all duration-300"; amt.className = "text-3xl font-black text-emerald-600 mt-0.5";
    }
}

// ========== GAZ ==========
function gGaz(id) { return parseFloat(document.getElementById(id).value) || 0; }
function calcGaz() {
    const initial = gGaz("initial-meter-gaz");
    const current = gGaz("current-meter-gaz");
    const rd = new Date(document.getElementById("reading-date-gaz").value);
    const ps = new Date(document.getElementById("period-start-date-gaz").value);
        const conv = gGaz("conversion-factor-gaz");
    const priceFuel = gGaz("price-fuel-gaz");
    const priceDistVar = gGaz("price-dist-var-gaz");
    const fixedFees = gGaz("fixed-fees-gaz");
    if (isNaN(rd) || isNaN(ps)) return;
    let daysPassed = Math.round((rd - ps) / 86400000);
    if (daysPassed < 1) daysPassed = 1;
    const endOfMonth = new Date(rd.getFullYear(), rd.getMonth() + 1, 0);
    const totalDaysInMonth = endOfMonth.getDate();
    let totalDays = daysPassed, daysRemaining = 0;
    if (rd.getDate() < totalDaysInMonth) {
        daysRemaining = totalDaysInMonth - rd.getDate();
        totalDays = daysPassed + daysRemaining;
    }
    const usedSoFar = Math.max(0, current - initial);
    const usedKwh = usedSoFar * conv;
    const dailyM3 = usedSoFar / daysPassed;
    const dailyKwh = dailyM3 * conv;
    const predictedExtra = dailyM3 * daysRemaining;
    const totalPredM3 = usedSoFar + predictedExtra;
    const totalPredKwh = totalPredM3 * conv;
    const kwhForCost = totalPredKwh;
    const costFuel = kwhForCost * priceFuel;
    const costDistVar = kwhForCost * priceDistVar;
    const costNetto = costFuel + costDistVar + fixedFees;
    const costVat = costNetto * 0.23;
    const costBrutto = costNetto + costVat;
        document.getElementById("days-passed-gaz").textContent = daysPassed;
    document.getElementById("total-days-gaz").textContent = totalDays;
    document.getElementById("days-percent-gaz").textContent = ((daysPassed / totalDays) * 100).toFixed(1) + "% okresu za nami";
    document.getElementById("used-so-far-gaz").textContent = Math.round(usedSoFar);
    document.getElementById("used-kwh-gaz").textContent = "≈ " + Math.round(usedKwh) + " kWh";
    document.getElementById("daily-m3-gaz").textContent = formatPL(dailyM3, 2) + " m³";
    document.getElementById("daily-kwh-gaz").textContent = "≈ " + formatPL(dailyKwh, 1) + " kWh/dzień";
    document.getElementById("days-remaining-gaz").textContent = daysRemaining + " dni";
    document.getElementById("predicted-extra-gaz").textContent = formatPL(predictedExtra, 1) + " m³";
    document.getElementById("total-predicted-m3-gaz").textContent = formatPL(totalPredM3, 1) + " m³";
    const pct = Math.min(100, Math.max(0, (daysPassed / totalDays) * 100));
    document.getElementById("progress-bar-gaz").style.width = pct + "%";
    document.getElementById("progress-percentage-gaz").textContent = pct.toFixed(0) + "%";
    document.getElementById("progress-current-mark-gaz").textContent = "Dzień " + daysPassed + " / " + totalDays;
    document.getElementById("progress-start-label-gaz").textContent = ps.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });
    document.getElementById("progress-end-label-gaz").textContent = endOfMonth.toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit" });
    document.getElementById("cost-fuel-gaz").textContent = formatPL(costFuel) + " zł";
    document.getElementById("cost-dist-var-gaz").textContent = formatPL(costDistVar) + " zł";
    document.getElementById("cost-fixed-gaz").textContent = formatPL(fixedFees) + " zł";
    document.getElementById("cost-netto-gaz").textContent = formatPL(costNetto) + " zł";
    document.getElementById("cost-vat-gaz").textContent = formatPL(costVat) + " zł";
    document.getElementById("cost-brutto-gaz").textContent = formatPL(costBrutto) + " zł";
    document.getElementById("status-amount-gaz").textContent = formatPL(costBrutto) + " zł";
    document.getElementById("status-diff-m3-gaz").textContent = formatPL(totalPredM3, 0) + " m³ / " + Math.round(totalPredKwh) + " kWh";
        const prevM3 = 70, ratio = totalPredM3 / prevM3;
    let comparison = "";
    if (ratio > 1.3) comparison = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>70 m³ / 803 kWh</strong>. Aktualne prognozowane zużycie (<strong>" + formatPL(totalPredM3, 0) + " m³</strong>) jest o ok. <strong>" + Math.round((ratio - 1) * 100) + "%</strong> wyższe.";
    else if (ratio < 0.8) comparison = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>70 m³ / 803 kWh</strong>. Aktualne prognozowane zużycie (<strong>" + formatPL(totalPredM3, 0) + " m³</strong>) jest wyraźnie niższe.";
    else comparison = "W analogicznym okresie roku poprzedniego zużycie wyniosło <strong>70 m³ / 803 kWh</strong>. Aktualne prognozowane zużycie (<strong>" + formatPL(totalPredM3, 0) + " m³</strong>) jest na podobnym poziomie.";
    document.getElementById("comparison-text-gaz").innerHTML = comparison;
    const badge = document.getElementById("status-badge-gaz"), title = document.getElementById("status-title-gaz"), desc = document.getElementById("status-description-gaz"), card = document.getElementById("status-card-gaz"), amt = document.getElementById("status-amount-gaz");
    if (daysRemaining === 0) {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-800 border border-slate-200"; badge.textContent = "Okres zamknięty";
        title.textContent = "Rachunek: " + formatPL(costBrutto) + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-slate-800";
        desc.textContent = "Zużycie w okresie: " + Math.round(usedSoFar) + " m³ (" + Math.round(usedKwh) + " kWh). Odczyt na ostatni dzień miesiąca.";
        card.className = "bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all duration-300"; amt.className = "text-3xl font-black text-slate-700 mt-0.5";
    } else {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-orange-100 text-orange-800 border border-orange-200"; badge.textContent = "Prognoza";
        title.textContent = "Szacowany rachunek: " + formatPL(costBrutto) + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-orange-700";
        desc.textContent = "Przy obecnym tempie (~" + formatPL(dailyM3, 2) + " m³/dzień) do końca miesiąca zużyjesz łącznie ok. " + formatPL(totalPredM3, 0) + " m³.";
        card.className = "bg-orange-50/30 rounded-2xl p-6 shadow-sm border-2 border-orange-200 transition-all duration-300"; amt.className = "text-3xl font-black text-orange-600 mt-0.5";
    }
}

// ========== WODA ==========
function gWoda(id) { return parseFloat(document.getElementById(id).value) || 0; }
function calcWoda() {
    const initial = gWoda("initial-meter-woda");
    const current = gWoda("current-meter-woda");
    const rd = new Date(document.getElementById("reading-date-woda").value);
    const ps = new Date(document.getElementById("period-start-date-woda").value);
    const pe = new Date(document.getElementById("period-end-date-woda").value);
    const prepaidM3 = gWoda("prepaid-m3-woda");
    const pricePerM3 = gWoda("price-per-m3-woda");
    if (isNaN(rd) || isNaN(ps) || isNaN(pe)) return;
    const TOTAL_DAYS = Math.round((pe - ps) / 86400000) + 1;
    let daysPassed = Math.round((rd - ps) / 86400000);
    if (daysPassed < 1) daysPassed = 1;
    if (daysPassed > TOTAL_DAYS) daysPassed = TOTAL_DAYS;
    const daysRemaining = Math.max(0, TOTAL_DAYS - daysPassed);
    const usedSoFar = Math.max(0, current - initial);
    const dailyM3 = usedSoFar / daysPassed;
    const dailyLiters = dailyM3 * 1000;
    const predictedExtra = dailyM3 * daysRemaining;
    const totalPredM3 = usedSoFar + predictedExtra;
    const diffM3 = totalPredM3 - prepaidM3;
    const financialBalance = diffM3 * pricePerM3;
    document.getElementById("days-passed-woda").textContent = daysPassed;
    document.getElementById("total-days-woda").textContent = TOTAL_DAYS;
    document.getElementById("days-percent-woda").textContent = ((daysPassed / TOTAL_DAYS) * 100).toFixed(1) + "% okresu za nami";
    document.getElementById("used-so-far-woda").textContent = usedSoFar.toFixed(2);
    document.getElementById("prepaid-used-percent-woda").textContent = prepaidM3 > 0 ? ((usedSoFar / prepaidM3) * 100).toFixed(1) + "% opłaconej zaliczki" : "—";
    document.getElementById("daily-m3-woda").textContent = formatPL(dailyM3, 3) + " m³";
    document.getElementById("daily-liters-woda").textContent = "~ " + Math.round(dailyLiters) + " litrów/dzień";
    document.getElementById("days-remaining-woda").textContent = daysRemaining + " dni";
    document.getElementById("predicted-extra-woda").textContent = formatPL(predictedExtra, 2) + " m³";
    document.getElementById("total-predicted-m3-woda").textContent = formatPL(totalPredM3, 2) + " m³";
    document.getElementById("prepaid-label-woda").textContent = prepaidM3;
    document.getElementById("prepaid-end-label-woda").textContent = prepaidM3;
    const progressPct = prepaidM3 > 0 ? Math.min(100, Math.max(0, (usedSoFar / prepaidM3) * 100)) : 0;
    document.getElementById("progress-bar-woda").style.width = progressPct + "%";
    document.getElementById("progress-percentage-woda").textContent = progressPct.toFixed(1) + "%";
    document.getElementById("progress-current-mark-woda").textContent = "Aktualnie: " + usedSoFar.toFixed(1) + " m³";
        const absAmount = Math.abs(financialBalance).toFixed(2);
    const absDiffM3 = Math.abs(diffM3).toFixed(2);
    const badge = document.getElementById("status-badge-woda"), title = document.getElementById("status-title-woda"), desc = document.getElementById("status-description-woda"), card = document.getElementById("status-card-woda"), amt = document.getElementById("status-amount-woda"), diff = document.getElementById("status-diff-m3-woda"), summary = document.getElementById("summary-text-woda");
    if (Math.abs(financialBalance) < 5) {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200"; badge.textContent = "Idealny Bilans";
        title.textContent = "Zużycie w normie ryczałtu"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-slate-800";
        desc.textContent = "Prognozowane zużycie (" + totalPredM3.toFixed(1) + " m³) idealnie pokrywa się z opłaconą zaliczką (" + prepaidM3 + " m³).";
        amt.textContent = (financialBalance >= 0 ? "+" : "-") + absAmount + " zł"; amt.className = "text-3xl font-black text-emerald-600 mt-0.5";
        diff.textContent = (diffM3 >= 0 ? "+" : "-") + absDiffM3 + " m³ od zaliczki";
        card.className = "bg-white rounded-2xl p-6 shadow-sm border-2 border-emerald-200 transition-all duration-300";
        summary.innerHTML = "Przy obecnym średnim zużyciu <strong>~" + Math.round(dailyLiters) + " litrów dziennie</strong>, Twoje prognozowane zużycie na koniec okresu wyniesie ok. <strong>" + totalPredM3.toFixed(1) + " m³</strong>. Zaliczka wynosi <strong>" + prepaidM3 + " m³</strong> – bilans niemal idealny.";
    } else if (financialBalance < 0) {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300"; badge.textContent = "NADPŁATA / ZWROT";
        title.textContent = "Zwrot ok. " + absAmount + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-emerald-700";
        desc.textContent = "Przy obecnym tempie zużyjesz łącznie ok. " + totalPredM3.toFixed(1) + " m³, czyli o " + absDiffM3 + " m³ mniej niż opłacona zaliczka.";
        amt.textContent = "-" + absAmount + " zł"; amt.className = "text-3xl font-black text-emerald-600 mt-0.5";
        diff.textContent = "Zużyjesz o " + absDiffM3 + " m³ mniej";
        card.className = "bg-emerald-50/30 rounded-2xl p-6 shadow-sm border-2 border-emerald-300 transition-all duration-300";
        summary.innerHTML = "Przy obecnym tempie (~" + Math.round(dailyLiters) + " l/dzień) zużyjesz ok. <strong>" + totalPredM3.toFixed(1) + " m³</strong> – mniej niż zaliczka <strong>" + prepaidM3 + " m³</strong>. Spodziewany zwrot.";
    } else {
        badge.className = "px-3 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-800 border border-rose-300"; badge.textContent = "DOPŁATA";
        title.textContent = "Szacowana dopłata: +" + absAmount + " zł"; title.className = "text-2xl sm:text-3xl font-extrabold mt-2 tracking-tight text-rose-700";
        desc.textContent = "Prognoza wskazuje na przekroczenie ryczałtu " + prepaidM3 + " m³ o ok. " + absDiffM3 + " m³ na koniec okresu.";
        amt.textContent = "+" + absAmount + " zł"; amt.className = "text-3xl font-black text-rose-600 mt-0.5";
        diff.textContent = "Przekroczenie o " + absDiffM3 + " m³";
        card.className = "bg-rose-50/30 rounded-2xl p-6 shadow-sm border-2 border-rose-300 transition-all duration-300";
        summary.innerHTML = "Przy obecnym tempie (~" + Math.round(dailyLiters) + " l/dzień) prognozowane zużycie wyniesie ok. <strong>" + totalPredM3.toFixed(1) + " m³</strong> – więcej niż zaliczka <strong>" + prepaidM3 + " m³</strong>. Spodziewana dopłata.";
    }
}

// ========== WCZYTYWANIE Z FIREBASE PRZY STARCIE ==========
async function loadFromFirebase(key) {
    if (!firebaseReady || !db) return;

    try {
        const snapshot = await get(ref(db, "kalkulator_media/" + key));
        const data = snapshot.val();
        if (!data) return;

        if (key === "prad") {
            if (data.currPeakAm !== undefined) document.getElementById("curr-peak-am-prad").value = data.currPeakAm;
            if (data.currPeakPm !== undefined) document.getElementById("curr-peak-pm-prad").value = data.currPeakPm;
            if (data.currOffpeak !== undefined) document.getElementById("curr-offpeak-prad").value = data.currOffpeak;

            if (data.prevPeakAm !== undefined) document.getElementById("prev-peak-am-prad").value = data.prevPeakAm;
            if (data.prevPeakPm !== undefined) document.getElementById("prev-peak-pm-prad").value = data.prevPeakPm;
            if (data.prevOffpeak !== undefined) document.getElementById("prev-offpeak-prad").value = data.prevOffpeak;

            if (data.readingDate) document.getElementById("reading-date-prad").value = data.readingDate;
            if (data.periodStartDate) document.getElementById("period-start-date-prad").value = data.periodStartDate;
        }
        else if (key === "gaz") {
            if (data.odczyt !== undefined) document.getElementById("current-meter-gaz").value = data.odczyt;
            if (data.poprzedni !== undefined) document.getElementById("initial-meter-gaz").value = data.poprzedni;
            if (data.readingDate) document.getElementById("reading-date-gaz").value = data.readingDate;
            if (data.periodStartDate) document.getElementById("period-start-date-gaz").value = data.periodStartDate;
            if (data.stawka !== undefined) document.getElementById("price-fuel-gaz").value = data.stawka;
        }
        else if (key === "woda") {
            if (data.odczyt !== undefined) document.getElementById("current-meter-woda").value = data.odczyt;
            if (data.poprzedni !== undefined) document.getElementById("initial-meter-woda").value = data.poprzedni;
            if (data.readingDate) document.getElementById("reading-date-woda").value = data.readingDate;
            if (data.periodStartDate) document.getElementById("period-start-date-woda").value = data.periodStartDate;
            if (data.stawka !== undefined) document.getElementById("price-per-m3-woda").value = data.stawka;
        }
    } catch (e) {
        console.error("Błąd wczytywania " + key + ":", e);
    }
}

// ========== FIREBASE ==========
async function saveReading(key) {
    if (!firebaseReady || !db) {
        setSync("error", "Firebase nie jest gotowy");
        return;
    }

    let payload = { data: new Date().toISOString() };

    if (key === "prad") {
        payload = {
            ...payload,
            // bieżące odczyty (3 strefy)
            currPeakAm: gPrad("curr-peak-am-prad"),
            currPeakPm: gPrad("curr-peak-pm-prad"),
            currOffpeak: gPrad("curr-offpeak-prad"),
            // stany początkowe (3 strefy)
            prevPeakAm: gPrad("prev-peak-am-prad"),
            prevPeakPm: gPrad("prev-peak-pm-prad"),
            prevOffpeak: gPrad("prev-offpeak-prad"),
            // daty
            readingDate: document.getElementById("reading-date-prad")?.value || "",
            periodStartDate: document.getElementById("period-start-date-prad")?.value || "",
            // stawki (opcjonalnie)
            priceSellAm: gPrad("price-sell-am-prad"),
            priceSellPm: gPrad("price-sell-pm-prad"),
            priceSellOff: gPrad("price-sell-off-prad"),
        };
    } else if (key === "gaz") {
        payload = {
            ...payload,
            odczyt: gGaz("current-meter-gaz"),
            poprzedni: gGaz("initial-meter-gaz"),
            readingDate: document.getElementById("reading-date-gaz")?.value || "",
            periodStartDate: document.getElementById("period-start-date-gaz")?.value || "",
            stawka: gGaz("price-fuel-gaz"),
        };
    } else if (key === "woda") {
        payload = {
            ...payload,
            odczyt: gWoda("current-meter-woda"),
            poprzedni: gWoda("initial-meter-woda"),
            readingDate: document.getElementById("reading-date-woda")?.value || "",
            periodStartDate: document.getElementById("period-start-date-woda")?.value || "",
            stawka: gWoda("price-per-m3-woda"),
        };
    }

    try {
        await set(ref(db, "kalkulator_media/" + key), payload);
        setSync("ok", "Zapisano " + key + " do Firebase");
    } catch (e) {
        console.error("Błąd zapisu:", e);
        setSync("error", "Błąd zapisu do Firebase");
    }
}

function listenFirebase(key) {
    if (!firebaseReady || !db) return;
    onValue(ref(db, "kalkulator_media/" + key), (snapshot) => {
        const data = snapshot.val();
        if (!data) return;
        if (isTyping()) return;
        calcPrad(); calcGaz(); calcWoda();
    }, (e) => { console.error("Błąd nasłuchiwania " + key + ":", e); setSync("error", "Błąd odczytu " + key); });
}

// ========== EVENTY ==========
document.getElementById("set-as-initial-btn-prad").addEventListener("click", async function () {
    // 1. Najpierw skopiuj bieżące → początkowe
    ["prev-peak-am-prad", "prev-peak-pm-prad", "prev-offpeak-prad"].forEach(function (id, i) {
        document.getElementById(id).value = document.getElementById(["curr-peak-am-prad", "curr-peak-pm-prad", "curr-offpeak-prad"][i]).value;
    });
    document.getElementById("period-start-date-prad").value = document.getElementById("reading-date-prad").value;

    // 2. Potem zapisz już zaktualizowane wartości
    await saveReading("prad");
    calcPrad();
});

document.getElementById("set-as-initial-btn-gaz").addEventListener("click", async function () {
    document.getElementById("initial-meter-gaz").value = document.getElementById("current-meter-gaz").value;
    document.getElementById("period-start-date-gaz").value = document.getElementById("reading-date-gaz").value;

    await saveReading("gaz");
    calcGaz();
});

document.getElementById("set-as-initial-btn-woda").addEventListener("click", async function () {
    document.getElementById("initial-meter-woda").value = document.getElementById("current-meter-woda").value;
    document.getElementById("period-start-date-woda").value = document.getElementById("reading-date-woda").value;

    await saveReading("woda");
    calcWoda();
});

["toggle-advanced-prad", "toggle-advanced-gaz", "toggle-advanced-woda"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function () {
        var target = id.replace("toggle-advanced-", "advanced-settings-");
        var chevron = document.getElementById(id).querySelector("i.fa-chevron-down");
        document.getElementById(target).classList.toggle("hidden");
        if (chevron) chevron.classList.toggle("rotate-180");
    });
});

var allInputs = document.querySelectorAll("input");
allInputs.forEach(function (el) {
    el.addEventListener("input", function () { calcPrad(); calcGaz(); calcWoda(); });
});

// ========== START ==========
document.addEventListener("DOMContentLoaded", async function () {
    showTab("prad");
    await loadFromFirebase("prad");
    await loadFromFirebase("gaz");
    await loadFromFirebase("woda");
    calcPrad(); calcGaz(); calcWoda();
    if (firebaseReady) {
        listenFirebase("prad"); listenFirebase("gaz"); listenFirebase("woda");
        setSync("ok", "Połączono z Firebase");
    } else {
        setSync("error", "Firebase niepołączony");
    }
});