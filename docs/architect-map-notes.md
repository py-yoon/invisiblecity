# 건축가 글을 쓰며 찾은 '건축, 걷다' 지도 데이터 확인 거리

글 본문에서 옮긴 메모(2026-11-15). 지도(ghmun-archi2) 데이터 수정 때 참고.

## 국내-건축가-우규승

지도 데이터 메모
- architectures.ts 에 우규승 건물은 2곳(acc-gwangju-kyu-sung-woo, whanki-museum-kyu-sung-woo)뿐이라 3~5곳을 채우지 못했다. 올림픽선수촌아파트는 지도에 없어 링크 없이 본문에만 적었다.
- whanki-museum-kyu-sung-woo: culturalSignificance 의 "김수근 건축상"은 건축도시공간연구소 아카이브에 "1994 김수근문화상 건축 본상"으로 적혀 있다. 상 이름 표기 확인 필요.
- acc-gwangju-kyu-sung-woo: periodDetail "2015년 개관"은 맞다. 공식 개관식은 2015년 11월 25일.
- architects.ts kyu-sung-woo: awards 의 "한국건축문화대상 대상"은 웹에서 확인하지 못해 본문에 쓰지 않았다.

## 국내-건축가-정기용

작성 메모 (게시 전 확인)

1. 건물 수: architectures.ts 에서 정기용 건물은 suncheon-miracle-library-chung-guyon, muju-public-project-chung-guyon 두 곳뿐이다. 지시한 "지도에 있는 건물 3~5곳"을 채울 수 없어, 두 곳을 중심으로 쓰고 지도에 없는 진해, 안성면, 봉하 사저를 본문에 지도 없음으로 표시해 덧붙였다.

2. 틀린 지도 데이터
- architects.ts awards "베니스 비엔날레 한국관 참여": 정기용은 2004년 한국관 커미셔너다(ARKO 기록, 기용건축 약력). 참여작가는 김광수, 송재호, 유석연이다.
- architects.ts representativeWorksInKorea "진해 기적의 도서관": architectures.ts 에 항목이 없다.

3. 웹에서 확인하지 못해 본문에 쓰지 않은 지도 데이터
- 무주: 등나무 수 240여 그루와 500여 그루, 철 파이프 프레임과 본부석 막구조 지붕, 도로명 주소 한풍루로 326-14, 반딧불축제 개최.
- 순천: 건축, 걷다의 "2003년 완공"은 개관일(2003-11-10)만 확인했고 완공일은 확인하지 못했다.

4. 자료끼리 다른 점
- 무주 프로젝트 기간: 1996~2006(무주군 안내, 브리크), 1996~2008(무주군 발간 자료를 인용한 전북일보, 텐아시아). 본문은 "10여 년"으로 적었다.
- 등나무운동장 완공: 보은사람들 기사 안에 2001년 1월과 1991년이 함께 나온다. 지도 데이터와 일치하는 2001년으로 적었다.
- 봉하 사저 준공: 위키백과는 2007년, 부산일보 기사는 2008년 퇴임 뒤 완공을 시사한다.
- 기용건축 설립: 기용건축 약력은 1986년, 위키백과는 1985년 기용건축연구소 설립. 본문은 1986년으로 적었다.

5. 행정구역: 2차 자료 한 곳이 순천 주소를 "전남광주통합특별시 순천시 해룡면 기적의도서관길 60"으로 적는다. 공식 자료로 확인하지 못해 본문은 "순천시 해룡면"으로 썼고, 표의 "전남 순천"과 지도 데이터의 "전라남도"는 게시 전 확인이 필요하다.

6. 본문의 도서관 운영 시간은 지도 데이터와 2차 자료 한 곳이 일치한 값이며, 도서관 공식 페이지에서 직접 확인하지는 못했다.

## 해외-건축가-프랭크-게리

지도 데이터 확인 메모
- us-walt-disney-concert-hall: ed.history 의 "1988년 설계 공모에서 당선"은 웹에서 연도를 확인하지 못했다(공모 선정 자체는 확인됨). 본문에는 연도 없이 적었다.
- frank-gehry(architects.ts): bio 에 사망 연월이 없다. 웹 확인 결과 2025년 12월 5일 별세(AP·AFP).

## 국내-건축가-조병수

