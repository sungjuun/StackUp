---
slug: "strategy-pattern"
title: "조건을 바꿀 때 계산 규칙을 어떻게 교체할까?"
category: "설계"
summary: "전략은 같은 목적의 여러 계산 규칙을 공통 계약으로 받는 방식입니다. 호출 흐름을 유지하면서 규칙 구현만 교체할 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["전략 패턴","설계"]
cover: "topic"
sources: [["Java Comparator API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html"]]
section: ["design","애플리케이션 설계",20]
exercise:
  title: 전략 패턴 실습
  input: 비교 조건
  labels:
    - 비교 계약
    - 문서 순서
  scenarios:
    - option: 이름 순
      stages:
        - action: 전략 선택
          why: 호출자는 비교자를 인수로 받습니다.
          values:
            - 문서 제목 비교
            - C · A · B
        - action: 정렬 완료
          why: 제목 기준 비교 결과를 사용합니다.
          values:
            - 제목 오름차순
            - A · B · C
    - option: 최신 수정 순
      stages:
        - action: 전략 선택
          why: 같은 정렬 요청에 수정일 비교자를 넘깁니다.
          values:
            - 수정일 비교
            - C · A · B
        - action: 정렬 완료
          why: 최신 항목부터 결과에 놓습니다.
          values:
            - 수정일 내림차순
            - B · C · A
review:
  title: 조건을 한곳에서 규칙으로 연결
  requestLabel: 정책 선택 계약
  resultLabel: 업무 흐름
  examples:
    - condition: 정책 키가 등록됨
      input: |-
        조회 policy="recent" 
        registry에 recent 비교 전략
      output: 공통 검색 → 수정일 정렬 → 결과 반환
      explanation: 전용 계산을 전략에 위임합니다.
    - condition: 알 수 없는 정책
      input: |-
        조회 policy="unknown" 
        검색 입력 검증
      output: 업무에 정한 잘못된 정책 응답
      explanation: 기본값을 묵시적으로 사용하는지 명시적으로 거절하는지 계약을 둡니다.
widgets:
  before:
    type: choice
    title: 분기와 전략
    options:
    - label: if-else
      tone: bad
      code: "long discount(Order o, Grade g) {\n  if (g == VIP) return o.amount() * 20 / 100;\n  else if (g == GOLD) return o.amount() * 10 / 100;\n  else if (g == NEW) return Math.min(3000, o.amount());\n  return 0;\n}"
      note: 등급이 늘면 이 메서드를 계속 수정합니다.
    - label: 전략
      tone: ok
      code: "interface DiscountPolicy { long discount(Order o); }\nclass VipDiscount implements DiscountPolicy { … }\nclass NewMemberDiscount implements DiscountPolicy { … }\n\nlong pay(Order o, DiscountPolicy policy) {\n  return o.amount() - policy.discount(o);\n}"
      note: 새 등급은 새 클래스로 추가합니다. pay는 바뀌지 않습니다.
  parts:
    type: choice
    title: 구성 요소
    options:
    - label: Strategy
      badge: 인터페이스
      tone: info
      code: interface Comparator<T> { int compare(T a, T b); }
      note: 교체 가능한 규칙의 계약입니다.
    - label: ConcreteStrategy
      badge: 구현체
      tone: ok
      code: 'Comparator.comparing(Doc::name)

        Comparator.comparing(Doc::updatedAt).reversed()'
      note: 이름순 A·B·C, 최신순 B·C·A처럼 규칙만 다릅니다.
    - label: Context
      badge: 사용하는 쪽
      tone: ok
      code: docs.sort(comparator);
      note: 정렬 흐름은 같고 어떤 비교 규칙인지 모릅니다.
  spring:
    type: choice
    title: 빈 주입으로 전략 고르기
    options:
    - label: Map 주입
      tone: ok
      code: "@Component(\"VIP\") class VipDiscount implements DiscountPolicy { … }\n@Component(\"GOLD\") class GoldDiscount implements DiscountPolicy { … }\n\n@Service\nclass OrderService {\n  private final Map<String, DiscountPolicy> policies;   // 빈 이름 → 구현체\n  long pay(Order o, Grade g) {\n    DiscountPolicy p = policies.getOrDefault(g.name(), NO_DISCOUNT);\n    return o.amount() - p.discount(o);\n  }\n}"
      note: 등급 추가는 @Component 클래스 하나면 끝납니다.
    - label: supports 방식
      tone: ok
      code: 'interface DiscountPolicy { boolean supports(Grade g); long discount(Order o); }

        policies.stream().filter(p -> p.supports(g)).findFirst()'
      note: 전략 스스로 적용 여부를 판단합니다. List<DiscountPolicy> 주입.
    - label: 서비스 안 분기
      tone: bad
      code: 'if (g == VIP) return vipDiscount.discount(o);

        if (g == GOLD) return goldDiscount.discount(o);'
      note: 전략을 분리했지만 선택 분기가 서비스에 남아 확장 시 수정이 필요합니다.
  compare:
    type: matrix
    title: 세 패턴 비교
    rows:
    - 전략
    - 템플릿 메서드
    - 상태
    cols:
    - 메커니즘
    - 바뀌는 것
    - 누가 교체하나
    cells:
    - row: 0
      col: 0
      items:
      - 조합(위임)
      tone: ok
      note: 인터페이스 구현체를 주입받습니다.
    - row: 0
      col: 1
      items:
      - 알고리즘 전체
      tone: info
      note: 할인 계산 규칙 등.
    - row: 0
      col: 2
      items:
      - 외부(클라이언트·DI)
      tone: info
      note: 실행 시점에 바꿀 수 있습니다.
    - row: 1
      col: 0
      items:
      - 상속
      tone: warn
      note: abstract 메서드를 자식이 구현합니다.
    - row: 1
      col: 1
      items:
      - 골격 중 일부 단계
      tone: info
      note: 순서는 부모가 고정합니다.
    - row: 1
      col: 2
      items:
      - 컴파일 시 결정
      tone: warn
      note: 어떤 자식 클래스를 만드느냐로 정해집니다.
    - row: 2
      col: 0
      items:
      - 조합(위임)
      tone: ok
      note: 구조는 전략과 같습니다.
    - row: 2
      col: 1
      items:
      - 상태별 동작
      tone: info
      note: 주문 대기·결제됨·배송 중.
    - row: 2
      col: 2
      items:
      - 객체 자신(전이)
      tone: info
      note: 현재 상태가 다음 상태 객체로 바꿉니다.
