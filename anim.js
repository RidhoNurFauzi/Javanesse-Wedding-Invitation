/* Gerbang gunungan (SVG) + air terjun mengalir (canvas). Tanpa library. */
(function () {
  "use strict";

  const BATIK = "assets/images/gunungan_wayang.jpeg";

  function buildGate() {
    const stage = document.getElementById("gunungan-stage");
    if (!stage) return;

    // Siluet gunungan, pusat di (200, 390)
    const shape =
      "M200 190 C222 240 262 275 292 330 C316 374 318 420 306 455 " +
      "C296 486 300 530 318 575 L82 575 C100 530 104 486 94 455 " +
      "C82 420 84 374 108 330 C138 275 178 240 200 190 Z";

    const around = (s) => `translate(200 390) scale(${s}) translate(-200 -390)`;

    // Tiga lapis kertas bertingkat, dari luar ke dalam
    const rings = [["#f3eee3", 1.34, 1.22], ["#faf7f0", 1.22, 1.11], ["#ece6d8", 1.11, 1]]
      .map(([color, outer, inner]) =>
        `<g class="gate-ring"><path fill="${color}" fill-rule="evenodd"
          d="${scalePath(shape, outer)} ${scalePath(shape, inner)}"/></g>`)
      .join("");

    const door = (side, x) => `
      <g class="gate-door ${side}">
        <g clip-path="url(#half-${side})">
          <rect x="70" y="180" width="260" height="410" fill="#3d5a7c"/>
          <image href="${BATIK}" x="45" y="160" width="310" height="440"
                 preserveAspectRatio="xMidYMid slice"/>
          <path d="${shape}" transform="${around(0.93)}" fill="none" stroke="#c8b48a" stroke-width="3"/>
        </g>
        <path d="M${x} 190 V575" stroke="#c8b48a" stroke-width="2"/>
      </g>`;

    stage.insertAdjacentHTML("afterbegin", `
      <svg class="gate-svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <defs>
          <clipPath id="hole"><path d="${shape}"/></clipPath>
          <clipPath id="half-left"><path d="${shape}" clip-path="url(#left-side)"/></clipPath>
          <clipPath id="half-right"><path d="${shape}" clip-path="url(#right-side)"/></clipPath>
          <clipPath id="left-side"><rect x="0" y="0" width="200" height="800"/></clipPath>
          <clipPath id="right-side"><rect x="200" y="0" width="200" height="800"/></clipPath>
        </defs>
        <g class="gate-zoom">
          <path fill="#f5f1e8" fill-rule="evenodd"
                d="M-600 -600 H1000 V1400 H-600 Z ${scalePath(shape, 1.34)}"/>
          <g clip-path="url(#hole)">${door("left", 199)}${door("right", 201)}</g>
          ${rings}
        </g>
      </svg>`);
  }

  // Perbesar koordinat path terhadap pusat (200, 390)
  function scalePath(d, s) {
    let isX = true;
    return d.replace(/-?\d+(\.\d+)?/g, (n) => {
      const c = isX ? 200 : 390;
      isX = !isX;
      return (c + (Number(n) - c) * s).toFixed(1);
    });
  }

  function animateWater() {
    const img = document.querySelector(".waterfall-asset");
    if (!img) return;

    const start = () => {
      const canvas = document.createElement("canvas");
      canvas.className = "waterfall-canvas";
      img.after(canvas);
      const ctx = canvas.getContext("2d");
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      let W, H, k, ox, oy, visible = true;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = canvas.width = Math.round(canvas.offsetWidth * dpr);
        H = canvas.height = Math.round(canvas.offsetHeight * dpr);
        k = Math.max(W / iw, H / ih); // sama seperti object-fit: cover
        ox = (W - iw * k) / 2;
        oy = (H - ih * k) / 2;
      };

      // Posisi air pada lukisan, sebagai pecahan lebar/tinggi gambar
      const X = (f) => ox + f * iw * k;
      const Y = (f) => oy + f * ih * k;

      const drops = Array.from({ length: 70 }, () => ({
        x: 0.455 + Math.random() * 0.115,
        phase: Math.random(),
        speed: 0.45 + Math.random() * 0.45,
        len: 0.012 + Math.random() * 0.022,
      }));

      const frame = (ms) => {
        requestAnimationFrame(frame);
        if (!visible || !document.body.classList.contains("is-revealed")) return;
        const t = ms / 1000;

        ctx.drawImage(img, ox, oy, iw * k, ih * k);

        // Riak danau: irisan horizontal digeser mengikuti gelombang
        const top = 0.57, bottom = 0.75, step = 0.003;
        for (let f = top; f < bottom; f += step) {
          const fade = Math.sin(((f - top) / (bottom - top)) * Math.PI);
          const dx = Math.sin(f * 420 - t * 2.6) * 3.2 * k * fade;
          ctx.drawImage(img, iw * 0.1, ih * f, iw * 0.8, ih * step + 1,
            X(0.1) + dx, Y(f), iw * 0.8 * k, ih * step * k + 1.5);
        }

        // Air jatuh
        ctx.lineCap = "round";
        ctx.lineWidth = 2.2 * k;
        drops.forEach((d) => {
          const p = (d.phase + t * d.speed) % 1;
          const y = 0.4 + p * 0.11;
          ctx.strokeStyle = `rgba(255,255,255,${0.85 * Math.sin(p * Math.PI)})`;
          ctx.beginPath();
          ctx.moveTo(X(d.x), Y(y));
          ctx.lineTo(X(d.x), Y(y + d.len));
          ctx.stroke();
        });
      };

      resize();
      window.addEventListener("resize", resize);
      new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
      img.style.visibility = "hidden";
      requestAnimationFrame(frame);
    };

    if (img.complete && img.naturalWidth) start();
    else img.addEventListener("load", start, { once: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    buildGate();
    animateWater();
  });
})();