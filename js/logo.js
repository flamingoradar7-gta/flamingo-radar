/* Flamingo Radar: fonte única do desenho da marca.
   A logo oficial é a Varredura. Asa-radar e Pino ficam só como registro da proposta.
   Depois de mexer aqui, rode: node 02-ferramentas/02-marca/gerar_marca.js
   Cada função devolve um SVG completo (viewBox 120). Modos: "cor" (fundo escuro),
   "tinta" (uma cor escura) e "creme" (uma cor clara). */
(function () {
  let uid = 0;
  const INK = "#070810", CREAM = "#fff9cb", NIGHT = "#0d0c1a";

  function tones(mode, id) {
    if (mode === "tinta") return { fl: INK, leg: INK, beak: INK, tip: INK, line: INK, mono: true };
    if (mode === "creme") return { fl: CREAM, leg: CREAM, beak: CREAM, tip: CREAM, line: CREAM, mono: true };
    return { fl: `url(#fl${id})`, leg: "#ffad36", beak: CREAM, tip: "#ffad36", eye: NIGHT, line: "#ccc2f5", mono: false };
  }

  const grad = (id) =>
    `<linearGradient id="fl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9cb"/><stop offset=".42" stop-color="#ffb2c6"/><stop offset="1" stop-color="#ff6b9d"/></linearGradient>`;

  /* O flamingo: corpo em gota, pescoço em S, bico curvo, uma perna dobrada. */
  function bird(t, bodyAttr) {
    return `
      <path d="M66 82V110M66 110H57M73 81l9 13-13 4" fill="none" stroke="${t.leg}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M50 70C34 66 30 50 40 40c7-7 9-14 4-21" fill="none" stroke="${t.fl}" stroke-width="8" stroke-linecap="round"/>
      <path d="M44 68c0-12 14-17 26-15s22 5 29-3c1 16-9 33-29 33-15 0-26-4-26-15z" fill="${t.fl}" ${bodyAttr || ""}/>
      <circle cx="44" cy="17" r="7" fill="${t.fl}"/>
      <path d="M49 11.500l14 5.500c-1 6-4 10-8 12l-8-7z" fill="${t.beak}"/>
      ${t.mono ? "" : `<path d="M57 14.600l6 2.400c-1 6-4 10-8 12l-1.500-6.500z" fill="${t.tip}"/><circle cx="44.500" cy="15.500" r="1.300" fill="${t.eye}"/>`}`;
  }

  const open = (label) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="${label}">`;

  /* Rota 1, Varredura (LOGO OFICIAL): o flamingo no centro de uma tela de radar.
     opts.mini: versão para 32 px ou menos, sem as linhas finas e com o flamingo maior. */
  function varredura(mode = "cor", opts = {}) {
    const id = ++uid, t = tones(mode, id), mini = !!opts.mini;
    const rimW = mini ? 7 : 4, rimR = mini ? 56.500 : 55;
    const sweep = "M60 60V5A55 55 0 0 1 107.600 32.500z";
    const disc = t.mono
      ? `<circle cx="60" cy="60" r="${rimR}" fill="none" stroke="${t.line}" stroke-width="${rimW}"/>
         ${mini ? "" : `<circle cx="60" cy="60" r="38" fill="none" stroke="${t.line}" stroke-width="1.500" opacity=".45"/>`}
         <path d="${sweep}" fill="${t.line}" opacity=".18"/>`
      : `<circle cx="60" cy="60" r="${mini ? 59 : 57}" fill="url(#bg${id})"/>
         <path d="${sweep}" fill="url(#sw${id})"/>
         ${mini ? "" : `<g fill="none" stroke="#ccc2f5" stroke-width="1.200" opacity=".3"><circle cx="60" cy="60" r="38"/><circle cx="60" cy="60" r="20"/><path d="M60 5v110M5 60h110"/></g>`}
         <circle cx="60" cy="60" r="${rimR}" fill="none" stroke="url(#rim${id})" stroke-width="${rimW}"/>
         ${mini ? `<circle cx="93" cy="40" r="5" fill="#ffad36"/>` : `<circle cx="92" cy="40" r="3.200" fill="#ffad36"/><circle cx="24" cy="78" r="2.400" fill="#ffad36" opacity=".8"/>`}`;
    return `${open("Flamingo Radar")}<defs>${grad(id)}
      <radialGradient id="bg${id}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#2f2e52"/><stop offset="1" stop-color="#0d0c1a"/></radialGradient>
      <linearGradient id="sw${id}" x1=".1" y1="1" x2=".9" y2="0"><stop offset="0" stop-color="#ff6b9d" stop-opacity="0"/><stop offset="1" stop-color="#ffb2c6" stop-opacity=".55"/></linearGradient>
      <linearGradient id="rim${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7c5cc4"/><stop offset=".5" stop-color="#ffb2c6"/><stop offset="1" stop-color="#ffad36"/></linearGradient></defs>
      ${disc}<g transform="translate(58 62) scale(${mini ? ".8" : ".74"}) translate(-65 -61)">${bird(t)}</g></svg>`;
  }

  /* Pino da categoria Flamingos, no formato dos pinos do mapa (56 x 64). */
  function pinoMapa() {
    const t = { fl: "#14121f", leg: "#14121f", beak: "#14121f", mono: true };
    const b = bird(t).replace('stroke-width="3.6"', 'stroke-width="6.5"').replace('stroke-width="8"', 'stroke-width="10"');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 64" width="56" height="64"><path d="M14 4h28a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-7.500L28 60.500 21.500 50H14A10 10 0 0 1 4 40V14A10 10 0 0 1 14 4z" fill="#ff6b9d" stroke="#14121f" stroke-width="3" stroke-linejoin="round"/><g transform="translate(28 27) scale(.37) translate(-63 -60)">${b}</g></svg>`;
  }

  /* Rota 2, Asa-radar: a asa do flamingo é feita de ondas de radar. */
  function asa(mode = "cor") {
    const id = ++uid, t = tones(mode, id);
    const mask = `<mask id="wing${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="120" fill="#fff"/>
      <g fill="none" stroke="#000" stroke-width="3.400" stroke-linecap="round"><path d="M60 67a9 9 0 0 1 9 9"/><path d="M60 59a17 17 0 0 1 17 17"/><path d="M68 53.800a25 25 0 0 1 17 22.200"/></g>
      <circle cx="60" cy="76" r="2.600" fill="#000"/></mask>`;
    return `${open("Flamingo Radar")}<defs>${grad(id)}${mask}</defs>
      <g transform="translate(-5 -1)">${bird(t, `mask="url(#wing${id})"`)}</g></svg>`;
  }

  /* Rota 3, Pino: o pino do mapa com o radar dentro e o flamingo espiando. */
  function pino(mode = "cor") {
    const id = ++uid, t = tones(mode, id);
    const shape = "M60 114C46 94 20 78 20 50a40 40 0 1 1 80 0c0 28-26 44-40 64z";
    const inner = t.mono ? (mode === "tinta" ? CREAM : INK) : null;
    const s = t.mono ? { fl: inner, beak: inner, line: inner } : { fl: `url(#fl${id})`, beak: CREAM, line: "#ccc2f5" };
    return `${open("Flamingo Radar")}<defs>${grad(id)}
      <radialGradient id="bg${id}" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#2f2e52"/><stop offset="1" stop-color="#0d0c1a"/></radialGradient>
      <clipPath id="cp${id}"><circle cx="60" cy="50" r="31"/></clipPath></defs>
      <path d="${shape}" fill="${t.fl}"/>
      ${t.mono ? "" : `<circle cx="60" cy="50" r="31" fill="url(#bg${id})"/>`}
      <g clip-path="url(#cp${id})">
        ${t.mono ? "" : `<path d="M60 50V19A31 31 0 0 1 86.800 34.500z" fill="#ffb2c6" opacity=".28"/>`}
        <g fill="none" stroke="${s.line}" stroke-width="1.300" opacity="${t.mono ? ".5" : ".32"}"><circle cx="60" cy="50" r="20"/><circle cx="60" cy="50" r="10"/></g>
        <path d="M64 84C46 76 44 60 54 51c6-5.500 7-12 2-18" fill="none" stroke="${s.fl}" stroke-width="7.500" stroke-linecap="round"/>
        <circle cx="56" cy="31" r="6.800" fill="${s.fl}"/>
        <path d="M61 26l13 5c-1 5.500-3.500 9-7.500 11l-7.500-6.500z" fill="${s.beak}"/>
        ${t.mono ? "" : `<path d="M68.500 28.900l5.500 2.100c-1 5.500-3.500 9-7.500 11l-1.300-6z" fill="#ffad36"/><circle cx="56.500" cy="29.600" r="1.200" fill="${NIGHT}"/><circle cx="80" cy="44" r="2.400" fill="#ffad36"/>`}
      </g></svg>`;
  }

  const api = { varredura, asa, pino, pinoMapa };
  if (typeof window !== "undefined") window.FRLogo = api;
  if (typeof module !== "undefined") module.exports = api;
})();
