<script>
  // A repeatable cut-paper forest, with smaller trees near the pass.
  function trees(start, count, y, slope, size) {
    return Array.from({ length: count }, (_, i) => {
      const x = i * 8 + Math.sin(i * 73) * 4;
      return (
        "translate(" +
        (start + x) +
        " " +
        (y + slope * x + Math.sin(i * 3) * 6) +
        ") scale(" +
        size * (0.45 + (1 + Math.sin(i * 38)) * 0.4) +
        ")"
      );
    });
  }
</script>

<svg
  viewBox="0 0 1000 410"
  role="img"
  aria-label="Illustration of sunset over clouds and pine-covered mountain ridges"
>
  <defs>
    <linearGradient id="dusk" x2="0" y2="1"
      ><stop stop-color="#677db0" /><stop
        offset=".31"
        stop-color="#ed9895"
      /><stop offset=".62" stop-color="#ffd69c" /></linearGradient
    >
    <linearGradient id="ridge" x2=".2" y2="1"
      ><stop stop-color="#764779" /><stop
        offset="1"
        stop-color="#ef8994"
      /></linearGradient
    >
    <filter id="grain"
      ><feTurbulence
        type="fractalNoise"
        baseFrequency=".65"
        numOctaves="3"
        stitchTiles="stitch"
      /></filter
    >
    <path
      id="fir"
      d="M0 -96l-6 22 3 -1 -9 19 6 -2 -12 24 7 -4 -13 24 7 -3 -11 20 25 -3v12h6V0l24 3 -11 -21 8 4 -14 -24 8 4 -12 -24 6 2 -9 -19 3 1Z"
    />
  </defs>
  <rect width="1000" height="410" fill="url(#dusk)" />
  <circle cx="631" cy="152" r="63" fill="#ffebbc" opacity=".18" />
  <circle cx="631" cy="152" r="46" fill="#fff1c4" />
  <path
    fill="#ffcdac"
    opacity=".72"
    d="M0 65l90 7 31 6 71 3 -40 3 104 8 -151 -1L0 85ZM690 112l122 -9 46 -11 142 -8v14l-107 -1 -39 10ZM209 122l210 5 -125 4Z"
  />
  <path
    fill="#d47989"
    d="M0 209l137 -51 94 20 82 -35 47 20 28 -7 98 41 66 -25 37 15 45 -11 21 6 140 -54 205 56v189H0Z"
  />
  <path
    fill="url(#ridge)"
    d="M0 162l93 -18 58 22 38 -6 39 26 31 -3 90 44 85 -31 59 17 33 -11 87 34 56 -38 32 3 86 -55 26 7 85 -47 102 28v259H0Z"
  />
  <path
    fill="#ffbaa0"
    d="M671 198l116 -52 -31 27 -14 -1 -15 15 -10 -3ZM813 153l85 -47 -30 32 -5 -6 -7 10 -7 -2Z"
  />
  <path
    fill="#584975"
    d="M0 116l97 43 37 4 45 26 48 7 90 47 56 7 77 30 98 -20 62 3 87 -24 59 -36 35 4 114 -51 95 -13v250H0Z"
  />
  <path
    fill="#f7ac9f"
    d="M126 244q132 -13 217 7t157 1q53 -19 99 -9t108 -13q30 -8 157 9l-70 116H174Z"
  />
  <path
    fill="#ffd1aa"
    d="M225 245q65 -15 114 4t119 3q-35 21 -105 6ZM471 254q53 -21 93 -9t95 -3q-45 23 -96 14t-92 -2ZM573 276l145 -18 -48 14Z"
  />
  <path
    fill="#33365b"
    d="M0 174l89 38 92 15 149 76 180 63 65 -38 176 -60 121 -63 128 -46v251H0Z"
  />
  <g fill="#33365b"
    >{#each trees(0, 48, 169, 0.41, 0.39) as t}<use
        href="#fir"
        transform={t}
      />{/each}{#each trees(635, 49, 316, -0.4, 0.41) as t}<use
        href="#fir"
        transform={t}
      />{/each}</g
  >
  <path
    fill="#151f38"
    d="M0 235l99 24 95 44 120 36 148 71H0ZM1000 243l-187 47 -86 48 -173 72h446Z"
  />
  <g fill="#151f38"
    >{#each trees(-10, 59, 235, 0.395, 0.84) as t}<use
        href="#fir"
        transform={t}
      />{/each}{#each trees(545, 60, 425, -0.42, 0.84) as t}<use
        href="#fir"
        transform={t}
      />{/each}
    <use href="#fir" transform="translate(66 324) scale(2.85)" /><use
      href="#fir"
      transform="translate(129 310) scale(1.65)"
    /><use href="#fir" transform="translate(911 293) scale(1.79)" /><use
      href="#fir"
      transform="translate(983 296) scale(2.65)"
    />
  </g>
  <g fill="none" stroke="#3a3253" stroke-width="3"
    ><path
      d="M389 93q10 -2 15 6 3 -8 14 -9M431 76q6 0 9 5 4 -6 10 -6M445 107q8 -2 12 5 2 -6 10 -7"
    /></g
  >
  <rect width="1000" height="410" filter="url(#grain)" opacity=".115" />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    border-radius: 14px;
  }
</style>
