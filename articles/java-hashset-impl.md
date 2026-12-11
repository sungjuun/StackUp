---
slug: "java-hashset-impl"
title: "HashSet에 넣은 객체를 왜 못 찾을까? hashCode와 equals의 역할"
category: "Java"
summary: "해시 집합에 객체를 넣으려면 먼저 객체를 정수(해시 코드)로 바꿔 버킷을 고르고, 버킷 안에서는 equals로 같은 값인지 확인합니다. 문자열 해시 코드가 만들어지는 방식, Object의 기본 hashCode, hashCode와 equals를 하나씩 빠뜨렸을 때 생기는 문제, 제네릭 해시 집합 구현을 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["컬렉션", "해시", "HashSet", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - Object.hashCode()", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#hashCode()"], ["Java SE 21 API - String.hashCode()", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html#hashCode()"], ["Java SE 21 API - Objects.hash", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Objects.html#hash(java.lang.Object...)"]]
section: ["java-mid2", "컬렉션 프레임워크 - HashSet", 10]
exercise:
  title: '회원 new Member("kim") 을 두 번 add 한 뒤 contains(new Member("kim"))'
  input: '버킷 10개 해시 집합'
  labels:
  - 두 객체의 버킷
  - 버킷 안 비교
  - 집합 결과
  scenarios:
  - option: 둘 다 재정의 안 함
    stages:
    - action: '첫 번째 add'
      why: 'Object의 기본 hashCode는 객체마다 다른 값(참조 기반)을 돌려줍니다. 예를 들어 버킷 3에 들어갑니다.'
      values:
      - '3'
      - '-'
      - 'size 1'
    - action: '두 번째 add'
      why: '내용은 같아도 다른 객체라 해시 코드가 달라 버킷 8로 갑니다. 다른 버킷이니 비교조차 하지 않습니다.'
      values:
      - '3, 8'
      - 비교 안 함
      - 'size 2 (중복 저장)'
    - action: 'contains(new Member("kim"))'
      why: 세 번째 객체도 또 다른 버킷으로 갑니다. 찾을 수 없습니다.
      values:
      - '3, 8, 5'
      - 비교 안 함
      - 'false'
  - option: 'equals만 재정의'
    stages:
    - action: 두 번 add
      why: 'hashCode가 여전히 객체마다 다르므로 대부분 다른 버킷으로 갑니다. equals를 잘 만들었어도 쓸 기회가 없습니다.'
      values:
      - '3, 8'
      - 비교 안 함
      - 'size 2 (중복 저장)'
    - action: contains
      why: '운 좋게 같은 버킷에 걸리면 찾고, 아니면 못 찾는 불안정한 상태입니다.'
      values:
      - '3, 8, 5'
      - 우연에 의존
      - '대개 false'
  - option: 'hashCode만 재정의'
    stages:
    - action: 두 번 add
      why: 'id로 해시 코드를 만들어 두 객체 모두 버킷 3에 갑니다. 그런데 버킷 안 중복 확인은 equals인데, 기본 equals는 참조(==) 비교입니다.'
      values:
      - '3, 3'
      - '== 비교 → 다름'
      - 'size 2 (중복 저장)'
    - action: contains
      why: 올바른 버킷은 찾았지만 같은 객체가 아니라서 false입니다.
      values:
      - '3'
      - '== 비교 → 다름'
      - 'false'
  - option: 둘 다 재정의
    stages:
    - action: 두 번 add
      why: '같은 버킷 3으로 가고, equals가 id를 비교해 이미 있다고 판단합니다. 두 번째는 저장하지 않습니다.'
      values:
      - '3, 3'
      - 'equals → 같음'
      - size 1
    - action: contains
      why: 버킷 3을 찾아 equals로 비교해 찾습니다.
      values:
      - '3'
      - 'equals → 같음'
      - 'true'
review:
  title: 해시 코드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 같은 문자열
    input: |-
      "AB".hashCode() == new String("AB").hashCode()
    output: 'true'
    explanation: 'String은 hashCode를 내용 기반으로 재정의했습니다. 참조가 달라도 내용이 같으면 해시 코드가 같습니다.'
  - condition: 서로 다른 문자열의 충돌
    input: |-
      "Aa".hashCode() == "BB".hashCode()
    output: 'true (둘 다 2112)'
    explanation: '서로 다른 값도 해시 코드가 같을 수 있습니다. 그래서 버킷 안에서 equals 비교가 반드시 필요합니다.'
  - condition: 정수 해시 코드
    input: 'Integer.valueOf(42).hashCode()'
    output: '42'
    explanation: Integer는 값 자체를 해시 코드로 씁니다.
  - condition: 저장 후 필드 변경
    input: |-
      set.add(member);          // id = "kim"
      member.setId("lee");
      set.contains(member);
    output: 'false (대개)'
    explanation: '저장할 때 계산한 버킷과 바뀐 해시 코드의 버킷이 다릅니다. 해시 컬렉션의 키로 쓰는 필드는 바꾸지 않아야 하고, 그래서 불변 객체가 키로 적합합니다.'
