import { gsap } from "gsap";

const EVENT_DATE = null; // Set this to the real date, for example '2026-12-20T08:00:00+05:30'.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (id) => document.getElementById(id),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

$("menu").addEventListener("click", () => {
  const open = $("links").classList.toggle("open");
  $("menu").setAttribute("aria-expanded", open);
  $("menu").setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
$("links").addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    $("links").classList.remove("open");
    $("menu").setAttribute("aria-expanded", "false");
    $("menu").setAttribute("aria-label", "Open menu");
  }
});

if (EVENT_DATE) {
  const target = new Date(EVENT_DATE).getTime(),
    pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    const left = Math.max(0, target - Date.now());
    $("cd-d").textContent = pad(Math.floor(left / 864e5));
    $("cd-h").textContent = pad(Math.floor(left / 36e5) % 24);
    $("cd-m").textContent = pad(Math.floor(left / 6e4) % 60);
    $("cd-s").textContent = pad(Math.floor(left / 1e3) % 60);
  };
  tick();
  setInterval(tick, 1000);
}

const NS = "http://www.w3.org/2000/svg";
for (let i = 0; i < 46; i++) {
  const c = document.createElementNS(NS, "circle"),
    x = 40 + Math.random() * 1520,
    base = 640 - (1 - Math.pow((x - 800) / 840, 2)) * 190;
  c.setAttribute("cx", x.toFixed(0));
  c.setAttribute("cy", (base + Math.random() * 90).toFixed(0));
  c.setAttribute("r", (1.6 + Math.random() * 2).toFixed(1));
  c.setAttribute("class", "flash");
  c.style.animationDelay = (-Math.random() * 3.6).toFixed(2) + "s";
  $("flashes").appendChild(c);
}

