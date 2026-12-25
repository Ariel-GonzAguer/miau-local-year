export const CAT_FRONT_SVG = `<svg viewBox="0 0 100 84" role="presentation" focusable="false">
  <g class="cat-tail">
    <path d="M73 66 C88 66 94 52 90 38 C88 32 84 29 80 31" fill="none" stroke="#b83820" stroke-width="8" stroke-linecap="round"/>
  </g>
  <ellipse cx="50" cy="78" rx="27" ry="4.5" fill="rgba(0,0,0,.28)"/>
  <path d="M27 50 Q25 70 34 74 L66 74 Q75 70 73 50 Q66 43 50 43 Q34 43 27 50 Z" fill="#d05030"/>
  <ellipse cx="50" cy="57" rx="13" ry="14" fill="#e8a17f" opacity="0.55"/>
  <rect x="34" y="62" width="12" height="15" rx="6" fill="#b83820"/>
  <rect x="54" y="62" width="12" height="15" rx="6" fill="#b83820"/>
  <path d="M32 28 L29 8 L45 19 Z" fill="#d05030" stroke="#d05030" stroke-width="3" stroke-linejoin="round"/>
  <path d="M68 28 L71 8 L55 19 Z" fill="#d05030" stroke="#d05030" stroke-width="3" stroke-linejoin="round"/>
  <path d="M34 25 L32.5 13 L42 19.5 Z" fill="#ec8b70"/>
  <path d="M66 25 L67.5 13 L58 19.5 Z" fill="#ec8b70"/>
  <ellipse cx="50" cy="33" rx="22" ry="18" fill="#d05030"/>
  <ellipse cx="50" cy="40" rx="12" ry="8" fill="#f1c2a3"/>
  <ellipse cx="39" cy="30" rx="6" ry="6.5" fill="#ffffff"/>
  <ellipse cx="61" cy="30" rx="6" ry="6.5" fill="#ffffff"/>
  <circle cx="40" cy="30.5" r="2.6" fill="#4a2418"/>
  <circle cx="60" cy="30.5" r="2.6" fill="#4a2418"/>
  <circle cx="41" cy="29.5" r="0.9" fill="#ffffff"/>
  <circle cx="61" cy="29.5" r="0.9" fill="#ffffff"/>
  <path d="M50 35 L47.5 37.5 L52.5 37.5 Z" fill="#e9766a"/>
  <path d="M50 37.5 Q46 42 41.5 39 M50 37.5 Q54 42 58.5 39" fill="none" stroke="#7c3324" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M34 35 L23 33 M34 39 L24 40 M66 35 L77 33 M66 39 L76 40" stroke="rgba(255,255,255,.72)" stroke-width="1.2" stroke-linecap="round"/>
</svg>`;

export const CAT_SCRIPT = `(function () {
  var lane = document.getElementById("cat-lane");
  var button = document.getElementById("cat-button");
  var bubble = document.getElementById("cat-bubble");
  var audio = document.getElementById("cat-meow");
  if (!lane || !button || !bubble) return;
  var timer;
  button.addEventListener("click", function () {
    lane.classList.add("is-greeting");
    bubble.textContent = "";
    requestAnimationFrame(function () {
      bubble.textContent = "miau";
    });
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = 0.28;
        var playing = audio.play();
        if (playing && typeof playing.catch === "function") playing.catch(function () {});
      } catch (error) {}
    }
    clearTimeout(timer);
    timer = setTimeout(function () {
      lane.classList.remove("is-greeting");
      bubble.textContent = "";
    }, 1900);
  });
})();`;