pitfalls:
- title: 전략을 나눴는데 선택 분기가 여기저기 남음
  symptom: 등급을 추가할 때 여전히 여러 서비스를 고칩니다.
  cause: 전략 선택 로직을 각 호출부에 if로 작성했습니다.
  fix: Map 주입이나 supports 방식으로 선택을 한곳(팩토리·레지스트리)에 모읍니다.
- title: 전략 구현체에 상태를 둬서 동시 요청 결과가 섞임
  symptom: 간헐적으로 다른 주문의 할인율이 적용됩니다.
  cause: 싱글톤 전략 빈의 필드에 요청별 값을 저장했습니다.
  fix: 전략은 무상태로 두고 필요한 값은 메서드 인자로 받습니다.
- title: 분기가 두세 개뿐인데 클래스가 너무 많아짐
  symptom: 단순한 규칙에 인터페이스와 구현 클래스가 여러 개 생겼습니다.
  cause: 변경 가능성이 낮은 곳까지 패턴을 적용했습니다.
  fix: 규칙이 자주 늘거나 바뀔 때만 적용하고, 간단하면 enum이나 람다로 충분합니다.
quiz:
- q: 전략 패턴에서 Context가 의존하는 대상은?
  options:
  - 구체 전략 클래스
  - 전략 인터페이스
  - if-else 분기
  - 부모 추상 클래스
  answer: 1
  why: Context는 인터페이스에만 의존해 구현을 교체할 수 있습니다.
- q: Spring에서 Map<String, DiscountPolicy>를 주입받으면 키는?
  options:
  - 클래스 전체 이름
  - 빈 이름
  - 인터페이스 이름
  - 임의 순번
  answer: 1
  why: 같은 타입의 모든 빈이 빈 이름을 키로 주입됩니다.
- q: 상속으로 알고리즘 골격을 고정하고 일부 단계만 자식이 바꾸는 패턴은?
  options:
  - 전략
  - 템플릿 메서드
  - 상태
  - 옵저버
  answer: 1
  why: 템플릿 메서드는 상속, 전략은 조합을 사용합니다.
