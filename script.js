"use strict";

/*
 * CAROLE SCHMUTZ – PORTFOLIO V7
 *
 * 01. Hilfsfunktionen und Einstellungen
 * 02. Mobile Navigation
 * 03. Projektübersicht: Raster / Liste
 * 04. Fotografie: ausgerichtete Rasterzeilen
 * 05. Berührungsfeedback für Skills und Werdegang
 * 06. Bildansicht (Lightbox)
 * 07. Individueller Maus-Cursor
 */

// 01. Hilfsfunktionen und Einstellungen
// -------------------------------------
const selectOne = (selector, scope = document) => scope.querySelector(selector);
const selectAll = (selector, scope = document) =>
  Array.from(scope.querySelectorAll(selector));
const prefersReducedMotion = matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

// 02. Mobile Navigation
// ---------------------
function initializeNavigation() {
  const menuToggle = selectOne("#menu-toggle");
  const navigation = selectOne("nav");

  if (!menuToggle || !navigation) return;

  function closeMenu() {
    navigation.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Menü öffnen");
    menuToggle.innerHTML = 'Menü <span aria-hidden="true">+</span>';
  }

  function openMenu() {
    navigation.classList.add("is-open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Menü schliessen");
    menuToggle.innerHTML = 'Menü <span aria-hidden="true">−</span>';
  }

  menuToggle.addEventListener("click", () => {
    if (navigation.classList.contains("is-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  selectAll("nav .navigation-links a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
}

// 03. Projektübersicht: Raster / Liste
// ----------------------------------
function initializeProjectView() {
  const projectOverview = selectOne("#project-overview");

  if (!projectOverview) return;

  const viewButtons = selectAll(".view-switcher button");

  viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Den aktiven Button visuell und für Screenreader kennzeichnen.
      viewButtons.forEach((viewButton) => {
        const isSelected = viewButton === button;
        viewButton.classList.toggle("is-selected", isSelected);
        viewButton.setAttribute("aria-pressed", String(isSelected));
      });

      projectOverview.className =
        button.dataset.view === "list" ? "view-list" : "view-grid";
    });
  });
}

// 04. Fotografie: ausgerichtete Rasterzeilen
// -----------------------------------------
// Die Anzahl der Bilder in einer Zeile richtet sich nach der verfügbaren
// Breite. Die Spaltenbreite orientiert sich am Seitenverhältnis der Bilder.
function initializePhotographyGrid() {
  const gallery = selectOne(".photography-grid");

  if (!gallery) return;

  const tiles = selectAll(".photography-tile", gallery);

  let previousLayout = "";

  function layoutPhotos() {
    const width = gallery.getBoundingClientRect().width;

    if (!width) return;

    const columns = width < 600 ? 2 : width < 1000 ? 3 : 5;

    const gap =
      parseFloat(getComputedStyle(gallery).getPropertyValue("--gallery-gap")) ||
      7;

    const ratios = tiles.map((tile) => {
      const img = selectOne("img", tile);

      if (tile.classList.contains("photography-tile-square")) {
        return 1;
      }

      return (
        img.naturalWidth / img.naturalHeight ||
        Number(img.getAttribute("width")) /
          Number(img.getAttribute("height")) ||
        1
      );
    });

    const layoutKey = [width, columns, gap, ...ratios].join("|");

    if (layoutKey === previousLayout) return;

    previousLayout = layoutKey;

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < tiles.length; ) {
      const remaining = tiles.length - i;

      const count =
        remaining === columns + 1 ? columns + 1 : Math.min(columns, remaining);

      const rowTiles = tiles.slice(i, i + count);
      const rowRatios = ratios.slice(i, i + count);

      const totalRatio = rowRatios.reduce((a, b) => a + b, 0);

      const height = (width - gap * (count - 1)) / totalRatio;

      const row = document.createElement("div");
      row.className = "photography-row";

      row.style.gridTemplateColumns = rowRatios
        .map((ratio) => `minmax(0, ${ratio}fr)`)
        .join(" ");

      row.style.setProperty("--row-height", `${height}px`);

      rowTiles.forEach((tile) => row.append(tile));
      fragment.append(row);

      i += count;
    }

    gallery.replaceChildren(fragment);
    gallery.classList.add("is-justified");
  }

  tiles.forEach((tile) => {
    selectOne("img", tile).addEventListener("load", layoutPhotos);
  });

  const observer = new ResizeObserver(layoutPhotos);

  observer.observe(gallery);
  layoutPhotos();
}

