const app = document.getElementById("app");
const tip = document.getElementById("tip");
const ASSETS = { btc: { name: "Bitcoin", key: "btc_flow" }, eth: { name: "Ethereum", key: "eth_flow" } };
const PERIODS = [[7, "7 days"], [30, "30 days"], [90, "90 days"], [365, "1 year"]];
const PATHS = { "/bitcoin-etf": "btc", "/ethereum-etf": "eth" };

let data = null;
let days = 30;

const money = (v) => {
  const a = Math.abs(v);
  return a >= 1e9 ? `$${(a / 1e9).toFixed(2)}B` : `$${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
};
const signed = (v) => (v < 0 ? "\u2212" : v > 0 ? "+" : "") + money(v);
const parse = (d) => new Date(`${d}T00:00:00Z`);
const day = (d, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  parse(d).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
const sum = (rows, key) => rows.reduce((t, r) => t + r[key], 0);
const current = () => PATHS[location.pathname.replace(/\/$/, "")] || "both";
const shown = () => (current() === "both" ? ["btc", "eth"] : [current()]);

function showTip(html, x, y) {
  tip.innerHTML = html;
  tip.hidden = false;
  const b = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(x + 12, innerWidth - b.width - 8))}px`;
  tip.style.top = `${y - b.height - 12 < 8 ? y + 16 : y - b.height - 12}px`;
}
const hideTip = () => (tip.hidden = true);

// Rows from the last n calendar days, counted back from the last trading day
function last(n) {
  const end = parse(data.as_of).getTime();
  return data.chart_data.filter((r) => parse(r.date).getTime() > end - n * 864e5);
}

function hover(el, selector, html) {
  el.querySelectorAll(selector).forEach((m) => {
    m.addEventListener("pointerenter", () => {
      const b = m.getBoundingClientRect();
      showTip(html(m), b.left + b.width / 2, b.top);
    });
    m.addEventListener("pointerleave", hideTip);
  });
}

// One column per week, one row per weekday
function drawYear(el, key) {
  const rows = data.chart_data;
  const monday = (t) => t - ((new Date(t).getUTCDay() + 6) % 7) * 864e5;
  const first = monday(parse(rows[0].date).getTime());
  const weeks = (monday(parse(data.as_of).getTime()) - first) / (7 * 864e5) + 1;
  const W = Math.max(el.clientWidth, 760);
  const left = 34;
  const step = (W - left) / weeks;
  const size = step - 2;
  // Scale to the 95th percentile so one record day does not wash out the rest
  const sizes = rows.map((r) => Math.abs(r[key])).sort((a, b) => a - b);
  const cap = sizes[Math.floor(sizes.length * 0.95)];
  let month = -1;
  let labels = "";
  const cells = rows
    .map((r) => {
      const t = parse(r.date).getTime();
      const col = (monday(t) - first) / (7 * 864e5);
      const row = (new Date(t).getUTCDay() + 6) % 7;
      const m = new Date(t).getUTCMonth();
      if (m !== month) {
        if (month !== -1 || new Date(t).getUTCDate() < 15) labels += `<text x="${left + col * step}" y="11">${day(r.date, { month: "short" })}</text>`;
        month = m;
      }
      const share = Math.round(Math.sqrt(Math.min(1, Math.abs(r[key]) / cap)) * 100);
      return `<rect class="cell" data-d="${r.date}" data-v="${r[key]}" x="${left + col * step}" y="${20 + row * step}" width="${size}" height="${size}" rx="2" style="fill:color-mix(in oklab, var(--${r[key] < 0 ? "out" : "in"}) ${share}%, var(--line))"/>`;
    })
    .join("");
  el.innerHTML = `<svg height="${20 + 5 * step}" viewBox="0 0 ${W} ${20 + 5 * step}" role="img" aria-label="Daily flow for each trading day of the past year">
    ${labels}${["Mon", "Wed", "Fri"].map((d, i) => `<text x="0" y="${20 + i * 2 * step + size / 2 + 4}">${d}</text>`).join("")}${cells}</svg>`;
  el.scrollLeft = el.scrollWidth;
  hover(el, ".cell", (m) => `<b>${signed(+m.dataset.v)}</b><br>${day(m.dataset.d)}`);
}

function niceStep(range) {
  const raw = range / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.85);
}

function drawBars(el, rows, key, lo, hi) {
  const W = el.clientWidth;
  const H = 230;
  const left = 58;
  const y = (v) => 8 + ((hi - v) / (hi - lo)) * (H - 34);
  const slot = (W - left) / rows.length;
  const w = Math.min(24, Math.max(1, slot - 2));
  const step = niceStep(hi - lo);
  const ticks = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
  const n = Math.min(rows.length, W < 600 ? 3 : 6);
  const labels = Array.from({ length: n }, (_, k) => Math.round((k * (rows.length - 1)) / Math.max(1, n - 1)));
  const bar = (r, i) => {
    const v = r[key];
    const h = Math.abs(y(v) - y(0));
    const x = left + i * slot + (slot - w) / 2;
    const c = Math.min(4, w / 2, h);
    const tip = y(v);
    const s = v < 0 ? -1 : 1;
    return `<path fill="var(--${v < 0 ? "out" : "in"})" d="M${x} ${y(0)}V${tip + s * c}Q${x} ${tip} ${x + c} ${tip}H${x + w - c}Q${x + w} ${tip} ${x + w} ${tip + s * c}V${y(0)}Z"/>
      <rect class="hit" data-i="${i}" x="${left + i * slot}" y="0" width="${slot}" height="${H - 24}" fill="transparent"/>`;
  };
  el.innerHTML = `<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily flows">
    ${ticks.map((t) => `<line x1="${left}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--${Math.abs(t) < 1 ? "soft" : "line"})"/><text x="${left - 10}" y="${y(t) + 4}" text-anchor="end">${Math.abs(t) < 1 ? "0" : (t < 0 ? "\u2212" : "") + (Math.abs(t) >= 1e9 ? `$${Math.abs(t) / 1e9}B` : `$${Math.abs(t) / 1e6}M`)}</text>`).join("")}
    ${rows.map(bar).join("")}
    ${labels.map((i) => `<text x="${left + (i + 0.5) * slot}" y="${H - 3}" text-anchor="${i === rows.length - 1 && rows.length > 10 ? "end" : "middle"}">${day(rows[i].date, { day: "numeric", month: "short" })}</text>`).join("")}
  </svg>`;
  hover(el, ".hit", (m) => {
    const r = rows[m.dataset.i];
    return `<b>${signed(r[key])}</b><br>${day(r.date)}`;
  });
}

