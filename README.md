# 크리스마스, 어디 가야하지?

사람 많고 정신없는 크리스마스 당일, 소중한 사람들과 갈 만한 곳을 카드로 보여 주는 웹 앱입니다.
서버나 DB 없이 HTML·CSS·JavaScript 만으로 동작합니다.

## 구성

- `data/places.json` — 지역(`regions`)과 장소(`places`) 데이터. 장소마다 `region`, `name`, `desc`(30자 이내), `kind`, `source`, 지도용 `lat`·`lng`(위키백과·OpenStreetMap 참고).
- `index.html`, `style.css`, `app.js` — 지역을 고르면 카드와 지도(Leaflet + OpenStreetMap)로 보여 주는 앱.

## 실행

`index.html` 을 더블클릭하면 브라우저에서 바로 열립니다 (서버 필요 없음).

## 장소 추가하기

`data/places.json` 의 `places` 에 항목을 추가하면 됩니다. 새 지역이면 `regions` 에도 이름을 넣어 주세요.
영업시간·가격처럼 자주 바뀌는 정보는 넣지 않습니다.

`data/places.js` 는 파일을 더블클릭해 열 때 쓰는 복사본입니다. `places.json` 을 고친 뒤 아래 명령으로 다시 만들어 주세요.

```bash
python3 make_places_js.py
```