checks:
- '목적: 바뀌는 알고리즘을 인터페이스 뒤로 분리해 if-else 없이 교체(OCP)'
- '구성: Strategy 인터페이스, ConcreteStrategy 구현체, Context 사용처'
- 'Spring DI: List·Map으로 모든 전략 빈을 주입받아 실행 시점에 선택'
- '템플릿 메서드와 차이: 상속으로 골격 고정 vs 조합으로 전체 교체'
- '상태 패턴과 차이: 구조는 같지만 객체 스스로 상태 전이에 따라 교체'
- '주의: 전략 빈은 무상태, 단순한 분기에는 과설계'
---

> **짧은 답변 가이드**  
> 전략은 같은 목적의 여러 계산 규칙을 공통 계약으로 받는 방식입니다. 호출 흐름을 유지하면서 규칙 구현만 교체할 수 있습니다.

## if-else 지옥 vs 전략 패턴

할인 계산에서 회원 등급마다 `if (grade == VIP) … else if (grade == GOLD) …`를 이어 쓰면, 등급이 늘 때마다 이 메서드를 열어 고쳐야 합니다. 분기가 여러 메서드에 반복되면 한 곳을 빠뜨리기도 쉽습니다. 전략 패턴은 바뀌는 계산 규칙을 공통 인터페이스 뒤의 객체로 분리합니다. 새 규칙은 새 클래스를 추가해 만들고, 호출하는 쪽 코드는 그대로 둡니다(개방-폐쇄 원칙).

::lab(w:before)

## 전략 패턴의 세 가지 구성 요소

Strategy는 교체 가능한 규칙의 공통 인터페이스(`DiscountPolicy`)입니다. ConcreteStrategy는 그 구현체(`VipDiscount`, `RateDiscount`)입니다. Context는 전략을 받아 사용하는 쪽(`OrderService`)으로, 어떤 구현인지 모른 채 인터페이스만 호출합니다. Java의 `Comparator`가 대표적인 예입니다. `list.sort(comparator)`의 정렬 흐름은 같고 비교 규칙만 바뀝니다.

::lab(w:parts)

같은 작업 문서 세 편을 이름순 전략과 최신순 전략으로 정렬해 결과를 비교해 보세요.

::lab(case)

## Spring DI와 전략 패턴

Spring에서는 전략 구현체를 모두 빈으로 등록하면 컨테이너가 주입해 줍니다. `List<DiscountPolicy>`나 `Map<String, DiscountPolicy>`(빈 이름이 키)로 모든 전략을 받아, 실행 시점에 등급이나 요청 값으로 골라 씁니다. 선택하는 분기 자체는 남지만 한곳(전략 조회)으로 모이고, 업무 서비스는 인터페이스에만 의존합니다. 새 전략은 `@Component` 클래스 하나만 추가하면 됩니다.

::lab(w:spring)

문자열이나 유형으로 공통 인터페이스의 전략을 찾아 넘길 때 서비스 코드가 어떻게 달라지는지 확인해 보세요.

::lab(review)

### 상태 패턴과 같은 클래스 모양이면 목적도 같을까?

전략 교체는 작업의 계산 규칙을 바꾸고, 상태 패턴에서는 객체의 현재 상태가 다음 동작과 전이에 자료를 제공합니다.

## 전략 vs 템플릿 메서드 vs 상태 패턴

세 패턴 모두 바뀌는 부분을 분리하지만 방법과 목적이 다릅니다. 템플릿 메서드는 상속을 써서 부모가 알고리즘 골격을 정하고 자식이 일부 단계를 채웁니다. 전략은 조합(위임)을 써서 알고리즘 전체를 외부에서 주입받아 바꿉니다. 상태 패턴은 구조가 전략과 비슷하지만, 객체 스스로 내부 상태에 따라 동작 객체를 교체하며 상태 전이를 표현합니다.

::lab(w:compare)

## 꼬리질문과 해설

### 전략이 상태를 내부에 저장해도 될까?

가능하지만 여러 호출이 같은 인스턴스를 공유한다면 상태가 결과에 끼치는 영향을 고려해야 합니다. 정렬 비교는 일관된 순서를 제공해야 하므로 변경 가능한 외부 상태에 무분별하게 의존하지 않습니다.