widgets:
  strhash:
    type: choice
    title: 문자열은 어떻게 정수가 될까?
    options:
    - label: 글자 코드 더하기 (단순 예)
      tone: warn
      code: |-
        static int simpleHash(String s) {
            int sum = 0;
            for (char c : s.toCharArray()) sum += c;
            return sum;
        }
        simpleHash("AB");  // 65 + 66 = 131
        simpleHash("BA");  // 66 + 65 = 131  같은 값!
      note: '문자는 내부적으로 숫자(A=65, B=66)입니다. 단순히 더하면 정수가 되지만 글자 순서만 다른 문자열이 모두 충돌합니다.'
    - label: 'String.hashCode()'
      tone: ok
      code: |-
        // 자바가 쓰는 방식: h = 31 * h + c
        int h = 0;
        for (char c : "AB".toCharArray()) h = 31 * h + c;
        // ((0*31)+65)*31 + 66 = 2081
      note: '자리마다 31을 곱해 위치 정보를 반영하므로 "AB"와 "BA"가 달라집니다. 결과가 int 범위를 넘으면 오버플로되어 음수도 나올 수 있습니다.'
    - label: 해시 인덱스로 변환
      tone: info
      code: |-
        int hashIndex(Object value) {
            return Math.abs(value.hashCode() % capacity);
        }
      note: '해시 함수로 해시 코드(정수)를 얻고, 나머지 연산으로 해시 인덱스를 얻습니다. 해시 코드는 음수일 수 있으니 절댓값을 씁니다.'
  member:
    type: choice
    title: 'Member를 해시 컬렉션에 넣을 수 있게 만들기'
    options:
    - label: 재정의 전
      tone: bad
      code: |-
        public class Member {
            private final String id;
            public Member(String id) { this.id = id; }
        }
      note: 'Object의 hashCode(객체마다 다름), equals(==)를 그대로 씁니다. 내용이 같아도 다른 회원으로 취급됩니다.'
    - label: 'equals + hashCode'
      tone: ok
      code: |-
        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Member m)) return false;
            return id.equals(m.id);
        }

        @Override
        public int hashCode() {
            return Objects.hash(id);
        }
      note: 'equals에 쓴 필드로 hashCode를 만들어야 합니다. 그래야 equals가 같으면 hashCode도 반드시 같다는 규칙이 지켜집니다. IDE의 자동 생성을 쓰면 실수가 적습니다.'
    - label: '나쁜 hashCode'
      tone: warn
      code: |-
        @Override
        public int hashCode() { return 1; }
      note: '규칙은 지키므로 동작은 올바릅니다. 하지만 모든 객체가 한 버킷에 몰려 검색이 O(n)으로 떨어집니다. 해시 코드는 고르게 퍼져야 합니다.'
  generic:
    type: choice
    title: 'Object를 받는 해시 집합 → 제네릭 해시 집합'
    options:
    - label: 'V2: Object 버킷'
      tone: warn
      code: |-
        public class SimpleHashSet {
            private LinkedList<Object>[] buckets;
            public boolean add(Object value) {
                int index = hashIndex(value);
                LinkedList<Object> bucket = buckets[index];
                if (bucket.contains(value)) return false;   // equals 사용
                bucket.add(value);
                size++;
                return true;
            }
        }
      note: '정수 전용 집합을 어떤 객체든 받도록 바꿨습니다. hashCode로 버킷을, equals(contains 내부)로 중복을 판단합니다. 대신 타입 안전성이 없습니다.'
    - label: 'V3: 제네릭 + 인터페이스'
      tone: ok
      code: |-
        public interface SimpleSet<E> {
            boolean add(E e);
            boolean remove(E e);
            boolean contains(E e);
        }
        public class SimpleHashSet<E> implements SimpleSet<E> {
            private LinkedList<E>[] buckets;
            ...
        }
      note: '타입 매개변수 E를 적용하고 Set 인터페이스로 추상화했습니다. 이후 다른 집합 구현으로 바꿔 끼울 수 있습니다.'
pitfalls:
- title: equals만 재정의
  symptom: HashSet에 같은 회원이 두 번 들어가고 HashMap에서 키로 조회가 안 됩니다.
  cause: hashCode가 객체마다 달라 서로 다른 버킷으로 가서 equals 비교 기회가 없습니다.
  fix: 'equals를 재정의하면 같은 필드로 hashCode도 반드시 재정의합니다.'
- title: 해시 키 객체의 필드 변경
  symptom: 넣은 객체를 contains로 찾지 못하고 remove도 실패합니다.
  cause: '해시 코드가 바뀌어 저장된 버킷과 조회하는 버킷이 다릅니다.'
  fix: 키로 쓰는 객체는 불변으로 만들거나, 해시 계산에 쓰는 필드를 바꾸지 않습니다.