function initializeProjectGalleries() {
  selectAll(".project-gallery").forEach(gallery => {
    const figures = Array.from(gallery.children)
      .filter(element => element.tagName === "FIGURE");

    if (!figures.length) return;

    let lastLayout = "";

    function layoutProjects() {
      const columns = gallery.clientWidth <= 520 ? 1 : 2;

      const ratios = figures.map(figure => {
        const img = selectOne("img", figure);

        return img.naturalWidth / img.naturalHeight || 4 / 3;
      });

      const layoutKey = [columns, ...ratios].join("|");

      if (layoutKey === lastLayout) return;

      lastLayout = layoutKey;

      const fragment = document.createDocumentFragment();

      for (let i = 0; i < figures.length; i += columns) {
        const items = figures.slice(i, i + columns);
        const row = document.createElement("div");

        row.className = "project-gallery-row";

        if (items.length === 1) {
          row.classList.add("is-single");
          row.style.gridTemplateColumns = "1fr";
        } else {
          row.style.gridTemplateColumns = ratios
            .slice(i, i + items.length)
            .map(ratio => `minmax(0, ${ratio}fr)`)
            .join(" ");
        }

        items.forEach(figure => row.append(figure));
        fragment.append(row);
      }

      gallery.replaceChildren(fragment);
      gallery.classList.add("is-proportional");
    }

    figures.forEach(figure => {
      selectOne("img", figure)
        .addEventListener("load", layoutProjects);
    });

    const observer = new ResizeObserver(layoutProjects);
    observer.observe(gallery);

    layoutProjects();
  });
}

// 05. Berührungsfeedback für Skills und Werdegang
// ----------------------------------------------
// Auf Touch-Geräten gibt es keinen klassischen Hover. Die CSS-Klasse
// "is-highlighted" zeigt den gleichen Effekt kurz nach einer Berührung.
function initializeTouchFeedback() {
  const highlightElements = selectAll("#path .career-entry, .skill-pills span");

  highlightElements.forEach((element) => {
    element.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType !== "mouse") {
          element.classList.add("is-highlighted");
          window.setTimeout(
            () => element.classList.remove("is-highlighted"),
            450,
          );
        }
      },
      { passive: true },
    );
  });
}

// 06. Bildansicht (Lightbox)
// -------------------------
// Alle Bilder mit demselben data-group-Wert gehören zu einer Galerie.
// data-caption enthält die Bildlegende im vergrösserten Dialog.
function initializeLightbox() {
  const lightbox = selectOne(".lightbox");

  if (!lightbox) return;

  const lightboxImage = selectOne("img", lightbox);
  const lightboxCaption = selectOne(".lightbox-caption", lightbox);
  const previousButton = selectOne(".lightbox-previous", lightbox);
  const nextButton = selectOne(".lightbox-next", lightbox);
  const closeButton = selectOne(".lightbox-close", lightbox);

  let activeGallery = [];
  let activeImageIndex = 0;
  let openingButton = null;

  function showImage(index) {
    activeImageIndex = (index + activeGallery.length) % activeGallery.length;
    const activeTile = activeGallery[activeImageIndex];
    const activeImage = selectOne("img", activeTile);

    lightboxImage.src = activeImage.getAttribute("src");
    lightboxImage.alt = activeImage.alt;
    lightboxCaption.textContent = activeTile.dataset.caption || activeImage.alt;

    previousButton.hidden = nextButton.hidden = activeGallery.length < 2;
  }

  selectAll(".image-zoom-button").forEach((button) => {
    button.addEventListener("click", () => {
      activeGallery = selectAll(".image-zoom-button").filter((tile) => {
        return tile.dataset.group === button.dataset.group;
      });

      openingButton = button;
      showImage(activeGallery.indexOf(button));

      lightbox.showModal();
      closeButton.focus();
    });
  });

  closeButton.addEventListener("click", () => lightbox.close());
  previousButton.addEventListener("click", () =>
    showImage(activeImageIndex - 1),
  );
  nextButton.addEventListener("click", () => showImage(activeImageIndex + 1));

  // Ein Klick auf den Hintergrund schliesst die Bildansicht.
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showImage(activeImageIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showImage(activeImageIndex + 1);
    }
  });

  lightbox.addEventListener("close", () => {
    lightboxImage.removeAttribute("src");

    // Fokus zurück zum geöffneten Bild setzen.
    if (openingButton) openingButton.focus();
  });
}