- paichai-appenzeller-hall: 처음엔 2005 한국건축문화대상 명단(koreascience)의 '박인수(아이아크)' 표기를 보고 조병수 설계를 오기로 판단해 글에서 절을 뺐으나, AURUM(설계 조병수 건축연구소, 시공 현대건설)과 조병수 인터뷰(이코노믹리뷰 2009)가 모두 조병수 작품으로 적어 지도 데이터가 맞다. 2026-11-15 글에 절을 되살림.

## 2026-11-15 반영 (archi2 59a4e1f)

- 정기용 awards: 2004년 베니스 비엔날레 한국관 커미셔너로 정정(한·영·일).
- 게리 bio: 2025년 12월 5일 별세 추가(한·영·일).
- 환기미술관 culturalSignificance: 1994 김수근문화상 건축 본상(한·일). editorial의 '브라보마이라이프는 … 김수근 건축상' 인용문은 출처 표기라 그대로 둠.
- 진해 기적의 도서관: representativeWorksInKorea는 화면에 쓰이지 않는 필드이고 실제 정기용 작품이라 그대로 둠.
- 전라남도·광주광역시 주소 53곳 → 전남광주통합특별시(특별법 부칙 제21446호, 2026-07-01 설치). 문화재 지정 명칭(전라남도 기념물 등)과 태그는 그대로.

## 국내-건축가-최욱

지도 데이터(archi2 architectures.ts) 확인 메모
- gapado-artist-residence: periodDetail·description이 "원오원 아키텍스가 2018년 ... 설계"로 적혀 있으나, 웹 자료로는 가파도 프로젝트는 2012년 시작, 2018년 4월은 AiR 입주 시작 시점. AiR가 물에 잠겼던 지하 구조물을 고친 시설이라는 점도 지도 데이터에 없음.
- hyundai-card-design-library-choi-wook: 중정을 "ㄷ자"로 적었으나 장소 소개 자료에는 "ㅁ자형 중정"으로 나옴. 2026년 3월 30일부터 임시 휴관이라는 visitingInfo.hours, 원설계가 유태용의 서미갤러리(2000)라는 내용은 웹에서 확인하지 못함.
- sulwhasoo-house-bukchon-choi-wook: 휴무일(매주 월요일, 공휴일)은 웹에서 확인하지 못함.
- choi-wook(architects.ts): awards에 "한국건축가협회상 베스트 7", "김수근문화상", "서울시 건축상"이 있으나 웹에서 확인하지 못함. 웹으로 확인된 수상은 2014 김종성 건축상, 현대카드 디자인 라이브러리 2013 DFAA 대상.

## 국내-건축가-민현준

지도 데이터 점검 (architectures.ts mmca-seoul, architects.ts mihn-hyun-jun):
- "서울시 건축상 대상"(keyHighlights, culturalSignificance, awards): 웹에서 확인되지 않음. 건축도시공간 아카이브 수상현황에는 한국건축문화대상 대상과 한국건축가협회상만 있다.
- "한국건축가협회 베스트 7"은 제37회 한국건축가협회상(2014)으로 확인.
- 지도에 오른 민현준 건물이 1곳뿐이라 3~5곳 기준을 채우지 못함.

## 해외-건축가-렘-쿨하스

지도 데이터 확인 메모 (architectures.ts)
- snu-moa-museum: yearBuilt "2006"은 개관 연도다. 완공은 2005년(공사 2003~2005), 개관은 2006년 6월 8일. 글에는 "2006 개관"으로 적었다.
- snu-moa-museum: keyHighlights의 "2006년 개관한 국내 최초의 대학미술관"은 웹에서 확인하지 못해 글에 쓰지 않았다.
- leeum-samsung-child-center-rem-koolhaas: "높이 7.85m", "약 17m 통합 공간", "에스컬레이터 두 기"는 웹에서 확인하지 못해 글에 쓰지 않았다.
- galleria-gwanggyo: "14가지 화강석 타일"은 웹에서 확인하지 못해 글에 쓰지 않았다.

## 2026-12-15 지역 코스 글(제주·서울 근대건축·부산)을 쓰며 찾은 것