function streak(key) {
  const rows = [...data.chart_data].reverse();
  const dir = Math.sign(rows[0][key]);
  const end = rows.findIndex((r) => Math.sign(r[key]) !== dir);
  return { n: end === -1 ? rows.length : end, dir };
}

function records(keys, dir) {
  return data.chart_data
    .flatMap((r) => keys.map((k) => ({ date: r.date, name: ASSETS[k].name, v: r[ASSETS[k].key] })))
    .sort((a, b) => dir * (b.v - a.v))
    .slice(0, 5)
    .map((r) => `<tr><td>${day(r.date)}</td><td>${r.name}</td><td>${signed(r.v)}</td></tr>`)
    .join("");
}

function render() {
  const keys = shown();
  const rows = last(days);
  const total = keys.reduce((t, k) => t + sum(rows, ASSETS[k].key), 0);
  const names = keys.map((k) => ASSETS[k].name).join(" and ");
  const label = PERIODS.find(([d]) => d === days)[1].replace("1 year", "year");

  document.title = `${keys.length > 1 ? "Crypto" : names} ETF Flows`;
  document.querySelectorAll("nav a").forEach((a) =>
    a.dataset.asset === current() ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")
  );

  const detail = keys.map((k) => {
    const { n, dir } = streak(ASSETS[k].key);
    const run = dir === 0 ? "flat on the latest day" : n === 1 ? `with money ${dir < 0 ? "leaving" : "coming in"} on the latest day` : `with money ${dir < 0 ? "leaving" : "coming in"} ${n} days in a row`;
    return `${ASSETS[k].name}: <b>${signed(sum(rows, ASSETS[k].key))}</b>, ${run}.`;
  });

  app.innerHTML = `
    <h1>${money(total)} ${total < 0 ? "left" : "went into"} ${names} ETFs in the last ${label}</h1>
    <p class="lede">${detail.join(" ")} Figures run to ${day(data.as_of)}.</p>

    <section>
      <div class="head"><div><h2>Day by day</h2><p>Net flow into US spot funds each trading day.${keys.length > 1 ? " Both charts share one scale." : ""}</p></div>
        <div class="periods" role="group" aria-label="Period">${PERIODS.map(([d, t]) => `<button data-days="${d}" aria-pressed="${d === days}">${t}</button>`).join("")}</div></div>
      <div class="panels">${keys.map((k) => `<div><h3>${ASSETS[k].name}</h3><div data-bars="${k}"></div></div>`).join("")}</div>
    </section>

    <section>
      <h2>The past year at a glance</h2>
      ${keys.map((k) => `<div class="year"><div class="year-top"><h3>${ASSETS[k].name}</h3><span>${signed(sum(data.chart_data, ASSETS[k].key))} over the year</span></div><div class="scroll" data-year="${k}"></div></div>`).join("")}
      <div class="key"><span>Money out</span><i></i><span>Money in</span></div>
    </section>

    <section class="records">
      <div><h2>Biggest days in</h2><table>${records(keys, 1)}</table></div>
      <div><h2>Biggest days out</h2><table>${records(keys, -1)}</table></div>
    </section>

    <p class="source">Source: ${data.source === "Coinmico" ? "Coinmico, with history from " : ""}<a href="https://farside.co.uk" rel="noopener">Farside Investors</a>. Net flow is new money in minus money taken out, added up across all US spot funds.</p>`;

  const all = keys.flatMap((k) => rows.map((r) => r[ASSETS[k].key]));
  const pad = (Math.max(0, ...all) - Math.min(0, ...all)) * 0.04;
  const lo = Math.min(0, ...all) - pad;
  const hi = Math.max(0, ...all) + pad;
  keys.forEach((k) => {
    drawBars(app.querySelector(`[data-bars=${k}]`), rows, ASSETS[k].key, lo, hi);
    drawYear(app.querySelector(`[data-year=${k}]`), ASSETS[k].key);
  });
  app.querySelectorAll("[data-days]").forEach((b) => {
    b.onclick = () => {
      days = Number(b.dataset.days);
      render();
      app.querySelector(`[data-days="${days}"]`).focus({ preventScroll: true });
    };
  });
}

document.querySelectorAll("nav a, .brand").forEach((a) =>
  a.addEventListener("click", (e) => {
    if (!data || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    render();
  })
);
addEventListener("popstate", () => data && render());

let width = innerWidth;
addEventListener("resize", () => {
  if (!data || innerWidth === width) return;
  width = innerWidth;
  render();
});

fetch("/api/etf/combined?days=365")
  .then((r) => r.json())
  .then((d) => {
    if (!d.success) throw new Error("No data");
    data = d;
    render();
  })
  .catch((err) => {
    console.error(err);
    app.innerHTML = '<p class="status">Flows did not load. Refresh the page to try again.</p>';
  });
