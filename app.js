/* Kalkulator mediów – app.js (type="module") */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, onValue, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSy...",
    authDomain: "monopoly-go-c374f.firebaseapp.com",
    databaseURL: "https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "monopoly-go-c374f",
    storageBucket: "monopoly-go-c374f.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef"
};

const MEDIA = {
    prad: { jednostka: "kWh" },
    gaz:  { jednostka: "m³" },
    woda: { jednostka: "m³" }
};

let db;
let firebaseReady = false;

try {
    const app = initializeApp(firebaseConfig);
    db = getDatabase(app);
    firebaseReady = true;
    setSyncStatus("ok", "Połączono z Firebase");
} catch (err) {
    console.error("Błąd inicjalizacji Firebase:", err);
    setSyncStatus("error", "Błąd Firebase (sprawdź firebaseConfig)");
}

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".tab-panel");

const inputs = {};
const results = {};
const buttons = {};

for (const key of Object.keys(MEDIA)) {
    inputs[key] = {
        odczyt:    document.getElementById(`${key}-odczyt`),
        poprzedni: document.getElementById(`${key}-poprzedni`),
        stawka:    document.getElementById(`${key}-stawka`),
    };
    results[key] = {
        zuzycie: document.getElementById(`${key}-zuzycie`),
        koszt:   document.getElementById(`${key}-koszt`),
    };
    buttons[key] = document.getElementById(`btn-${key}`);
}

function formatPL(num, decimals = 2) {
    if (!Number.isFinite(num)) return "–";
    return num.toFixed(decimals).replace(".", ",");
}

function setSyncStatus(kind, text) {
    const dot = document.getElementById("sync-dot");
    const txt = document.getElementById("sync-text");
    if (!dot || !txt) return;
    dot.className = "sync-dot " + kind;
    txt.textContent = text;
}

function isUserTyping() {
    const active = document.activeElement;
    return active && active.tagName === "INPUT";
}

function recalc(key) {
    const inp = inputs[key];
    const res = results[key];
    if (!inp.odczyt || !inp.poprzedni || !inp.stawka || !res.zuzycie || !res.koszt) return;

    const odczyt = parseFloat(inp.odczyt.value) || 0;
    const poprzedni = parseFloat(inp.poprzedni.value) || 0;
    const stawka = parseFloat(inp.stawka.value) || 0;

    const zuzycie = Math.max(0, odczyt - poprzedni);
    const koszt = zuzycie * stawka;

    const jednostka = MEDIA[key].jednostka;
    res.zuzycie.textContent = formatPL(zuzycie, jednostka === "kWh" ? 2 : 3);
    res.koszt.textContent   = formatPL(koszt, 2);
}

async function saveReading(key) {
    if (!firebaseReady || !db) {
        setSyncStatus("error", "Firebase nie jest gotowy");
        return;
    }

    const inp = inputs[key];
    const odczyt = parseFloat(inp.odczyt.value) || 0;
    const poprzedni = parseFloat(inp.poprzedni.value) || 0;
    const stawka = parseFloat(inp.stawka.value) || 0;

    const payload = {
        odczyt: odczyt,
        poprzedni: poprzedni,
        stawka: stawka,
        data: new Date().toISOString()
    };

    try {
        await set(ref(db, `kalkulator_media/${key}`), payload);
        setSyncStatus("ok", `Zapisano ${key} do Firebase`);
        recalc(key);
    } catch (err) {
        console.error("Błąd zapisu do Firebase:", err);
        setSyncStatus("error", "Błąd zapisu do Firebase");
    }
}

function listenFirebase(key) {
    if (!firebaseReady || !db) return;

    const mediaRef = ref(db, `kalkulator_media/${key}`);
    onValue(mediaRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) return;

        const active = document.activeElement;
        if (active && active.tagName === "INPUT") {
            const activeId = active.id;
            const expectedIds = [
                inputs[key].odczyt?.id,
                inputs[key].poprzedni?.id,
                inputs[key].stawka?.id
            ];
            if (expectedIds.includes(activeId)) {
                return;
            }
        }

        if (data.odczyt !== undefined) inputs[key].odczyt.value    = data.odczyt;
        if (data.poprzedni !== undefined) inputs[key].poprzedni.value = data.poprzedni;
        if (data.stawka !== undefined) inputs[key].stawka.value   = data.stawka;

        recalc(key);
    }, (err) => {
        console.error(`Błąd nasłuchiwania ${key}:`, err);
        setSyncStatus("error", `Błąd odczytu ${key} z Firebase`);
    });
}

function showTab(key) {
    tabs.forEach(tab => {
        const isActive = tab.dataset.tab === key;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", isActive);
    });
    panels.forEach(panel => {
        const isActive = panel.dataset.panel === key;
        panel.classList.toggle("active", isActive);
    });
    recalc(key);
}

tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        showTab(tab.dataset.tab);
    });
});

for (const key of Object.keys(MEDIA)) {
    buttons[key].addEventListener("click", () => saveReading(key));
}

for (const key of Object.keys(MEDIA)) {
    const inp = inputs[key];
    [inp.odczyt, inp.poprzedni, inp.stawka].forEach(el => {
        if (!el) return;
        el.addEventListener("input", () => recalc(key));
    });
}

document.addEventListener("DOMContentLoaded", () => {
    showTab("prad");

    for (const key of Object.keys(MEDIA)) {
        listenFirebase(key);
        recalc(key);
    }

    if (!firebaseReady) {
        setSyncStatus("error", "Firebase niepołączony");
    }
});