- chusa-memorial-hall-seung: 주소가 레코드에는 「추사로 93」, 검색 자료(여러 안내 사이트)는 「추사로 44」. visitingInfo 「성인 500원」인데 안내 사이트들은 무료로 적는다. 글에는 무료·월요일 휴관만 적음.
- jeju-dongryong-yoo-museum: 레코드 주소 「한경면 저지이주단지길 8」, 에디토리얼 city와 예매 페이지는 「한림읍 용금로 906-10」. 요금(레코드 20,000원)은 2026 이타미 준 전시 기간 예매가 26,000원.
- bontemuseum-jeju 와 bontemuseum-bonstar-jeju 의 성인 요금이 20,000원 / 30,000원으로 서로 다르다. 글에는 요금을 적지 않음.
- jeju-yumin-art-museum-ando: 휴관일이 레코드는 화요일, 안내 사이트는 매월 첫째 화요일·매주 화요일로 갈린다. 요금도 12,000원(레코드)과 20,000원(2025-10 자료)으로 다르다.
- p-ark-busan-yeongdo: 지도 목록의 architect는 「에이포인트건축사사무소, 제이엠와이아키텍츠」, 상세 레코드는 「김성석 (건축사사무소 광장)」. 확인 전이라 부산 글에서 뺐다.
- 궁궐 관람료가 2027-01-01부터 오를 예정(국가유산청). 덕수궁 관련 레코드의 「성인 1,000원」은 1월에 갱신 필요.

## 국내-건축가-김찬중

지도 데이터 점검 (archi2 src/data)
- architects.ts kim-chan-joong: bio와 representativeWorksInKorea에 "코오롱 One & Only 타워 (마곡)"이 김찬중 작품으로 올라 있으나, 같은 저장소 architectures.ts(kolon-one-and-only-tower-kim-chan-joong)와 웹 자료 모두 설계자를 톰 메인(모포시스)으로 기록한다. 대표작에서 빼야 한다. 건물 id 의 "kim-chan-joong" 도 오해를 부른다.
- architects.ts kim-chan-joong awards: "한국건축문화대상 대상"은 웹에서 확인하지 못했다. "영국 월페이퍼 디자인 어워드 최고 리조트상"은 2019년 월페이퍼 디자인 어워드 수상까지만 확인했고 부문명은 확인하지 못했다.
- architectures.ts place-one-samseong: "UHPC 원형 디스크 패널 178개"라고 적혀 있으나 Red Dot 자료는 디스크 138개로 적는다. 확인 필요.
- architectures.ts kosmos-resort-ulleungdo: "2021년과 2022년 월드 럭셔리 호텔 어워즈 럭셔리 허니문 리조트 부문" 가운데 2021년 수상은 경북매일 2021-10 보도상 럭셔리 빌라 리조트 부문이다. 허니문 부문은 2022년.

## 해외-건축가-알바로-시자

지도 데이터 확인 메모 (archi2 src/data/architectures.ts)
- mimesis-art-museum: architect 가 알바로 시자 단독으로 되어 있으나, 웹 자료(ArchDaily, Dezeen)는 카를로스 카스타네이라·김준성 공동 설계로 적는다.
- amorepacific-mizium-yongin: architect 의 '김종규' 참여, designStory·award 의 '제34회 한국건축가협회상' 수상은 웹에서 확인하지 못해 글에 쓰지 않았다.
- sayuwon-soyoheon-sodae: yearBuilt 2017, periodDetail '소요헌 2017년, 소대 2019년 준공' 은 웹에서 확인하지 못했다. 주소 '치산효령로 1176' 도 확인하지 못했다.
- anyang-pavilion-siza: '아시아 최초 완공작' 은 경기일보 한 곳의 보도로만 확인돼 글에서는 출처를 밝혀 썼다.

## 국내-건축가-김석철

지도·건축가 데이터 확인 메모 (2027-01-01)
- architects.ts kim-seok-chul awards "보관문화훈장", "한국건축가협회상": 웹에서 확인하지 못해 본문에 쓰지 않았다. 확인된 수상은 한국건축문화상 건설교통부장관상(연도 원문 확인 필요).
- architects.ts bio·representativeWorksInKorea "한국종합무역센터(COEX)": 김석철 설계인지 웹에서 확인하지 못해 본문에 쓰지 않았다.
- architectures.ts seoul-arts-center-operahouse: 개관 연도(1988·1990·1993)와 1984년 기공은 웹과 일치한다.
- architectures.ts 에 김석철 건물은 한 곳뿐이라 3~5곳을 고르지 못했다.
