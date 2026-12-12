# data/places.json 을 data/places.js 로 복사합니다.
# (파일을 더블클릭해 열면 브라우저가 JSON 읽기를 막아서, JS 복사본이 필요해요.)
import json
data = json.load(open("data/places.json", encoding="utf-8"))
with open("data/places.js", "w", encoding="utf-8") as f:
    f.write("// 자동 생성 파일: data/places.json 을 고친 뒤 python3 make_places_js.py 를 실행하세요.\n")
    f.write("window.PLACES_DATA = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n")
