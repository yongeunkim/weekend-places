# 크리스마스, 어디 가야하지?

사람 많고 정신없는 크리스마스 당일, 소중한 사람들과 갈 만한 곳을 카드로 보여 주는 웹 앱입니다.
서버나 DB 없이 HTML·CSS·JavaScript 만으로 동작합니다.

## 구성

- `data/places.json` — 지역(`regions`)과 장소(`places`) 데이터. 장소마다 `region`, `name`, `desc`(30자 이내), `kind`, `source`.
- `index.html`, `style.css`, `app.js` — 카드 앱.

## 실행

브라우저는 `file://` 로 연 페이지에서 JSON 을 읽지 못하므로, 폴더에서 간단한 정적 서버를 띄워 여세요.

```bash
python3 -m http.server 8000
# http://localhost:8000 접속
```

GitHub Pages 에 올려도 그대로 동작합니다.

## 장소 추가하기

`data/places.json` 의 `places` 에 항목을 추가하면 됩니다. 새 지역이면 `regions` 에도 이름을 넣어 주세요.
영업시간·가격처럼 자주 바뀌는 정보는 넣지 않습니다.
