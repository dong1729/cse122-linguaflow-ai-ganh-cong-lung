import { esc } from "../ui.js";

// Keep the frame in place if a local illustration is missing.
if (typeof document !== "undefined") {
  document.addEventListener("error", (event) => {
    if (event.target.matches?.(".learning-art img")) {
      event.target.classList.add("is-unavailable");
    }
  }, true);
}

const topicArt = {
  101: "daily",
  102: "campus",
  103: "workplace",
  104: "technology",
  105: "sustainability",
  106: "critical-thinking",
};

export function learningArt(path, { width, height, alt = "", eager = false }) {
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<span class="learning-art" style="aspect-ratio:${width}/${height}">
    <img src="${esc(new URL(`../../assets/images/${path}`, import.meta.url).href)}"
      width="${width}" height="${height}" alt="${esc(alt)}" ${load} decoding="async">
  </span>`;
}

export function topicCover(topicId) {
  const name = topicArt[Number(topicId)];
  return name ? learningArt(`topics/penci-${name}.jpg`, { width: 640, height: 360 }) : "";
}

export function skillArt(skill, options = {}) {
  return learningArt(`features/penci-${skill}.jpg`, { width: 480, height: 480, ...options });
}

export function skillBanner({ skill, label, title, description, detail = "", section = false }) {
  const tile={flashcards:0,quiz:2,writing:3,pronunciation:1,reading:0,grammar:3}[skill];
  return `<section class="skill-banner skill-banner-${esc(skill)}" aria-labelledby="skill-title">
    <div>
      <p class="eyebrow">${esc(label)}</p>
      <h1 id="skill-title"${section ? ' aria-level="2"' : ""}>${esc(title)}</h1>
      <p>${esc(description)}</p>
      ${detail ? `<span class="badge gray">${esc(detail)}</span>` : ""}
    </div>
    ${tile===undefined ? skillArt(skill, { eager: true }) : `<div class="skill-sculpt" aria-hidden="true"><i class="clay-icon clay-${tile}"></i></div>`}
  </section>`;
}
