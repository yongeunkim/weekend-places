// 크리스마스, 어디 가야하지? — 서버 없이 data/places.json 을 읽어,
// 고른 지역의 갈 만한 곳을 카드로 보여 줍니다.
(function () {
  const state = { data: null, region: null, picked: null };

  const $regions = document.getElementById("regions");
  const $cards = document.getElementById("cards");
  const $status = document.getElementById("status");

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

  function placesInRegion() {
    return state.data.places.filter(function (p) { return p.region === state.region; });
  }

  function renderRegions() {
    $regions.replaceChildren();
    state.data.regions.forEach(function (r) {
      const count = state.data.places.filter(function (p) { return p.region === r; }).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = r + " " + count;
      b.setAttribute("aria-pressed", String(r === state.region));
      b.addEventListener("click", function () {
        state.region = r;
        state.picked = null;
        render();
      });
      $regions.appendChild(b);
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
    if (!state.region) {
      $cards.replaceChildren();
      $status.textContent = "위에서 지역을 골라 보세요 🎄";
      return;
    }
    const list = state.picked ? [state.picked] : placesInRegion();
    $cards.replaceChildren.apply($cards, list.map(card));
    $status.textContent = state.picked
      ? "🎁 이번 크리스마스엔 " + state.region + "의 여기 어때요?"
      : state.region + "에서 갈 만한 곳 " + list.length + "곳";
  }

  function render() {
    renderRegions();
    renderCards();
    document.getElementById("pick").disabled = !state.region;
    document.getElementById("reset").hidden = !state.picked;
  }

  document.getElementById("pick").addEventListener("click", function () {
    const list = placesInRegion();
    if (list.length === 0) return;
    let next = list[Math.floor(Math.random() * list.length)];
    if (list.length > 1 && state.picked && next.name === state.picked.name) {
      next = list[(list.indexOf(next) + 1) % list.length];
    }
    state.picked = next;
    render();
  });

  document.getElementById("reset").addEventListener("click", function () {
    state.picked = null;
    render();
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
