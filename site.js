(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const html = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function harbour() {
    const sun = $(".sun");
    sun.disabled = false;
    const header = $("header");
    const poster = $(".harbour");
    function setNight(night) {
      html.classList.toggle("night", night);
      $(".sun-label").textContent = night ? "Raise the sun" : "Set the sun";
    }
    sun.addEventListener("click", () => setNight(!html.classList.contains("night")));
    let pastSun = false;
    function scroll() {
      const sunset = scrollY > poster.offsetHeight * .24;
      header.classList.toggle("past", scrollY > 24);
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
      document.dispatchEvent(new Event("motion"));
    }
    setPaused(reduced.matches);
    reduced.addEventListener("change", () => setPaused(reduced.matches));
    pause.addEventListener("click", () => setPaused(!html.classList.contains("still")));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("visible", entry.isIntersecting);
        entry.target.dispatchEvent(new Event("visibility"));
      }
    });
    all(".print, .bot").forEach(scene => observer.observe(scene));
  }

  function audit() {
    // The four counts are from the same final test. No test is rerun here.
    const options = all(".choices button");
    function row(selector, total) {
      const field = $(selector);
      for (let i = 0; i < total; i++) {
        const mark = document.createElement("i");
        mark.style.setProperty("--delay", (i % 18) * 14 + "ms");
        field.append(mark);
      }
      return (count, passed) => {
        field.parentElement.classList.toggle("over", !passed);
        Array.from(field.children).forEach((mark, i) => mark.classList.toggle("marked", i < count));
      };
    }
    const repeats = row(".repeats", 17);
    const faults = row(".faults", 36);
    function compare(option) {
      const avoided = Number(option.dataset.avoided);
      const hidden = Number(option.dataset.hidden);
      for (const button of options) button.setAttribute("aria-pressed", button === option);
      repeats(avoided, avoided >= 9);
      faults(hidden, hidden <= 1);
      $(".avoided").textContent = avoided + " of 17 repeats avoided";
      $(".missed").textContent = hidden + " of 36 faults hidden";
      const verdict = [
        "One fault too many. The limit was 1.",
        "No faults hidden, but no repeats avoided either.",
        "Only one repeat avoided. The goal was at least 9.",
        "More faults hidden and fewer repeats avoided than with memory.",
      ];
      $(".verdict").textContent = verdict[options.indexOf(option)];
    }
    options.forEach(button => button.addEventListener("click", () => compare(button)));
    compare(options[0]);
  }

  function fileTree() {
    const questions = all("[data-ask]");
    function ask(question) {
      const topic = question.dataset.ask;
      for (const button of questions) button.setAttribute("aria-pressed", button === question);
      for (const answer of all("[data-answer]")) answer.hidden = answer.dataset.answer !== topic;
      for (const node of all(".tree [data-in]")) {
        const selected = topic === "outline" || node.dataset.in.split(" ").includes(topic);
        node.classList.toggle("lit", selected);
      }
    }
    questions.forEach(button => button.addEventListener("click", () => ask(button)));
    ask($("[data-ask=create]"));
  }

  function phones() {
    const [mine, theirs] = all(".log");
    const bridge = $(".transfer");
    const status = $(".synced");
    // Reuse the last line to keep the two screens the same height.
    function record(log, activity, time) {
      const row = log.lastElementChild;
      log.firstElementChild.classList.remove("fresh");
      $("span", row).textContent = activity;
      $("time", row).textContent = time;
      row.classList.add("fresh");
      log.prepend(row);
    }
    let pending;
    function logEntry(activity) {
      const now = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      // Finish the previous transfer first if the visitor taps twice quickly.
      if (pending) pending();
      record(mine, activity, now);
      function sync() {
        clearTimeout(timer);
        record(theirs, activity, now);
        bridge.classList.remove("sending");
        status.textContent = activity + " synced to both phones at " + now + ".";
        pending = null;
      }
      let timer;
      if (html.classList.contains("still")) sync();
      else {
        pending = sync;
        status.textContent = "Sending " + activity.toLowerCase() + "…";
        bridge.classList.add("sending");
        timer = setTimeout(sync, 450);
      }
    }
    for (const button of all(".pads button")) {
      button.addEventListener("click", () => logEntry(button.textContent));
    }
  }

  function islands() {
    const bot = $(".bot");
    const stops = all(".isle");
    const findings = [
      "Home works.",
      "Shop has a broken link (404).",
      "Blog has a console error.",
      "The bot is signed in.",
      "Shop link (404), Blog console error, Account form failed (500).",
    ];
    const course = $(".course");
    const length = course.getTotalLength();
    const boat = $(".crawler");
    const run = $(".run");
    let frame;
    let elapsed = 0;
    let lastTime;
    let next;
    function place(fraction) {
      const point = course.getPointAtLength(fraction * length);
      boat.setAttribute("transform", "translate(" + point.x + " " + point.y + ")");
      while (next < stops.length && fraction >= Number(stops[next].dataset.at)) {
        stops[next].classList.add("seen");
        $(".found").textContent = findings[next];
        next++;
      }
      if (fraction === 1) run.textContent = "Check again";
    }
    function sail(now) {
      elapsed += now - (lastTime ?? now);
      lastTime = now;
      const progress = Math.min(1, elapsed / 3400);
      place(progress);
      frame = progress < 1 ? requestAnimationFrame(sail) : null;
    }
    function update() {
      cancelAnimationFrame(frame);
      if (next === undefined || next === stops.length) return;
      lastTime = null;
      if (!html.classList.contains("still") && bot.classList.contains("visible")) {
        frame = requestAnimationFrame(sail);
      }
    }
    run.addEventListener("click", () => {
      stops.forEach(isle => isle.classList.remove("seen"));
      run.textContent = "Restart check";
      elapsed = 0;
      next = 0;
      if (html.classList.contains("still")) place(1);
      else update();
    });
    bot.addEventListener("visibility", update);
    document.addEventListener("motion", update);
  }

  function journey() {
    const map = $(".map");
    const legs = all(".leg");
    const lengths = legs.map(path => path.getTotalLength());
    const plane = $(".plane");
    const strokes = [legs[0], $(".uncover")];
    strokes.forEach((path, i) => { path.style.strokeDasharray = lengths[i]; });

    function draw() {
      const top = map.getBoundingClientRect().top;
      if (top > innerHeight || top < -map.clientHeight) return;
      const travel = html.classList.contains("still") ? 2 : Math.max(0, Math.min(2, 2.8 - top / innerHeight * 3.6));
      const leg = travel > 1 ? 1 : 0;
      const distance = lengths[leg] * (travel - leg);
      const point = legs[leg].getPointAtLength(distance);
      const ahead = legs[leg].getPointAtLength(distance + 1);
      const behind = legs[leg].getPointAtLength(distance - 1);
      const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180 / Math.PI;
      plane.setAttribute("transform", "translate(" + point.x + " " + point.y + ") rotate(" + angle + ")");
      // The white mask reveals the dotted leg while leaving the gaps transparent.
      strokes.forEach((path, i) => {
        path.style.strokeDashoffset = lengths[i] * Math.max(0, Math.min(1, i + 1 - travel));
      });
    }
    const route = $(".journey");
    route.addEventListener("visibility", () => {
      if (route.classList.contains("visible")) {
        draw();
        addEventListener("scroll", draw, { passive: true });
      } else removeEventListener("scroll", draw);
    });
    document.addEventListener("motion", draw);
    addEventListener("resize", draw);
    draw();
  }

  function contact() {
    const footer = $("footer");
    const lamp = $(".lamp", footer);
    const beam = $(".beam", footer);
    footer.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || html.classList.contains("still")) return;
      const rect = lamp.getBoundingClientRect();
      const dx = rect.x + rect.width / 2 - event.clientX;
      const dy = rect.y + rect.height / 2 - event.clientY;
      const angle = Math.atan2(dy, Math.max(dx, 1)) * 180 / Math.PI;
      beam.classList.add("aimed");
      beam.style.transform = "rotate(" + Math.max(-14, Math.min(20, angle)) + "deg)";
    });
    footer.addEventListener("pointerleave", () => {
      beam.classList.remove("aimed");
      beam.style.removeProperty("transform");
    });

    const copy = $(".copy");
    const address = $(".address");
    const status = $(".copy-status");
    let timer;
    copy.addEventListener("click", async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(address.textContent);
        copy.textContent = "Copied!";
        lamp.classList.add("flash");
        status.textContent = "Email address copied.";
      } catch {
        const selection = getSelection();
        selection.selectAllChildren(address);
        copy.textContent = "Selected";
        status.textContent = "Email selected. Use your device’s Copy command.";
      }
      timer = setTimeout(() => {
        copy.textContent = "Copy email";
        lamp.classList.remove("flash");
        status.textContent = "";
      }, 2200);
    });
  }

  for (const init of [motion, harbour, audit, fileTree, phones, islands, journey, contact]) {
    try { init(); } catch (error) { console.warn(init.name, error); }
  }
})();
