(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("starfield");
  const ctx = canvas.getContext("2d");
  const pages = Array.from(document.querySelectorAll(".page"));
  const dotButtons = Array.from(document.querySelectorAll(".planet-dot"));
  const railButtons = Array.from(document.querySelectorAll(".planet-rail button"));
  const orderedIds = pages.map((page) => page.id);
  let lockedSection = "";
  let lockedUntil = 0;

  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  function syncHeroState(id) {
    document.body.classList.toggle("is-hero", id === "hero");
  }

  function setActiveSection(id) {
    syncHeroState(id);
    dotButtons.forEach((button) => button.classList.toggle("active", button.dataset.target === id));
    railButtons.forEach((button) => button.classList.toggle("active", button.dataset.target === id));
  }

  function sectionTop(target) {
    return Math.round(target.offsetTop);
  }

  function setScrollPosition(top, behavior) {
    if (behavior === "smooth") {
      window.scrollTo({ top, behavior: "smooth" });
      return;
    }

    const scrollingElement = document.scrollingElement || document.documentElement;
    scrollingElement.scrollTop = top;
    document.documentElement.scrollTop = top;
    document.body.scrollTop = top;
    window.scrollTo(0, top);
  }

  function jumpToId(id, behavior = "smooth", updateHash = true) {
    const target = document.getElementById(id);
    if (!target) return false;

    const isImmediate = behavior === "auto";
    if (isImmediate) {
      root.classList.add("is-jumping");
      lockedSection = id;
      lockedUntil = performance.now() + 900;
    }

    setScrollPosition(sectionTop(target), behavior);
    setActiveSection(id);

    if (updateHash && window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }

    if (isImmediate) {
      requestAnimationFrame(() => root.classList.remove("is-jumping"));
      window.setTimeout(() => root.classList.remove("is-jumping"), 120);
    }

    return true;
  }

  function scrollToId(id) {
    jumpToId(id);
  }

  document.querySelectorAll("[data-target]").forEach((button) => {
    button.addEventListener("click", () => scrollToId(button.dataset.target));
  });

  function currentIndex() {
    const y = window.scrollY;
    let best = 0;
    let bestDistance = Infinity;
    pages.forEach((page, index) => {
      const distance = Math.abs(page.offsetTop - y);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best;
  }

  document.getElementById("prev-section")?.addEventListener("click", () => {
    scrollToId(orderedIds[Math.max(0, currentIndex() - 1)]);
  });

  document.getElementById("next-section")?.addEventListener("click", () => {
    scrollToId(orderedIds[Math.min(orderedIds.length - 1, currentIndex() + 1)]);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      scrollToId(orderedIds[Math.min(orderedIds.length - 1, currentIndex() + 1)]);
    }
    if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      scrollToId(orderedIds[Math.max(0, currentIndex() - 1)]);
    }
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id;
        if (lockedSection && performance.now() < lockedUntil && id !== lockedSection) return;
        if (lockedSection === id) lockedSection = "";
        setActiveSection(id);
      },
      { threshold: [0.42, 0.64, 0.82] }
    );
    pages.forEach((page) => observer.observe(page));
  }

  setActiveSection("hero");

  function currentHashId() {
    return decodeURIComponent(window.location.hash.slice(1));
  }

  function restoreHashScroll() {
    const id = currentHashId();
    if (id) {
      jumpToId(id, "auto", false);
    }
  }

  restoreHashScroll();
  requestAnimationFrame(restoreHashScroll);
  window.setTimeout(restoreHashScroll, 40);
  window.setTimeout(restoreHashScroll, 120);
  window.setTimeout(restoreHashScroll, 260);
  window.addEventListener("load", () => {
    restoreHashScroll();
    window.setTimeout(restoreHashScroll, 360);
    window.setTimeout(restoreHashScroll, 900);
  });
  window.addEventListener("hashchange", restoreHashScroll);

  const stars = [];
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    stars.length = 0;
    const count = Math.floor((width * height) / 6500);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.35 + 0.22,
        alpha: Math.random() * 0.52 + 0.16,
        drift: Math.random() * 0.65 + 0.2
      });
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#010409";
    ctx.fillRect(0, 0, width, height);

    for (const star of stars) {
      const pulse = Math.sin(time * 0.001 * star.drift + star.x) * 0.16;
      ctx.globalAlpha = Math.max(0.08, star.alpha + pulse);
      ctx.fillStyle = "#d8f3ff";
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(width * 0.52, height * 0.92, 0, width * 0.52, height * 0.92, width * 0.65);
    glow.addColorStop(0, "rgba(240, 163, 95, 0.10)");
    glow.addColorStop(0.35, "rgba(121, 215, 255, 0.055)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);
})();
