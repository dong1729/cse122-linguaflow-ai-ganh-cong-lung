// Four SVG illustrations supplied for the landing page. Groups move independently in chapters.css.
const shapes = [
  `<g class="rmx-a-bar1"><rect x="14" y="95" width="44" height="155" fill="#c6ff2e"/></g>
   <g class="rmx-a-bar2"><rect x="58" y="95" width="44" height="155" fill="#2b54ff"/></g>
   <g class="rmx-a-tip">
     <path d="M58 8 102 95H14Z" fill="#ffd36b"/>
     <path d="M58 8 77 46H39Z" fill="#0b1a5c"/>
   </g>
   <g class="rmx-a-fan">
     <path d="M161 151V52a99 99 0 0 1 99 99Z" fill="#0b1a5c"/>
     <path d="M161 151v99a99 99 0 0 1-99-99Z" fill="#2b54ff"/>
     <path d="M161 151h99a99 99 0 0 1-99 99Z" fill="#ff8a6b"/>
     <path d="M161 151h-59a59 59 0 0 1 59-59Z" fill="#ffd36b"/>
     <path d="M161 151v59a59 59 0 0 1-59-59Z" fill="#ffd36b"/>
     <path d="M161 151h59a59 59 0 0 1-59 59Z" fill="#eef1ff"/>
   </g>`,
  `<g class="rmx-a-box">
     <rect x="150" y="150" width="110" height="100" fill="#0b1a5c"/>
     <path d="M150 150h110a55 55 0 0 1-110 0Z" fill="#12a4ff"/>
     <path d="M168 200h74a37 37 0 0 1-74 0Z" fill="#ffd36b"/>
     <rect x="100" y="200" width="50" height="50" fill="#ff8a6b"/>
   </g>
   <g class="rmx-a-pin">
     <path d="M20 128h68v120Z" fill="#ffd36b"/>
     <path d="M156 128H88v120Z" fill="#c6ff2e"/>
     <circle cx="88" cy="84" r="78" fill="#2b54ff"/>
     <circle cx="88" cy="84" r="50" fill="#fff"/>
     <circle cx="88" cy="84" r="18" fill="#2b54ff"/>
   </g>`,
  `<g class="rmx-a-arc">
     <path d="M86 86V8A78 78 0 0 0 8 86Z" fill="#eef1ff"/>
     <path d="M86 86V48A38 38 0 0 0 48 86Z" fill="#ff8a6b"/>
   </g>
   <g class="rmx-a-flip">
     <rect x="100" y="94" width="80" height="78" fill="#ff8a6b"/>
     <path d="M180 172h-80a80 80 0 0 1 80-78Z" fill="#fff"/>
     <path d="M180 94a80 80 0 0 1 80 78h-80Z" fill="#0b1a5c"/>
     <path d="M100 172h80v78a80 80 0 0 1-80-78Z" fill="#12a4ff"/>
     <path d="M180 250v-78h80a80 80 0 0 1-80 78Z" fill="#c6ff2e"/>
     <path d="M180 172h-46a46 46 0 0 1 46-46Z" fill="#0b1a5c"/>
     <path d="M180 172h46a46 46 0 0 1-46 46Z" fill="#eef1ff"/>
     <path d="M180 172v46a46 46 0 0 1-46-46Z" fill="#ffd36b"/>
   </g>
   <g class="rmx-a-dot"><circle cx="74" cy="132" r="20" fill="#ff8a6b"/></g>`,
  `<g class="rmx-a-sun">
     <circle cx="176" cy="160" r="84" fill="#ffd36b"/>
     <path d="M176 160V76a84 84 0 0 1 84 84Z" fill="#ff8a6b"/>
     <path d="M176 160h-84a84 84 0 0 0 84 84Z" fill="#2b54ff"/>
     <circle cx="176" cy="160" r="30" fill="#fff"/>
   </g>
   <g class="rmx-a-plane">
     <path d="M14 70 120 28 92 118 70 88Z" fill="#0b1a5c"/>
     <path d="M70 88 120 28 80 104Z" fill="#12a4ff"/>
   </g>
   <g class="rmx-a-dot"><circle cx="40" cy="190" r="22" fill="#c6ff2e"/></g>`
];

export const stageArt = i =>
  `<svg class="rmx-svg" viewBox="0 0 260 250" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${shapes[i]}</svg>`;
