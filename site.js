const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value) => Math.min(1, Math.max(0, value));
const between = (value, from, to) => clamp((value - from) / (to - from));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const SVG = "http://www.w3.org/2000/svg";
document.documentElement.classList.remove("no-js");

// Same "random" positions on every visit.
function dice(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/* ---------- The time of day follows the scroll ---------- */
const day = $(".day");
const esa = $(".esa");
const satellite = $(".satellite");
const flights = $$(".leg").map((leg) => ({ leg, length: leg.getTotalLength(), dashed: leg.classList.contains("to-come") }));
const map = $(".map");
const plane = $(".plane");

const layers = {};
const find = (selector) => (layers[selector] ??= $$(selector, day));
// Never fully 0: the browser then prepares every layer while loading, not in the middle of a scroll.
const fade = (selector, amount) => find(selector).forEach((layer) => (layer.style.opacity = Math.max(0.004, clamp(amount)).toFixed(3)));
const slide = (selector, percent) => find(selector).forEach((layer) => (layer.style.transform = `translateY(${percent.toFixed(2)}%)`));

function paint() {
  const height = innerHeight;
  const hours = scrollY / height;
  if (day.getBoundingClientRect().bottom > 0) {
    const dark = between(hours, 0.62, 1.15);
    const pan = between(hours, 1.15, 1.95);
    // Morning comes back during the last screen of the section.
    const dawn = between(day.getBoundingClientRect().bottom / height, 1.5, 1.02);
    fade(".dusk", between(hours, 0.12, 0.6));
    fade(".dark, .stars, .night", dark);
    fade(".gulls", 1 - dark);
    // Once it is night, the day drawing underneath would show as a pale outline.
    fade(".back:not(.night), .front:not(.night)", dark < 1 ? 1 : 0);
    fade(".lit", between(hours, 0.75, 1.05));
    fade(".predawn", dawn * 2.4);
    fade(".dawn", dawn * 2 - 1);
    fade(".newsun", dawn * 3);
    slide(".pan", pan * 85);
    if (!calm.matches) {
      slide(".sun", between(hours, 0.05, 0.85) * 92);
      slide(".back", between(hours, 0, 1.1) * 4);
      slide(".newsun", (1 - dawn) * 62);
      const flight = 0.5 - clamp((satellite.getBoundingClientRect().top + height * 0.4) / (height * 1.6));
      satellite.style.transform = `translateY(${(flight * -90).toFixed(1)}px) rotate(${(flight * 9 - 6).toFixed(2)}deg)`;
    }
  }
  drawRoute(height);
}

// The two journeys are drawn while the map crosses the screen.
function drawRoute(height) {
  const top = map.getBoundingClientRect().top;
  if (top > height * 1.2 || top < -height * 1.5) return;
  const travelled = calm.matches ? 2 : between(top, height * 0.72, height * 0.12) * 2;
  flights.forEach(({ leg, length, dashed }, index) => {
    const part = clamp(travelled - index);
    // The journey still to come keeps its dots: a mask uncovers it.
    const line = dashed ? $(".uncover") : leg;
    line.style.strokeDasharray = length;
    line.style.strokeDashoffset = length * (1 - part);
  });
  const { leg, length } = flights[travelled > 1 ? 1 : 0];
  const at = length * clamp(travelled > 1 ? travelled - 1 : travelled);
  const here = leg.getPointAtLength(at);
  const next = leg.getPointAtLength(Math.min(length, at + 1));
  const back = leg.getPointAtLength(Math.max(0, at - 1));
  const angle = (Math.atan2(next.y - back.y, next.x - back.x) * 180) / Math.PI;
  plane.setAttribute("transform", `translate(${here.x} ${here.y}) rotate(${angle})`);
}

let waiting = false;
function schedule() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    paint();
  });
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", () => {
  drawStars();
  schedule();
});