quiz:
- q: 'a.equals(b)가 true일 때 반드시 성립해야 하는 것은?'
  options:
  - 'a == b'
  - 'a.hashCode() == b.hashCode()'
  - 'a.toString().equals(b.toString())'
  answer: 1
  why: '같은 값은 같은 버킷에 있어야 찾을 수 있으므로 해시 코드가 같아야 합니다. 반대(해시 코드가 같으면 equals도 true)는 성립하지 않아도 됩니다.'
- q: '해시 집합에서 hashCode와 equals의 역할 분담으로 맞는 것은?'
  options:
  - 'hashCode는 버킷 선택, equals는 버킷 안 동일 값 확인'
  - 'hashCode는 정렬, equals는 버킷 선택'
  - 둘 다 버킷 선택
  answer: 0
  why: 해시 코드로 어느 버킷인지 빠르게 고르고, 그 안에서 equals로 실제 같은지 확인합니다.
checks:
- '해시 함수: 객체 → 해시 코드(정수) → % → 해시 인덱스'
- 'String·Integer는 내용 기반 hashCode, Object 기본은 객체마다 다름'
- 'hashCode로 버킷, equals로 버킷 안 비교'
- 'equals가 같으면 hashCode도 같아야 함 → 둘 다 재정의'
- '해시 키로 쓰는 필드는 변경 금지(불변 권장)'
---

> **짧은 답변 가이드**  
> 해시 집합은 `hashCode()`로 객체를 정수로 바꿔 어느 버킷에 넣을지 정하고, 그 버킷 안에서 `equals()`로 이미 같은 값이 있는지 확인합니다. 그래서 둘 중 하나라도 재정의하지 않으면 같은 내용의 객체가 다른 버킷으로 가거나, 같은 버킷에서도 다른 객체로 판단되어 **중복 저장되고 조회에 실패**합니다. `equals`를 재정의하면 같은 필드로 `hashCode`도 반드시 재정의합니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 7장(컬렉션 프레임워크 - HashSet)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 숫자가 아닌 값을 해시하려면

[앞 장](/articles/java-hash-index)에서 만든 해시 집합은 정수만 받았습니다. 나머지 연산을 하려면 값이 정수여야 하기 때문입니다. 문자열이나 회원 같은 객체를 넣으려면 먼저 객체를 정수로 바꾸는 방법이 필요합니다. 이 변환을 **해시 함수**, 결과 정수를 **해시 코드**라고 합니다.

::lab(w:strhash)

용어를 정리하면 이렇습니다.

- **해시 함수**: 임의 길이의 데이터를 고정 길이 정수로 바꾸는 함수
- **해시 코드**: 해시 함수가 만든 정수
- **해시 인덱스**: 해시 코드를 배열 크기로 나눈 나머지, 버킷 위치

같은 입력은 항상 같은 해시 코드를 만들어야 하고, 서로 다른 입력이 같은 해시 코드를 만드는 충돌은 피할 수 없습니다.

## 자바의 hashCode()

자바는 모든 객체가 해시 컬렉션에 들어갈 수 있도록 `Object`에 `hashCode()`를 두었습니다. 기본 구현은 객체마다 다른 값을 돌려주므로, 내용이 같으면 같은 객체로 취급하고 싶은 클래스는 직접 재정의해야 합니다. `String`, `Integer` 같은 클래스는 이미 내용 기반으로 재정의되어 있습니다.

`equals`와 동일성·동등성의 차이는 [equals와 동일성·동등성](/articles/java-equality)에서 자세히 다룹니다.

## 직접 만든 해시 집합에 객체 넣기

`Object`를 받도록 해시 집합을 바꾸고 제네릭까지 적용하면 다음과 같습니다.

::lab(w:generic)

이제 회원 객체를 넣어 봅니다. `hashCode`와 `equals`를 어떻게 재정의했느냐에 따라 같은 코드의 결과가 완전히 달라집니다. 네 가지 경우를 따라가 보세요.

::lab(case)

정리하면 **hashCode는 어디서 찾을지**, **equals는 찾은 곳에서 정말 같은지**를 정합니다. 둘 다 있어야 해시 자료 구조가 동작합니다.

::lab(w:member)

## 결과 예측

해시 코드에 관한 자주 헷갈리는 사실을 확인해 보세요. 마지막 예시는 실무에서 찾기 어려운 버그를 만듭니다.

::lab(review)

## 꼬리질문과 해설

### 31을 곱하는 이유는?

홀수 소수라 곱셈 결과가 고르게 퍼지고, `31 * h`는 `(h << 5) - h`로 빠르게 계산할 수 있습니다. 관례적인 선택일 뿐 절대적인 정답은 아닙니다.

### record를 쓰면 직접 재정의하지 않아도 될까?

`record`는 선언한 모든 필드로 `equals`와 `hashCode`를 자동 생성합니다. 필드가 불변이라 해시 키로도 안전합니다. 일부 필드만 비교하고 싶다면 직접 재정의해야 합니다.
