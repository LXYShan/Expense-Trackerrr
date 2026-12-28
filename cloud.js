// Sign in with Google and keep a copy of everything in your own Firebase database.
// Paste the config from Firebase (Project settings > Your apps) in place of null.
const CONFIG = {
  apiKey: "AIzaSyA93v5SqcC6Sn4aq1ZSu9uYJ5TodS6sdOU",
  authDomain: "spending-tracker-cbc29.firebaseapp.com",
  projectId: "spending-tracker-cbc29",
  storageBucket: "spending-tracker-cbc29.firebasestorage.app",
  messagingSenderId: "475642392075",
  appId: "1:475642392075:web:ba3b237177a9484543a10e"
};

let user = null, api = null, status = "", ask = null;
const get = k => +localStorage.getItem(k) || 0;
const empty = () => !Object.values(all).some(e => e?.kind) && !all.config?.jobs?.length && !all.config?.trips?.length;

window.cloudHtml = () => {
  const box = body => `<div class="box"><b style="font-size:1rem">Cloud save</b>${body}</div>`;
  if (!CONFIG) return "";
  if (!api) return box(`<p>${status || "Connecting…"}</p>`);
  if (!user) return box(`<p>Sign in so your records are also saved online.</p>${status ? `<p class="out">${status}</p>` : ""}<button class="big" data-cloud="in">Sign in with Google</button>`);
  if (ask) return box(`<p>This device and your account have different records. Which should be kept? The other is replaced.</p><div class="two"><button data-cloud="pull">Use online</button><button data-cloud="push">Use this device</button></div>`);
  return box(`<p>${esc(user.email)}<br>${status}</p><button data-cloud="out">Sign out</button>`);
};
const show = () => { const el = document.getElementById("cloud"); if (el) el.innerHTML = cloudHtml(); };

async function push() {
  try {
    status = "Saving…"; show();
    await api.setDoc(api.ref(), { data: JSON.stringify(all), updated: get("spend-changed") || Date.now() });
    localStorage.setItem("spend-synced", user.uid); status = "Saved online ✓";
  } catch (e) { status = "Not saved online yet. It will retry on your next change."; }
  show();
}

function pull(doc) {
  localStorage.setItem("spend-before-import", JSON.stringify(all));
  all = JSON.parse(doc.data);
  localStorage.setItem("spend", doc.data);
  localStorage.setItem("spend-changed", doc.updated);
  localStorage.setItem("spend-synced", user.uid);
  status = "Records loaded ✓";
  if (!form && !jf && !imp) draw();
  show();
}

// Run after signing in, and each time the app is opened.
async function sync() {
  try {
    status = "Checking…"; show();
    const snap = await api.getDocFromServer(api.ref()), doc = snap.data();
    if (!doc) return push();
    if (empty()) return pull(doc);
    if (doc.data === JSON.stringify(all)) { localStorage.setItem("spend-synced", user.uid); status = "Saved online ✓"; return show(); }
    if (localStorage.getItem("spend-synced") !== user.uid) { ask = doc; return show(); }
    return get("spend-changed") > doc.updated ? push() : pull(doc);
  } catch (e) { status = "Couldn’t reach the online copy. Reopen the app to try again."; show(); }
}

window.cloudSave = () => { if (user && !ask && localStorage.getItem("spend-synced") === user.uid) push(); };

async function start() {
  const url = n => `https://www.gstatic.com/firebasejs/13.5.0/firebase-${n}.js`;
  const [A, U, F] = await Promise.all(["app", "auth", "firestore"].map(n => import(url(n))));
  const app = A.initializeApp(CONFIG), auth = U.getAuth(app), db = F.getFirestore(app);
  api = { ...F, ref: () => F.doc(db, "users", user.uid),
    signIn: () => U.signInWithPopup(auth, new U.GoogleAuthProvider()), signOut: () => U.signOut(auth) };
  U.onAuthStateChanged(auth, u => { user = u; ask = null; status = ""; show(); if (u) sync(); });
}

document.addEventListener("click", ev => {
  const a = ev.target.closest("[data-cloud]")?.dataset.cloud;
  if (!a) return;
  if (a === "in") api.signIn().catch(() => { status = "Sign-in didn’t finish. Try again, or open the site in your browser."; show(); });
  if (a === "out") api.signOut();
  if (a === "pull") { const d = ask; ask = null; pull(d); }
  if (a === "push") { ask = null; push(); }
});

show();
if (CONFIG) start().catch(() => { status = "Offline. Records are saved on this device."; show(); });