function drawStars() {
  const canvas = $(".stars");
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  const pen = canvas.getContext("2d");
  const random = dice(29);
  for (let i = 0; i < 190; i += 1) {
    const size = (0.5 + random() ** 4 * 1.7) * scale;
    pen.fillStyle = random() > 0.8 ? "#ffe3b0" : "#dbe8ff";
    pen.globalAlpha = 0.35 + random() * 0.6;
    pen.beginPath();
    pen.arc(random() * canvas.width, random() * canvas.height, size, 0, 7);
    pen.fill();
  }
}

/* ---------- Final test: every star is one real event ---------- */
// Counts from docs/resultados/prueba-final.md in the ESA-ADB Audit repository.
const METHODS = {
  memory: { avoided: 13, missed: 2, says: "Not good enough. It avoids plenty of repeats, but hides one fault too many." },
  one: { avoided: 0, missed: 0, says: "Safe but useless. It hides no faults and avoids no repeats." },
  three: { avoided: 1, missed: 1, says: "Few faults hidden, but only one repeat avoided." },
  seven: { avoided: 4, missed: 3, says: "Worse than the memory both ways: more faults hidden, fewer repeats avoided." },
};

function starField(svg, count, seed) {
  const { width, height } = svg.viewBox.baseVal;
  const random = dice(seed);
  const spots = [];
  // Each new star goes to the emptiest of 40 candidate places.
  while (spots.length < count) {
    let best;
    for (let i = 0; i < 40; i += 1) {
      const spot = { x: 22 + random() * (width - 44), y: 24 + random() * (height - 48) };
      spot.gap = Math.min(1e9, ...spots.map((s) => Math.hypot(s.x - spot.x, s.y - spot.y)));
      if (!best || spot.gap > best.gap) best = spot;
    }
    spots.push(best);
  }
  svg.innerHTML = spots
    .map(({ x, y }) => `<g class="star" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${svg.dataset.star === "repeat"
      ? '<path class="on" fill="#ffcb58" d="M0-15Q2-2 13 0Q2 2 0 15Q-2 2-13 0Q-2-2 0-15"/><circle class="off" r="6" fill="none" stroke="#8ea5e6" stroke-width="2"/>'
      : '<g class="on"><circle r="10.5" fill="#ff8f6e"/><circle r="4" fill="#fff3e6"/></g><g class="off"><circle r="14" fill="none" stroke="#fff" stroke-width="3"/><path d="M-6-6 6 6M6-6-6 6" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>'}</g>`)
    .join("");
  // Light travels from left to right when a choice changes.
  $$(".star", svg).forEach((star, i) => $$(".on,.off", star).forEach((part) => (part.style.transitionDelay = `${Math.round((spots[i].x / width) * 420)}ms`)));
  return $$(".star", svg);
}
const repeats = starField($("[data-star=repeat]"), 17, 11);
const faults = starField($("[data-star=fault]"), 36, 23);

