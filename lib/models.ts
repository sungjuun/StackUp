export function proxy(ok: boolean) {
  const port = ok ? 8080 : 8000;
  return [
    [
      "브라우저가 요청을 보냅니다",
      "주문 목록을 열어 Nginx에 GET /api/orders를 보냅니다.",
    ],
    [
      "Nginx가 목적지를 선택합니다",
      "/api/ 경로의 proxy_pass 설정에 따라 " +
        port +
        "번 포트로 연결을 시도합니다.",
    ],
    ok
      ? [
          "앱이 요청을 처리합니다",
          "8080에서 연결을 받아 주문 목록과 200 OK를 Nginx에 보냅니다.",
        ]
      : [
          "연결이 거절됩니다",
          "앱은 8080에서 기다립니다. 8000에는 요청을 받을 프로세스가 없습니다.",
        ],
    ok
      ? [
          "200 OK",
          "8080으로 맞추자 주문 목록이 도착했습니다. 같은 요청도 8000으로 보내면 502가 됩니다.",
        ]
      : [
          "502 Bad Gateway",
          "8000에 연결하지 못해 Nginx가 502를 보냅니다. 포트 일치로 바꿔 8080의 200 응답과 비교하세요.",
        ],
  ];
}
export function dns(hit: boolean) {
  return [
    [
      "기기 → 재귀 리졸버",
      "기기에 주소가 없어 shop.example.com의 A 레코드를 묻습니다.",
    ],
    hit
      ? ["캐시 적중", "TTL이 80초 남아 저장된 답을 그대로 쓸 수 있습니다."]
      : ["캐시 미스", "답과 위임 정보가 없어 루트부터 찾아야 합니다."],
    ...(hit
      ? []
      : [
          ["리졸버 → 루트", "루트가 .com 담당 서버를 안내합니다."],
          [
            "리졸버 → .com",
            "최상위 도메인 서버가 example.com의 권한 서버를 알려 줍니다.",
          ],
          [
            "리졸버 → 권한 서버",
            "192.0.2.12를 받아 TTL 120초와 함께 저장합니다.",
          ],
        ]),
    [
      "리졸버 → 기기",
      hit
        ? "저장된 주소 192.0.2.12를 남은 TTL 80초와 함께 돌려줍니다. 외부 DNS 서버에는 묻지 않았습니다."
        : "권한 서버에서 얻은 주소 192.0.2.12를 기기에 돌려줍니다. 답을 찾는 동안 외부 DNS 서버 세 곳에 질의했습니다.",
    ],
  ];
}
export const filters = [
  "shop = 2 AND amount >= 30",
  "amount >= 30",
  "shop = 2",
];
export function scan(reverse: boolean, filter: number) {
  const [first, second] = reverse
    ? ["금액", "매장 번호"]
    : ["매장 번호", "금액"];
  const rows = [1, 2, 3]
    .flatMap((shop) => [10, 20, 30, 40].map((amount) => ({ shop, amount })))
    .sort((a, b) =>
      reverse
        ? a.amount - b.amount || a.shop - b.shop
        : a.shop - b.shop || a.amount - b.amount,
    );
  const cells = rows.map(({ shop, amount }) => {
    const match =
      (filter === 1 || shop === 2) && (filter === 2 || amount >= 30);
    const candidate = reverse
      ? filter === 2 || amount >= 30
      : filter === 1 || match;
    return { key: reverse ? [amount, shop] : [shop, amount], candidate, match };
  });
  const count = cells.filter((c) => c.candidate).length,
    found = cells.filter((c) => c.match).length;
  return {
    cells,
    count,
    found,
    steps: [
      [
        first + "부터 정렬합니다",
        "각 칸은 인덱스 키 하나입니다. " +
          first +
          " 값이 같으면 " +
          second +
          " 순으로 정렬합니다.",
      ],
      [
        count === 12 ? "전체 구간을 읽습니다" : "연속 구간을 찾습니다",
        count === 12
          ? "WHERE에 첫 열인 " +
            first +
            " 조건이 없어 12개를 모두 후보로 표시합니다."
          : (reverse
              ? "금액 30 이상 구간에서 매장들이 섞입니다."
              : "매장 2 구간" +
                (filter === 0
                  ? "에서 금액 30 이상으로 더 좁힙니다."
                  : "을 읽습니다.")) +
            " 후보 " +
            count +
            "개를 표시했습니다.",
      ],
      [
        count === found ? "후보를 모두 반환합니다" : "남은 조건을 적용합니다",
        count === found
          ? "탐색 범위 안의 " + found + "개 키가 모두 WHERE 조건을 만족합니다."
          : "후보 " +
            count +
            "개 중 " +
            (count - found) +
            "개를 제외하고 " +
            found +
            "개를 반환합니다. 각 키에 결과 또는 제외를 표시했습니다.",
      ],
    ],
  };
}
