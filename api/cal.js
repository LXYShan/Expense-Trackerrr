// Fetches a private calendar feed (browsers can't read it directly).
module.exports = async (req, res) => {
  try {
    const u = new URL(String(req.body.url).trim().replace(/^webcal:/i, "https:"));
    const ok = u.protocol === "https:" && (u.hostname === "calendar.google.com" || u.hostname.endsWith(".icloud.com"));
    if (!ok) return res.status(400).send("Use a Google or iCloud calendar link.");
    const r = await fetch(u);
    const text = await r.text();
    if (!r.ok || !text.includes("BEGIN:VCALENDAR")) return res.status(502).send("That link did not return a calendar.");
    res.setHeader("Cache-Control", "no-store");
    res.status(200).send(text);
  } catch (e) { res.status(400).send("Couldn't read that link."); }
};