function choose(name) {
  const { avoided, missed, says } = METHODS[name];
  repeats.forEach((star, i) => star.classList.toggle("hid", i < avoided));
  faults.forEach((star, i) => star.classList.toggle("hid", i < missed));
  $(".avoided").textContent = `${avoided} of 17 repeats avoided`;
  $(".missed").textContent = `${missed} of 36 faults hidden`;
  $(".verdict").textContent = says;
  $$("[data-method]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.method === name));
}
$$("[data-method]").forEach((button) => button.addEventListener("click", () => choose(button.dataset.method)));

/* ---------- AST-Navigator-MCP: ask the tree ---------- */
// The file and its line numbers come from the example in the project README.
const ANSWERS = {
  outline: { hit: "all", text: "42 lines, 3 imports, 1 class, 1 function and 1 type. The agent gets the outline without reading the file." },
  define: { hit: "create", text: "UserService.create is on lines 19 to 23. The agent only needs to read those five." },
  loads: { hit: "local", text: "Two local files: ../models/user.js and ../db/Repository.js. The third import comes with Node.js." },
};
const tree = $(".tree");
$$("[data-ask]").forEach((button) =>
  button.addEventListener("click", () => {
    const { hit, text } = ANSWERS[button.dataset.ask];
    tree.classList.add("asked");
    $$("[data-in]", tree).forEach((part) => part.classList.toggle("hit", hit === "all" || part.dataset.in.split(" ").includes(hit)));
    $$("[data-ask]").forEach((other) => other.setAttribute("aria-pressed", other === button));
    $(".reply").textContent = text;
  }),
);

/* ---------- Nidly: one family, two phones ---------- */
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
function note(log, what, when) {
  const row = document.createElement("li");
  row.className = "new";
  row.innerHTML = "<span></span><time></time>";
  row.firstChild.textContent = what;
  row.lastChild.textContent = when;
  log.prepend(row);
  while (log.children.length > 4) log.lastChild.remove();
}
const [mine, theirs] = $$(".log");
$$(".pads button").forEach((button) =>
  button.addEventListener("click", () => {
    const when = clock();
    note(mine, button.textContent, when);
    setTimeout(() => {
      note(theirs, button.textContent, when);
      $(".synced").textContent = `${button.textContent} logged at ${when} on both phones.`;
    }, 420);
  }),
);

/* ---------- QA-Bot: the boat visits every page ---------- */
const STOPS = [
  { isle: "home", says: "Home: no problems" },
  { isle: "shop", says: "Shop: broken link (404)" },
  { isle: "blog", says: "Blog: error in the browser console" },
  { isle: "login", says: "Log in: signed in" },
  { isle: "account", says: "Account: the form fails (500)" },
];
const course = $(".course");
const boat = $(".crawler");
const run = $(".run");
const found = $(".found");
let trip = 0;

function moor(distance) {
  const { x, y } = course.getPointAtLength(distance);
  const ahead = course.getPointAtLength(Math.min(course.getTotalLength(), distance + 2));
  if (Math.abs(ahead.x - x) > 0.05) boat.dataset.face = ahead.x < x ? -1 : 1;
  boat.setAttribute("transform", `translate(${x} ${y}) scale(${boat.dataset.face || 1} 1)`);
}
function visit({ isle, says }) {
  $(`[data-isle=${isle}]`).classList.add("seen");
  const row = document.createElement("li");
  row.textContent = says;
  found.append(row);
}
run.addEventListener("click", () => {
  trip += 1;
  const thisTrip = trip;
  $$(".isle").forEach((isle) => isle.classList.remove("seen"));
  found.textContent = "";
  const length = course.getTotalLength();
  const stops = $$(".isle").map((isle) => Number(isle.dataset.at));
  if (calm.matches) {
    STOPS.forEach(visit);
    moor(length);
    return;
  }
  let next = 0;
  let began;
  const time = 6200;
  function sail(now) {
    if (thisTrip !== trip) return;
    began ??= now;
    const part = clamp((now - began) / time);
    moor(part * length);
    while (next < STOPS.length && part >= stops[next]) visit(STOPS[next++]);
    if (part < 1) requestAnimationFrame(sail);
  }
  requestAnimationFrame(sail);
});

/* ---------- The lighthouse follows the pointer ---------- */
const footer = $("footer");
footer.addEventListener("pointermove", (event) => {
  if (calm.matches || event.pointerType === "touch") return;
  const lamp = $(".lamp").getBoundingClientRect();
  const angle = (Math.atan2(lamp.top + lamp.height / 2 - event.clientY, lamp.left + lamp.width / 2 - event.clientX) * 180) / Math.PI;
  footer.style.setProperty("--aim", `${Math.max(-28, Math.min(40, angle)).toFixed(1)}deg`);
});

/* ---------- Pause ---------- */
const pause = $(".pause");
pause.addEventListener("click", () => {
  const still = document.documentElement.classList.toggle("still");
  pause.textContent = still ? "Play" : "Pause";
  pause.setAttribute("aria-label", still ? "Play motion" : "Pause motion");
});

moor(0);
drawStars();
paint();
// The stars go out the first time they are seen.
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  choose("memory");
}, { threshold: 0.35 }).observe($(".sky"));
