(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const html = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  html.classList.remove("no-js");

  function harbour() {
    const sun = $(".sun");
    sun.disabled = false;
    const header = $("header");
    const poster = $(".harbour");
    function setNight(night) {
      html.classList.toggle("night", night);
      $(".sun-label").textContent = night ? "Bring back day" : "Set the sun";
    }
    sun.addEventListener("click", () => setNight(!html.classList.contains("night")));
    let pastSun = false;
    function scroll() {
      header.classList.toggle("past", scrollY > 24);
      const sunset = scrollY > poster.offsetHeight * .24;
      if (pastSun !== sunset) {
        pastSun = sunset;
        if (!html.classList.contains("still")) setNight(sunset);
      }
    }
    addEventListener("scroll", scroll, { passive: true });
    scroll();
  }

  function motion() {
    const pause = $(".pause");
    function setPaused(still) {
      html.classList.toggle("still", still);
      const label = still ? "Play motion" : "Pause motion";
      pause.setAttribute("aria-label", label);
      pause.title = label;
    }
    setPaused(reduced.matches);
    reduced.addEventListener("change", () => setPaused(reduced.matches));
    pause.addEventListener("click", () => setPaused(!html.classList.contains("still")));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle("visible", entry.isIntersecting);
    });
    all(".print").forEach(scene => observer.observe(scene));
  }

  for (const init of [motion, harbour]) {
    try { init(); } catch (error) { console.warn(init.name, error); }
  }
})();