const bez = (a, b, c, t) =>
  (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
let queued = false,
  geo = {},
  ballFlight,
  previousProgress;
function measure() {
  const vw = innerWidth,
    vh = $("hero").clientHeight,
    phone = vw <= 760,
    size = Math.min(vw, vh) * 0.9;
  const hc = $("heroCopy"),
    keep = hc.style.transform;
  hc.style.transform = "none";
  const L = $("heroLogo").getBoundingClientRect(),
    Hr = $("hero").getBoundingClientRect();
  hc.style.transform = keep;
  const bx = L.left - Hr.left + L.width * 0.8755,
    by = L.top - Hr.top + L.height * (106.5 / 830),
    bd = L.width * 0.113;
  geo = {
    vw,
    vh,
    size,
    phone,
    x0: bx,
    y0: by,
    x1: vw * (phone ? 0.98 : 0.9),
    y1: -vh * (phone ? 0.55 : 0.75),
    x2: vw * 0.5,
    y2: vh * 0.5,
    small: bd / (size * 0.98),
    cover: (1.08 * Math.hypot(vw, vh)) / (size * 0.98),
  };
  geo.scrollRange = $("heroPin").offsetHeight - vh;
  previousProgress = undefined;
  ballFlight?.kill();
  if (!reduced) {
    const alongArc = (progress) => {
      const fly = clamp(progress / 0.62);
      return fly * fly * (3 - 2 * fly);
    };
    ballFlight = gsap.timeline({ paused: true, defaults: { duration: 1 } });
    for (const [axis, start, control, end] of [
      ["x", bx, geo.x1, geo.x2],
      ["y", by, geo.y1, geo.y2],
    ]) {
      // Animate the curve as an offset so equal start/end coordinates also work.
      const position = gsap.quickSetter($("ball"), axis, "px");
      const curve = { t: 0 };
      position(start - size / 2);
      ballFlight.to(curve, {
        t: 1, ease: alongArc,
        onUpdate: () => position(bez(start, control, end, curve.t) - size / 2),
      }, 0);
    }
    ballFlight.fromTo($("ball"), { scale: geo.small }, {
      scale: geo.cover,
      ease: (p) => Math.pow(clamp((p - 0.12) / 0.86), 3.1),
    }, 0);
  }
  $("ball").style.setProperty("--ball", size + "px");
  $("trail").setAttribute("viewBox", `0 0 ${vw} ${vh}`);
  $("trailPath").setAttribute(
    "d",
    `M${geo.x0} ${geo.y0}Q${geo.x1} ${geo.y1} ${geo.x2} ${geo.y2}`,
  );
}
function paintHero() {
  const g = geo,
    p = reduced ? 0 : clamp(scrollY / Math.max(1, g.scrollRange));
  $("nav").classList.toggle(
    "solid",
    p > 0.84 || scrollY > g.scrollRange - g.vh * 0.04,
  );
  $("nav").classList.toggle(
    "show-logo",
    scrollY > g.scrollRange * 0.42,
  );
  if (p === previousProgress) return;
  previousProgress = p;
  ballFlight?.progress(p, false);
  const fly = clamp(p / 0.62), t = fly * fly * (3 - 2 * fly);
  $("seam").setAttribute(
    "transform",
    `rotate(${(p * 760).toFixed(1)} 100 100)`,
  );
  $("seam").style.opacity = 1 - clamp((p - 0.78) / 0.14);
  $("ballWhite").setAttribute("opacity", clamp((p - 0.72) / 0.2));
  $("trailPath").style.strokeDashoffset = 1 - t;
  $("trail").style.opacity = 1 - clamp((p - 0.56) / 0.2);
  $("hero").style.setProperty(
    "--lights",
    (0.3 + 0.7 * clamp(p / 0.2)).toFixed(3),
  );
  $("heroCopy").style.opacity = 1 - clamp((p - 0.2) / 0.34);
  $("heroCopy").style.transform =
    `translateY(${-46 * clamp((p - 0.2) / 0.34)}px)`;

}
const cols = [...document.querySelectorAll(".col")];
function paintGallery() {
  if (reduced) return;
  const r = $("gallery").getBoundingClientRect(),
    h = innerHeight;
  if (r.bottom < 0 || r.top > h) return;
  const prog = clamp((h - r.top) / (h + r.height)),
    amt = (innerWidth < 768 ? 70 : 220) * (prog - 0.5);
  cols.forEach(
    (c, i) => (c.style.transform = `translateY(${(i % 2 ? 1 : -1) * amt}px)`),
  );
}
function paint() {
  queued = false;
  paintHero();
  paintGallery();
}
function queue() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(paint);
  }
}
addEventListener("scroll", queue, { passive: true });
addEventListener("resize", () => {
  measure();
  queue();
});
addEventListener("load", () => {
  measure();
  queue();
});
if (reduced) {
  $("ball").style.display = "none";
  $("heroLogo").src = "/images/fit-sixes-home.webp";
}
measure();
paint();

const backgrounds = new IntersectionObserver((entries, observer) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.classList.add("load-background");
    observer.unobserve(target);
  }
}, { rootMargin: "600px 0px" });
document.querySelectorAll(".stat, .cta").forEach(section => backgrounds.observe(section));

const stats = document.querySelectorAll("[data-count]");
if (!reduced && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        const el = e.target,
          to = +el.dataset.count;
        if (!e.isIntersecting || el.dataset.done) return;
        el.dataset.done = 1;
        const t0 = performance.now();
        (function step(t) {
          const k = clamp((t - t0) / 800),
            v = Math.round(to * (1 - Math.pow(1 - k, 3)));
          el.textContent = v.toLocaleString("en-US") + "+";
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      }),
    { threshold: 0.45 },
  );
  stats.forEach((s) => io.observe(s));
}

const ring = $("ring"),
  stage = $("ringStage"),
  wrapR = document.querySelector(".ring-wrap"),
  RLOGO = wrapR.dataset.logo;
const gal = [...document.querySelectorAll(".col img")],
  pick = [0, 4, 8, 1, 9, 5, 2].map((i) => gal[i]).filter(Boolean),
  N = pick.length,
  STEP = 360 / N;
let turn = 0,
  R = 0,
  lastAct = 0,
  swiped = false;