// 07. Individueller Maus-Cursor
// -----------------------------
// Nur bei einer präzisen Maus und ohne reduzierte Bewegungen aktiv.
// Touch, Eingabefelder und die Bildansicht behalten den nativen Cursor.
function initializeCustomCursor() {
  const hasPreciseMouse = matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;

  if (!hasPreciseMouse || prefersReducedMotion) return;

  const cursor = document.createElement("span");
  cursor.className = "portfolio-cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML =
    '<span class="cursor-ring"></span><span class="cursor-dot"></span>';
  document.body.append(cursor);

  const root = document.documentElement;
  const cursorRing = cursor.firstElementChild;
  const easing = 0.32;

  let mouseX = 0;
  let mouseY = 0;
  let ringX = 0;
  let ringY = 0;
  let animationFrame = 0;
  let isVisible = false;

  function drawCursor() {
    cursor.style.transform = `translate3d(${mouseX}px,${mouseY}px,0)`;

    // Der Ring folgt dem Mauszeiger mit einer kleinen Verzögerung.
    ringX += (mouseX - ringX) * easing;
    ringY += (mouseY - ringY) * easing;

    cursorRing.style.transform = `translate3d(${ringX - mouseX}px,${ringY - mouseY}px,0) translate(-50%,-50%)`;

    const isMoving =
      Math.abs(ringX - mouseX) > 0.1 || Math.abs(ringY - mouseY) > 0.1;
    animationFrame =
      isVisible && isMoving ? requestAnimationFrame(drawCursor) : 0;
  }

  function hideCursor() {
    root.classList.remove("has-custom-cursor");
    isVisible = false;
    cursor.classList.remove("is-visible");

    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      const target = event.target;

      const usesNativeCursor =
        event.pointerType !== "mouse" ||
        !(target instanceof Element) ||
        target.closest(
          "dialog[open], input, textarea, select, [contenteditable=true]",
        );

      if (usesNativeCursor) {
        hideCursor();
        return;
      }

      mouseX = event.clientX;
      mouseY = event.clientY;

      if (!isVisible) {
        ringX = mouseX;
        ringY = mouseY;
        isVisible = true;

        root.classList.add("has-custom-cursor");
        cursor.classList.add("is-visible");
        drawCursor();
      }

      if (!animationFrame) animationFrame = requestAnimationFrame(drawCursor);

      // Grössere Ringform über Links und Buttons; Pluszeichen bei Fotografien.
      cursor.classList.toggle(
        "is-interactive",
        Boolean(target.closest("a, button, summary")),
      );
      cursor.classList.toggle(
        "is-zooming",
        Boolean(target.closest(".home-page .photography-tile")),
      );
    },
    { passive: true },
  );

  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) hideCursor();
  });

  window.addEventListener("blur", hideCursor);
  window.addEventListener("pointercancel", hideCursor);

  selectAll(".image-zoom-button").forEach((button) => {
    button.addEventListener("click", hideCursor);
  });
}

// Initialisierung
// ---------------
// Das Script wird mit defer geladen: Die HTML-Struktur ist bereits vorhanden.
initializeNavigation();
initializeProjectView();
initializePhotographyGrid();
initializeTouchFeedback();
initializeLightbox();
initializeCustomCursor();
initializeProjectGalleries();