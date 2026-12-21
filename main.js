// Soonful landing page motion.
// 1. Only the nav and the headline show at first. The headline writes itself in, softly.
// 2. When the sentence is done, the rest of the hero fades up.
// 3. Further down, content fades up as it scrolls into view.
(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------- Headline ---------- */
  const el = document.getElementById("typed");
  const parts = [
    { t: "Coffee with " },
    { t: "Alex", m: "person" },
    { t: "\n" },
    { t: "tomorrow at 11", m: "date" },
    { t: " in " },
    { t: "Central Park", m: "place" },
    { t: "." },
    { t: "\n" },
    { t: "Bring " },
    { t: "his book", m: "list" },
    { t: "." },
  ];
  const ring = '<svg class="ring" viewBox="0 0 100 40" preserveAspectRatio="none"><ellipse cx="50" cy="20" rx="48" ry="17.5"/></svg>';

  // Every letter is in place from the start (just invisible), so lines never reflow while it writes.
  const steps = []; // [{ letters: [span], mark: span|null }]
  parts.forEach((p) => {
    if (p.t === "\n") { el.appendChild(document.createElement("br")); return; }
    const host = document.createElement("span");
    if (p.m) host.className = "m m-" + p.m;
    // Letters are grouped into words, so a line can only break between words, never inside one.
    // A space keeps its beat in the rhythm (null) but is a plain, breakable space.
    const letters = [];
    p.t.split(/( )/).forEach((tok) => {
      if (tok === "") return;
      if (tok === " ") { host.appendChild(document.createTextNode(" ")); letters.push(null); return; }
      const w = document.createElement("span");
      w.className = "w";
      [...tok].forEach((ch) => {
        const s = document.createElement("span");
        s.className = "ch";
        s.textContent = ch;
        w.appendChild(s);
        letters.push(s);
      });
      host.appendChild(w);
    });
    if (p.m === "date") host.insertAdjacentHTML("beforeend", ring);
    // Punctuation stays on the same line as the word before it.
    if (/^[.,!?]$/.test(p.t) && el.lastChild && el.lastChild.nodeName !== "BR") {
      const prev = el.lastChild, nw = document.createElement("span");
      nw.className = "nw";
      el.replaceChild(nw, prev);
      nw.append(prev, host);
    } else {
      el.appendChild(host);
    }
    steps.push({ letters, mark: p.m ? host : null });
  });

  /* ---------- Hero intro + scroll reveals ---------- */
  const introEls = document.querySelectorAll(".hero .eyebrow, .hero .lede, .hero .btn, .photo-hero");
  introEls.forEach((n, i) => { n.classList.add("reveal"); n.style.setProperty("--d", i * 120 + "ms"); });

  // Every section below the hero comes in as one piece.
  const scrollEls = [...document.querySelectorAll("main > section")]
    .filter((s) => !s.classList.contains("hero") && !s.querySelector(".photo-hero"))
    .concat([...document.querySelectorAll(".footer > .wrap")]);
  scrollEls.forEach((n) => n.classList.add("reveal"));

  // Once a section is in, its pen marks draw one after another, like the headline.
  const drawMarks = (root) => {
    root.querySelectorAll(".m").forEach((m, i) => setTimeout(() => m.classList.add("drawn"), 450 + i * 260));
  };
  const show = (n) => { n.classList.add("in"); if (!reduce) drawMarks(n); };

  function startScrollReveals() {
    if (!("IntersectionObserver" in window)) { scrollEls.forEach(show); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0 });
    scrollEls.forEach((n) => io.observe(n));
  }

  let introDone = false;
  function finishIntro() {
    if (introDone) return;
    introDone = true;
    introEls.forEach(show);
    startScrollReveals();
  }

  // If the visitor scrolls before the headline is finished, bring the page in right away.
  // The headline keeps typing; nothing waits on it.
  const SCROLL_KEYS = ["ArrowDown", "PageDown", "End", " ", "Spacebar"];
  const onScrollIntent = (e) => {
    if (e.type === "keydown" && !SCROLL_KEYS.includes(e.key)) return;
    if (e.type === "wheel" && e.deltaY <= 0) return;
    finishIntro();
    ["scroll", "wheel", "touchmove", "keydown"].forEach((t) => window.removeEventListener(t, onScrollIntent));
  };
  ["scroll", "wheel", "touchmove", "keydown"].forEach((t) => window.addEventListener(t, onScrollIntent, { passive: true }));

  if (reduce) {
    steps.forEach((s) => { s.letters.forEach((l) => l && l.classList.add("on")); if (s.mark) s.mark.classList.add("drawn"); });
    introEls.forEach(show); scrollEls.forEach(show);
    document.querySelectorAll(".m").forEach((m) => m.classList.add("drawn"));
    return;
  }

  // Write the sentence: an even rhythm, each letter fading in, a short breath after each marked phrase.
  const LETTER = 34;     // ms between letters
  const BREATH = 220;    // pause after a marked phrase while its mark draws
  let t = 450;
  steps.forEach((s) => {
    s.letters.forEach((l) => { if (l) setTimeout(() => l.classList.add("on"), t); t += LETTER; });
    if (s.mark) { const m = s.mark; setTimeout(() => m.classList.add("drawn"), t + 60); t += BREATH; }
  });
  setTimeout(finishIntro, t + 250);
  if (window.scrollY > 0) finishIntro(); // reloaded part-way down the page
})();

// FAQ: answers slide open and closed; opening one question closes the one that was open.
(function () {
  const items = [...document.querySelectorAll(".faq-list details")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.22,.61,.36,1)", MS = 380;
  items.forEach((d) => d.removeAttribute("name")); // the script handles one-at-a-time, so it can animate

  function animate(d, opening) {
    const answer = d.querySelector("p");
    if (reduce || !answer.animate) { d.open = opening; return; }
    if (opening) d.open = true;
    const h = answer.scrollHeight;
    const frames = [
      { height: "0px", opacity: 0, marginTop: "0px" },
      { height: h + "px", opacity: 1, marginTop: "12px" },
    ];
    answer.style.overflow = "hidden";
    const a = answer.animate(opening ? frames : frames.slice().reverse(), { duration: MS, easing: EASE });
    a.onfinish = () => { answer.style.overflow = ""; if (!opening) d.open = false; };
  }

  items.forEach((d) => {
    d.querySelector("summary").addEventListener("click", (e) => {
      e.preventDefault();
      if (d.open) { animate(d, false); return; }
      items.forEach((o) => { if (o !== d && o.open) animate(o, false); });
      animate(d, true);
    });
  });
})();
