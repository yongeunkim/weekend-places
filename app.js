// 크리스마스, 어디 가야하지? — 서버 없이 data/places.json 을 읽어 카드로 보여 줍니다.
(function () {
  const state = { data: null, region: null, kinds: new Set(), picked: null };

  const $regions = document.getElementById("regions");
  const $kinds = document.getElementById("kinds");
  const $cards = document.getElementById("cards");
  const $status = document.getElementById("status");

  function loadData() {
    // 미리보기처럼 데이터가 페이지에 함께 들어 있으면 그것을 씁니다.
    if (window.PLACES_DATA) return Promise.resolve(window.PLACES_DATA);
    return fetch("data/places.json").then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    });
  }

  function chip(label, pressed, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.textContent = label;
    b.setAttribute("aria-pressed", String(pressed));
    b.addEventListener("click", onClick);
    return b;
  }

  function placesInRegion() {
    return state.data.places.filter(function (p) { return p.region === state.region; });
  }

  function renderRegions() {
    $regions.replaceChildren();
    state.data.regions.forEach(function (r) {
      $regions.appendChild(chip(r, r === state.region, function () {
        state.region = r;
        state.kinds.clear();
        state.picked = null;
        render();
      }));
    });
  }

  function renderKinds() {
    $kinds.replaceChildren();
    const kinds = [];
    placesInRegion().forEach(function (p) {
      if (kinds.indexOf(p.kind) === -1) kinds.push(p.kind);
    });
    kinds.forEach(function (k) {
      $kinds.appendChild(chip(k, state.kinds.has(k), function () {
        if (state.kinds.has(k)) state.kinds.delete(k); else state.kinds.add(k);
        state.picked = null;
        render();
      }));
    });
  }

  function filtered() {
    return placesInRegion().filter(function (p) {
      return state.kinds.size === 0 || state.kinds.has(p.kind);
    });
  }

  function card(p) {
    const el = document.createElement("article");
    el.className = "card" + (state.picked ? " highlight" : "");
    el.innerHTML =
      '<div class="card-top"></div>' +
      '<div class="card-body">' +
      '<span class="card-kind"></span><h3></h3><p></p>' +
      '<a target="_blank" rel="noopener">참고한 자료 보기 ↗</a>' +
      "</div>";
    el.querySelector(".card-kind").textContent = p.kind;
    el.querySelector("h3").textContent = p.name;
    el.querySelector("p").textContent = p.desc;
    el.querySelector("a").href = p.source;
    return el;
  }

  function renderCards() {
    const list = state.picked ? [state.picked] : filtered();
    $cards.replaceChildren.apply($cards, list.map(card));
    if (state.picked) {
      $status.textContent = "🎄 이번 크리스마스엔 여기 어때요?";
    } else if (list.length === 0) {
      $status.textContent = "조건에 맞는 곳이 없어요. 다른 종류를 골라 보세요.";
    } else {
      $status.textContent = state.region + "에서 갈 만한 곳 " + list.length + "곳";
    }
  }

  function render() {
    renderRegions();
    renderKinds();
    renderCards();
  }

  document.getElementById("pick").addEventListener("click", function () {
    const list = filtered();
    if (list.length === 0) return;
    let next = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && state.picked && next.name === state.picked.name) {
      next = list[(list.indexOf(next) + 1) % list.length];
    }
    state.picked = next;
    renderCards();
  });

  document.getElementById("reset").addEventListener("click", function () {
    state.kinds.clear();
    state.picked = null;
    render();
  });

  loadData()
    .then(function (data) {
      state.data = data;
      state.region = data.regions[0];
      render();
    })
    .catch(function () {
      $status.textContent = "장소 데이터를 불러오지 못했어요. 로컬 서버로 열어 주세요 (README 참고).";
    });
})();
