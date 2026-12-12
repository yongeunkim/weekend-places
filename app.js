// 크리스마스, 어디 가야하지? — 서버 없이 data/places.json 을 읽어,
// 고른 지역의 갈 만한 곳을 카드와 지도로 보여 줍니다.
(function () {
  const ALL = "전체";
  const state = { data: null, region: ALL, selected: null, indoorOnly: false };
  const markers = new Map(); // 장소 이름 → 지도 표시

  const $regions = document.getElementById("regions");
  const $cards = document.getElementById("cards");
  const $status = document.getElementById("status");
  const $pick = document.getElementById("pick");
  const $indoor = document.getElementById("indoor");
  const $empty = document.getElementById("empty");

  function loadData() {
    // 웹에 올리면 data/places.json 을 바로 읽습니다.
    // 파일을 더블클릭해 열면(file://) 브라우저가 JSON 읽기를 막으므로,
    // 같은 내용을 담은 data/places.js 를 대신 씁니다.
    return fetch("data/places.json")
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .catch(function (err) {
        if (window.PLACES_DATA) return window.PLACES_DATA;
        throw err;
      });
  }

  // ---------- 지도 ----------
  const map = window.L
    ? L.map("map", { scrollWheelZoom: false }).setView([37.56, 126.99], 11)
    : null;
  if (map) {
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
  } else {
    document.getElementById("map").textContent = "지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
  }

  function pinIcon(num, active) {
    return L.divIcon({
      className: "",
      html: '<span class="pin' + (active ? " pin-active" : "") + '"><b>' + num + "</b></span>",
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  }

  function renderMap(list) {
    if (!map) return;
    markers.forEach(function (m) { m.remove(); });
    markers.clear();
    list.forEach(function (p, i) {
      const m = L.marker([p.lat, p.lng], { icon: pinIcon(i + 1, false), title: p.name })
        .addTo(map)
        .bindTooltip(p.name, { direction: "top", offset: [0, -14] });
      m.on("click", function () { select(p, true); });
      markers.set(p.name, m);
    });
    if (list.length === 1) map.setView([list[0].lat, list[0].lng], 14);
    else if (list.length > 1) map.fitBounds(list.map(function (p) { return [p.lat, p.lng]; }), { padding: [40, 40], maxZoom: 14 });
  }

  // ---------- 화면 ----------
  // '☔ 실내만' 을 켜면 indoor 가 true 인 장소만 남깁니다.
  function pool() {
    if (!state.indoorOnly) return state.data.places;
    return state.data.places.filter(function (p) { return p.indoor === true; });
  }

  function visible() {
    if (state.region === ALL) return pool();
    return pool().filter(function (p) { return p.region === state.region; });
  }

  function renderRegions() {
    $regions.replaceChildren();
    [ALL].concat(state.data.regions).forEach(function (r) {
      const count = r === ALL
        ? pool().length
        : pool().filter(function (p) { return p.region === r; }).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.innerHTML = '<span></span><em></em>';
      b.querySelector("span").textContent = r;
      b.querySelector("em").textContent = count;
      b.setAttribute("aria-pressed", String(r === state.region));
      b.addEventListener("click", function () {
        state.region = r;
        state.selected = null;
        render();
      });
      $regions.appendChild(b);
    });
  }

  // 사진이 안 열리면(주소가 바뀌었거나 인터넷이 끊겼을 때) 대신 보여 줄 그림
  const PLACEHOLDER = "images/placeholder.svg";

  function photo(p) {
    const fig = document.createElement("figure");
    fig.className = "card-photo";
    const img = document.createElement("img");
    img.src = p.image || PLACEHOLDER;
    img.alt = p.name + " 사진";
    img.loading = "lazy";      // 화면에 가까워질 때만 불러와요
    img.decoding = "async";
    img.width = 640;
    img.height = 360;
    img.addEventListener("error", function () {
      if (img.getAttribute("src") === PLACEHOLDER) return; // 임시 그림마저 실패하면 그만
      img.src = PLACEHOLDER;
      img.alt = p.name + " (사진을 불러오지 못했어요)";
      fig.classList.add("is-fallback");
    });
    fig.appendChild(img);
    if (p.imageCredit) {
      const credit = document.createElement(p.imagePage ? "a" : "figcaption");
      credit.className = "card-credit";
      credit.textContent = p.imageCredit;
      if (p.imagePage) {
        credit.href = p.imagePage;
        credit.target = "_blank";
        credit.rel = "noopener";
        credit.addEventListener("click", function (e) { e.stopPropagation(); });
      }
      fig.appendChild(credit);
    }
    return fig;
  }

  function card(p, i) {
    const el = document.createElement("article");
    el.className = "card";
    el.tabIndex = 0;
    el.dataset.name = p.name;
    el.innerHTML =
      '<div class="card-head"><span class="card-num"></span><span class="card-kind"></span><span class="card-region"></span></div>' +
      '<h3></h3><p></p>' +
      '<a class="card-source" target="_blank" rel="noopener">참고한 자료 보기 ↗</a>';
    el.prepend(photo(p));
    el.querySelector(".card-num").textContent = i + 1;
    el.querySelector(".card-kind").textContent = p.kind;
    el.querySelector(".card-region").textContent = p.region;
    el.querySelector("h3").textContent = p.name;
    el.querySelector("p").textContent = p.desc;
    const a = el.querySelector(".card-source");
    a.href = p.source;
    a.addEventListener("click", function (e) { e.stopPropagation(); });
    el.addEventListener("click", function () { select(p, false); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(p, false); }
    });
    return el;
  }

  function select(p, fromMap) {
    state.selected = p.name;
    const list = visible();
    $cards.querySelectorAll(".card").forEach(function (el) {
      el.classList.toggle("selected", el.dataset.name === p.name);
    });
    if (map) {
      list.forEach(function (q, i) {
        const m = markers.get(q.name);
        if (m) {
          m.setIcon(pinIcon(i + 1, q.name === p.name));
          m.setZIndexOffset(q.name === p.name ? 1000 : 0);
        }
      });
      const m = markers.get(p.name);
      if (m) { map.panTo([p.lat, p.lng]); m.openTooltip(); }
    }
    const el = $cards.querySelector('.card[data-name="' + CSS.escape(p.name) + '"]');
    if (el && fromMap) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    $status.textContent = "🎁 " + p.name + " 어때요?";
  }

  function render() {
    const list = visible();
    renderRegions();
    $cards.replaceChildren.apply($cards, list.map(card));
    const where = state.region === ALL ? "서울 전체" : state.region;
    $status.textContent = where + "에서 갈 만한 " + (state.indoorOnly ? "실내 장소 " : "곳 ") + list.length + "곳";
    $indoor.setAttribute("aria-pressed", String(state.indoorOnly));
    $empty.hidden = list.length > 0;
    $empty.textContent = "☔ " + where + "에는 아직 실내 장소가 없어요. 다른 지역을 고르거나 '실내만'을 꺼 보세요.";
    $pick.disabled = list.length === 0;
    renderMap(list);
  }

  $indoor.addEventListener("click", function () {
    state.indoorOnly = !state.indoorOnly;
    state.selected = null;
    render();
  });

  $pick.addEventListener("click", function () {
    const list = visible();
    if (list.length === 0) return;
    let next = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && next.name === state.selected) {
      next = list[(list.indexOf(next) + 1) % list.length];
    }
    select(next, true);
  });

  loadData()
    .then(function (data) {
      state.data = data;
      render();
    })
    .catch(function () {
      $status.textContent = "장소 데이터를 불러오지 못했어요.";
    });
})();
