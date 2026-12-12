#!/usr/bin/env python3
"""data/places.json 검사기 / Data checker for data/places.json

PR 을 올릴 때마다 GitHub Actions 가 이 파일을 실행해요.
내 컴퓨터에서도 저장소 폴더에서 `python3 scripts/check_data.py` 로 똑같이 돌려 볼 수 있어요.
문제가 하나라도 있으면 장소별로 이유를 적고, 실패(종료 코드 1)로 끝나요.

검사하는 것 / What it checks
  1. 모든 장소에 region·name·desc 가 비어 있지 않은 글자로 있는지
  2. desc 가 30자 이하인지 (프로젝트 규칙)
  3. indoor 가 진짜 true / false 인지 ("true" 같은 글자나 0/1 은 안 됨)
  4. region 이 맨 위 regions 목록에 있는지
  5. image 가 실제 이미지로 열리는지
     - https://... 주소: HTTP 200 + Content-Type 이 image/... 인지
     - images/xxx.svg 같은 상대 경로: 저장소에 그 파일이 있는지
  6. data/places.js 가 places.json 과 똑같은 내용인지 (자동 생성 복사본)

표준 라이브러리만 써서 따로 설치할 것이 없어요. / Standard library only.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "data", "places.json")
JS_PATH = os.path.join(ROOT, "data", "places.js")
DESC_MAX = 30
# 위키미디어는 이름 없는 프로그램을 막을 수 있어서, 누가 왜 부르는지 밝혀 둬요.
USER_AGENT = "weekend-places-data-check/1.0 (https://github.com/yongeunkim/weekend-places)"


def check_image_url(url):
    """주소가 이미지로 열리면 None, 아니면 이유(문자열)를 돌려줘요."""
    last = ""
    for attempt in range(4):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                status = resp.status
                ctype = resp.headers.get("Content-Type", "")
                resp.read(1024)  # 앞부분만 조금 읽고 끝내요
            if status != 200:
                return f"HTTP {status} (200 이어야 해요 / expected 200)"
            if not ctype.lower().startswith("image/"):
                return f"이미지가 아니에요 / not an image: Content-Type '{ctype}'"
            return None
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code} {e.reason}"
            if e.code in (429, 500, 502, 503, 504):  # 잠깐 바쁜 것일 수 있으니 기다렸다 다시
                time.sleep(2 * (attempt + 1))
                continue
            return f"주소가 열리지 않아요 / URL does not open: {last}"
        except Exception as e:  # DNS 실패, 시간 초과 등
            last = f"{type(e).__name__}: {e}"
            time.sleep(2 * (attempt + 1))
    return f"주소가 열리지 않아요 / URL does not open: {last}"


def check_image(image):
    if not isinstance(image, str) or not image.strip():
        return "image 가 비어 있어요 / image is empty"
    if image.startswith("http://") or image.startswith("https://"):
        return check_image_url(image)
    # 상대 경로: 저장소 안에 실제 파일이 있어야 해요
    path = os.path.normpath(os.path.join(ROOT, image))
    if not path.startswith(ROOT + os.sep) or not os.path.isfile(path):
        return f"파일이 없어요 / file not found in repo: {image}"
    return None


def main():
    problems = []  # (장소 이름, 이유)

    try:
        with open(JSON_PATH, encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"✕ data/places.json 을 읽을 수 없어요 / cannot read: {e}")
        return 1

    regions = data.get("regions")
    places = data.get("places")
    if not isinstance(regions, list) or not isinstance(places, list):
        print("✕ places.json 에 regions 와 places 목록이 있어야 해요 / need 'regions' and 'places' lists")
        return 1

    for i, p in enumerate(places, 1):
        label = f"#{i} {p.get('name') or '(이름 없음)'}" if isinstance(p, dict) else f"#{i}"
        if not isinstance(p, dict):
            problems.append((label, "장소가 {...} 모양이 아니에요 / place is not an object"))
            continue

        for key in ("region", "name", "desc"):
            v = p.get(key)
            if not isinstance(v, str) or not v.strip():
                problems.append((label, f"{key} 가 비어 있어요 / '{key}' is missing or empty"))

        desc = p.get("desc")
        if isinstance(desc, str) and len(desc) > DESC_MAX:
            problems.append((label, f"desc 가 {len(desc)}자예요, {DESC_MAX}자 이하로 줄여 주세요 / desc is {len(desc)} chars (max {DESC_MAX})"))

        if "indoor" not in p:
            problems.append((label, "indoor 가 없어요 / 'indoor' is missing"))
        elif not isinstance(p["indoor"], bool):
            problems.append((label, f"indoor 는 true 나 false 여야 해요, 지금은 {json.dumps(p['indoor'], ensure_ascii=False)} / 'indoor' must be true or false"))

        region = p.get("region")
        if isinstance(region, str) and region.strip() and region not in regions:
            problems.append((label, f"region '{region}' 이 regions 목록에 없어요 / region not in 'regions'"))

        print(f"  이미지 확인 중 / checking image: {label}", flush=True)
        reason = check_image(p.get("image"))
        if reason:
            problems.append((label, f"image: {reason}\n        {p.get('image')}"))
        time.sleep(0.3)  # 사진 서버에 너무 빨리 묻지 않게 잠깐 쉬어요

    # places.js 가 places.json 과 같은지
    try:
        with open(JS_PATH, encoding="utf-8") as f:
            js = f.read()
        start, end = js.index("window.PLACES_DATA = ") + len("window.PLACES_DATA = "), js.rstrip().rindex(";")
        if json.loads(js[start:end]) != data:
            problems.append(("data/places.js", "places.json 과 내용이 달라요. `python3 make_places_js.py` 를 실행하세요 / out of sync, run make_places_js.py"))
    except Exception as e:
        problems.append(("data/places.js", f"읽을 수 없어요 / cannot read: {e}. `python3 make_places_js.py` 를 실행하세요"))

    print()
    if problems:
        print(f"✕ 문제 {len(problems)}개를 찾았어요 / found {len(problems)} problem(s):")
        for label, reason in problems:
            print(f"  - {label}: {reason}")
            # GitHub PR 화면에도 빨간 주석으로 보이게 해요
            if os.environ.get("GITHUB_ACTIONS"):
                print(f"::error file=data/places.json,title={label}::{reason.splitlines()[0]}")
        return 1

    print(f"✓ 장소 {len(places)}곳 모두 통과했어요 / all {len(places)} places passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