const paused = new Set();
const rcs = pick.map((g, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "rc";
  b.setAttribute("aria-label", `Show photo ${i + 1} of ${N}: ${g.alt}`);
  b.innerHTML = `<div class="pass-head"><img src="${RLOGO}" alt=""><b>2K26</b></div><img class="ph" loading="lazy" src="${g.src}" alt="" draggable="false"><div class="rc-foot"><small>${g.alt}</small><div class="bars"></div></div><div class="foil"></div>`;
  b.addEventListener("click", () => {
    if (swiped) return;
    const a = ((turn % N) + N) % N;
    let d = (i - a + N) % N;
    if (d > N / 2) d -= N;
    go(d || 1);
  });
  ring.appendChild(b);
  return b;
});
function layoutRing() {
  const cw = ring.offsetWidth;
  R = Math.round((cw / 2 / Math.tan(Math.PI / N)) * 1.38);
  rcs.forEach(
    (c, i) =>
      (c.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`),
  );
  paintRing();
}
function paintRing() {
  ring.style.transform = `translateZ(${-R}px) rotateX(-5deg) rotateY(${-turn * STEP}deg)`;
  const a = ((turn % N) + N) % N;
  rcs.forEach((c, i) => {
    let d = Math.abs(i - a);
    d = Math.min(d, N - d);
    c.style.opacity = [1, 0.85, 0.42, 0.18][d];
    c.style.filter = d
      ? `brightness(${(1 - d * 0.1).toFixed(2)})${d > 1 ? ` blur(${d - 1}px)` : ""}`
      : "none";
    c.classList.toggle("front", !d);
    c.setAttribute("aria-current", d ? "false" : "true");
    c.tabIndex = d ? -1 : 0;
  });
  $("ringLive").textContent = `${pick[a].alt}, photo ${a + 1} of ${N}`;
}
function go(k) {
  turn += k;
  lastAct = Date.now();
  paintRing();
}
$("ringNext").addEventListener("click", () => go(1));
$("ringPrev").addEventListener("click", () => go(-1));
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") {
    go(1);
    e.preventDefault();
  }
  if (e.key === "ArrowLeft") {
    go(-1);
    e.preventDefault();
  }
});
let sx = null;
stage.addEventListener("pointerdown", (e) => {
  sx = e.clientX;
  swiped = false;
});
stage.addEventListener("pointerup", (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx;
  sx = null;
  if (Math.abs(dx) > 40) {
    swiped = true;
    go(dx < 0 ? 1 : -1);
    setTimeout(() => (swiped = false), 0);
  }
});
wrapR.addEventListener("pointerenter", (e) => {
  if (e.pointerType === "mouse") paused.add("hover");
});
wrapR.addEventListener("pointerleave", () => paused.delete("hover"));
wrapR.addEventListener("focusin", (e) => {
  if (e.target.matches(":focus-visible")) paused.add("focus");
});
wrapR.addEventListener("focusout", () => paused.delete("focus"));
new IntersectionObserver(
  (es) =>
    es.forEach((e) =>
      e.isIntersecting ? paused.delete("off") : paused.add("off"),
    ),
  { threshold: 0.25 },
).observe(wrapR);
if (!reduced)
  setInterval(() => {
    if (!paused.size && !document.hidden && Date.now() - lastAct > 3000) go(1);
  }, 3200);
addEventListener("resize", layoutRing);
layoutRing();

const WINNERS = [
  {
    img: "/images/2024-men-s-champions.webp",
    title: "2024 men's champions",
    team: "Revocare Solutions",
  },
  {
    img: "/images/2024-women-s-champions.webp",
    title: "2024 women's champions",
    team: "Vitalhub",
  },
  {
    img: "/images/2023-women-s-champions.webp",
    title: "2023 women's champions",
    team: "Creative Software",
  },
  {
    img: "/images/2022-women-s-champions.webp",
    title: "2022 women's champions",
    team: "Faculty of Information Technology",
  },
  {
    img: "/images/2023-men-s-champions.webp",
    title: "2023 men's champions",
    team: "DirectFN",
  },
];
let win = 0;
const cards = WINNERS.map((w, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "card";
  b.setAttribute("aria-label", `${w.title}, ${w.team}`);
  b.innerHTML = `<img src="${w.img}" alt="" loading="lazy" draggable="false"><span><b>${w.team}</b><small>${w.title}</small></span>`;
  b.addEventListener("click", () => showWin(i));
  $("flow").appendChild(b);
  return b;
});
const winDots = WINNERS.map((w, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("aria-label", `Show ${w.title}`);
  b.innerHTML = "<i></i>";
  b.addEventListener("click", () => showWin(i));
  $("dots").appendChild(b);
  return b;
});
function showWin(i) {
  const n = WINNERS.length;
  win = (i + n) % n;
  const width = cards[0].offsetWidth || 640,
    step = width * (innerWidth < 760 ? 0.5 : 0.46);
  cards.forEach((c, k) => {
    let o = k - win;
    if (o > n / 2) o -= n;
    if (o < -n / 2) o += n;
    const a = Math.abs(o);
    c.style.transform = `translate(-50%,-50%) translateX(${o * step}px) translateZ(${o ? -190 - (a - 1) * 90 : 60}px) rotateY(${o ? (o > 0 ? -20 : 20) : 0}deg) scale(${o ? (a === 1 ? 0.82 : 0.66) : 1})`;
    c.style.opacity = o ? (a === 1 ? 0.72 : 0.34) : 1;
    c.style.zIndex = 20 - a;
    c.tabIndex = o ? -1 : 0;
    c.style.visibility = a > 2 ? "hidden" : "visible";
  });
  winDots.forEach((d, k) => d.setAttribute("aria-current", k === win));
}
$("winPrev").addEventListener("click", () => showWin(win - 1));
$("winNext").addEventListener("click", () => showWin(win + 1));
let swipe = null;
$("flow").addEventListener("pointerdown", (e) => (swipe = e.clientX));
$("flow").addEventListener("pointerup", (e) => {
  if (swipe === null) return;
  const d = e.clientX - swipe;
  swipe = null;
  if (Math.abs(d) > 40) showWin(win + (d < 0 ? 1 : -1));
});
addEventListener("resize", () => showWin(win));
showWin(0);

const PARTNERS = [
  {
    n: "Cloud Solutions International",
    l: "/images/cloud-solutions-international.webp",
    t: "Platinum",
  },
  { n: "Creative Software", l: "/images/creative-software.webp", t: "Gold" },
  {
    n: "Intervest Software Technologies",
    l: "/images/intervest-software-technologies.webp",
    t: "Silver",
  },
  { n: "Evonsys", l: "/images/evonsys.webp", t: "Silver", dark: 1 },
  { n: "Azbow", l: "/images/azbow.webp", t: "Silver" },
  { n: "XigeniX", l: "/images/xigenix.webp", t: "Bronze" },
  { n: "Thomson Reuters", l: "/images/thomson-reuters.webp", t: "Bronze" },
  {
    n: "Data Capture Experts",
    l: "/images/data-capture-experts.webp",
    t: "Bronze",
  },
];
let part = 0,
  timer = null;
const thumbs = PARTNERS.map((p, i) => {
  const b = document.createElement("button");
  b.type = "button";
  if (p.dark) b.className = "dark";
  b.setAttribute("aria-label", `Show ${p.n}`);
  b.innerHTML = `<img src="${p.l}" alt="" loading="lazy">`;
  b.addEventListener("click", () => {
    showPart(i);
    stopAuto();
  });
  $("thumbs").appendChild(b);
  return b;
});
function showPart(i) {
  part = (i + PARTNERS.length) % PARTNERS.length;
  const p = PARTNERS[part];
  $("plateImg").src = p.l;
  $("plateImg").alt = p.n;
  $("plate").classList.toggle("dark", !!p.dark);
  $("tier").textContent = `${p.t} partner`;
  $("partner").textContent = p.n;
  thumbs.forEach((b, k) => b.setAttribute("aria-pressed", k === part));
}
function startAuto() {
  if (!reduced && !timer) timer = setInterval(() => showPart(part + 1), 3000);
}
function stopAuto() {
  clearInterval(timer);
  timer = null;
}
$("partners").addEventListener("pointerenter", stopAuto);
$("partners").addEventListener("pointerleave", startAuto);
$("partners").addEventListener("focusin", stopAuto);
$("partners").addEventListener("focusout", startAuto);
showPart(0);
startAuto();
