---
slug: "java-linkedlist"
title: "원소를 밀지 않고 맨 앞에 끼워 넣으려면 어떻게 연결해야 할까?"
category: "Java"
summary: "값과 다음 노드의 참조를 묶은 노드를 이어 붙이면 배열처럼 원소를 이동하지 않고도 삽입·삭제할 수 있습니다. 노드 연결과 순회, 끝 노드 찾기, 위치별 추가·삭제 때 참조가 어떻게 바뀌는지와, 배열 리스트와의 빅오 비교, 이중 연결 리스트까지 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["컬렉션", "LinkedList", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - LinkedList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedList.html"]]
section: ["java-mid2", "컬렉션 프레임워크 - LinkedList", 10]
exercise:
  title: 'head → [A] → [B] → [C] 에서 노드 넣고 빼기'
  input: '각 노드는 item과 next 참조를 가짐'
  labels:
  - 연결 상태
  - 바뀐 참조
  - 비용
  scenarios:
  - option: 'addFirst("Z")'
    stages:
    - action: 새 노드 생성
      why: 'Z를 담은 노드를 만듭니다. 아직 아무 노드와도 연결되지 않았습니다.'
      values:
      - 'head→A→B→C, Z(혼자)'
      - '-'
      - '-'
    - action: 'z.next = head'
      why: 새 노드가 기존 첫 노드 A를 가리키게 합니다. 순서가 중요합니다. head를 먼저 바꾸면 A로 가는 길을 잃습니다.
      values:
      - 'head→A→B→C, Z→A'
      - 'Z.next'
      - '-'
    - action: 'head = z'
      why: 'head가 Z를 가리키게 바꾸면 끝입니다. 다른 노드는 하나도 건드리지 않았습니다.'
      values:
      - 'head→Z→A→B→C'
      - 'Z.next, head'
      - O(1)
  - option: 'add(2, "Z") (중간)'
    stages:
    - action: '1번 노드(B)까지 이동'
      why: '넣을 자리의 바로 앞 노드를 알아야 합니다. head에서 next를 따라 index-1번 이동합니다.'
      values:
      - 'head→A→B→C'
      - '-'
      - 'O(n) 탐색'
    - action: 'z.next = prev.next'
      why: 'Z가 B의 다음이던 C를 가리키게 합니다.'
      values:
      - 'A→B→C, Z→C'
      - 'Z.next'
      - 'O(n) 탐색'
    - action: 'prev.next = z'
      why: 'B가 Z를 가리키게 하면 B→Z→C로 이어집니다. 연결 작업 자체는 O(1)이지만 찾아가는 데 O(n)이 걸렸습니다.'
      values:
      - 'head→A→B→Z→C'
      - 'Z.next, B.next'
      - O(n)
  - option: 'removeFirst()'
    stages:
    - action: '삭제 대상 확인'
      why: 'head가 가리키는 A가 대상입니다.'
      values:
      - 'head→A→B→C'
      - '-'
      - '-'
    - action: 'head = head.next'
      why: 'head를 B로 옮기면 A는 더 이상 리스트에서 닿을 수 없습니다.'
      values:
      - 'head→B→C'
      - head
      - '-'
    - action: 'a.next = null; a.item = null'
      why: '떼어 낸 노드의 참조를 정리해 GC가 회수하기 쉽게 합니다. 남은 노드는 이동하지 않았습니다.'
      values:
      - 'head→B→C'
      - 'head, A 정리'
      - O(1)
review:
  title: 연결 리스트 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 끝 노드 찾기
    input: |-
      Node x = head;
      while (x.next != null) x = x.next;
    output: 'x는 마지막 노드'
    explanation: '마지막 노드는 next가 null인 노드입니다. 단일 연결 리스트에서 끝에 추가하려면 이 탐색 때문에 O(n)이 걸립니다.'
  - condition: 'x != null 조건'
    input: |-
      for (Node x = head; x != null; x = x.next)
          System.out.print(x.item);
    output: 'A B C 전부 출력'
    explanation: '조건이 x != null이면 모든 노드를 방문하고, x.next != null이면 마지막 노드에서 멈춥니다. 목적에 따라 조건을 고릅니다.'
  - condition: 연결 순서 실수
    input: |-
      head = newNode;
      newNode.next = head;
    output: '자기 자신을 가리키는 고리'
    explanation: head를 먼저 바꾸면 기존 첫 노드를 잃고, newNode.next가 newNode 자신이 됩니다. 새 노드의 next를 먼저 연결합니다.
  - condition: 'get(index)'
    input: 'linkedList.get(50_000)   // 원소 10만 개'
    output: 노드 5만 번 이동
    explanation: '인덱스로 바로 갈 수 없어 head부터 따라가야 합니다. 자바 LinkedList는 양방향이라 가까운 쪽 끝에서 출발하지만 여전히 O(n)입니다.'
widgets:
  node:
    type: choice
    title: 노드를 연결하는 코드
    options:
    - label: 'Node 클래스'
      tone: info
      code: |-
        class Node<E> {
            E item;
            Node<E> next;
            Node(E item) { this.item = item; }
        }
      note: 값 하나와 다음 노드의 참조를 묶은 작은 객체입니다. 배열처럼 연속된 공간이 아니라 참조로 순서를 표현합니다.
    - label: 수동 연결
      tone: info
      code: |-
        Node<String> head = new Node<>("A");
        head.next = new Node<>("B");
        head.next.next = new Node<>("C");
      note: 첫 노드만 head가 알고 있고 나머지는 앞 노드의 next를 따라가야 도달할 수 있습니다.
    - label: 모든 노드 순회
      tone: ok
      code: |-
        for (Node<String> x = head; x != null; x = x.next) {
            System.out.println(x.item);
        }
      note: next가 null이 될 때까지 따라갑니다. 리스트의 모든 작업은 결국 이 순회의 변형입니다.
    - label: 'toString 직접 구현'
      tone: ok
      code: |-
        public String toString() {
            StringBuilder sb = new StringBuilder("[");
            for (Node<E> x = this; x != null; x = x.next) {
                sb.append(x.item);
                if (x.next != null) sb.append("->");
            }
            return sb.append("]").toString();
        }
      note: 'IDE가 만들어 주는 toString은 next 안의 next까지 중첩 출력해 읽기 어렵습니다. 순회하며 [A->B->C] 형태로 직접 만듭니다.'
  compare:
    type: matrix
    title: 배열 리스트와 연결 리스트의 연산 비용
    rows:
    - 배열 리스트
    - 연결 리스트 (단일)
    - 'LinkedList (이중, tail 보유)'
    cols:
    - 인덱스 조회
    - 앞에 추가·삭제
    - 뒤에 추가·삭제
    - 중간 추가·삭제
    cells:
    - row: 0
      col: 0
      items:
      - O(1)
      tone: ok
      note: 주소 계산으로 바로 접근합니다.
    - row: 0
      col: 1
      items:
      - O(n)
      tone: bad
      note: 모든 원소를 한 칸씩 이동합니다.
    - row: 0
      col: 2
      items:
      - O(1)
      tone: ok
      note: 'size 위치에 넣기만 합니다(가끔 확장).'
    - row: 0
      col: 3
      items:
      - O(n)
      tone: warn
      note: 위치는 O(1)로 찾지만 뒤 원소 이동이 O(n)입니다. 다만 메모리 연속 복사라 실제로는 빠른 편입니다.
    - row: 1
      col: 0
      items:
      - O(n)
      tone: bad
      note: head부터 next를 따라가야 합니다.
    - row: 1
      col: 1
      items:
      - O(1)
      tone: ok
      note: head 참조만 바꿉니다.
    - row: 1
      col: 2
      items:
      - O(n)
      tone: bad
      note: 마지막 노드를 찾으려면 끝까지 순회해야 합니다.
    - row: 1
      col: 3
      items:
      - O(n)
      tone: warn
      note: 위치를 찾는 데 O(n), 연결 변경은 O(1)입니다.
    - row: 2
      col: 0
      items:
      - O(n)
      tone: bad
      note: 가까운 끝에서 출발해 최대 n/2번 이동하지만 여전히 O(n)입니다.
    - row: 2
      col: 1
      items:
      - O(1)
      tone: ok
      note: first 참조로 바로 처리합니다.
    - row: 2
      col: 2
      items:
      - O(1)
      tone: ok
      note: 마지막 노드를 last로 들고 있어 끝 작업도 O(1)입니다.
    - row: 2
      col: 3
      items:
      - O(n)
      tone: warn
      note: 찾아가는 비용이 남습니다.
pitfalls:
- title: 참조 연결 순서 실수
  symptom: 노드가 사라지거나 무한 루프가 생깁니다.
  cause: 기존 연결을 끊는 대입을 새 연결보다 먼저 했습니다.
  fix: 새 노드의 next를 먼저 연결하고, 그다음 앞 노드나 head를 바꿉니다.
- title: 'LinkedList에서 get(i) 반복'
  symptom: 'for (i...) list.get(i) 루프가 데이터가 많아지면 매우 느립니다.'
  cause: 'get(i)가 매번 O(n)이라 전체가 O(n²)입니다.'
  fix: 향상된 for문이나 Iterator로 순회합니다.
quiz:
- q: 단일 연결 리스트에서 O(1)인 연산은?
  options:
  - get(index)
  - 맨 앞에 추가
  - 맨 끝에 추가 (tail 참조 없음)
  answer: 1
  why: 맨 앞 추가는 head 참조만 바꾸면 됩니다. 끝 추가는 tail 참조가 없으면 끝까지 순회해야 합니다.
- q: 자바 LinkedList가 앞과 뒤 모두 O(1)인 이유는?
  options:
  - 내부에 배열을 쓰기 때문
  - 이중 연결 리스트이고 first와 last 참조를 모두 가지기 때문
  - 원소를 정렬해 두기 때문
  answer: 1
  why: 각 노드에 prev와 next가 있고, 리스트가 양 끝 노드를 들고 있습니다.
checks:
- '노드 = 값 + 다음 노드 참조, 순서는 참조로 표현'
- '맨 앞 추가·삭제 O(1), 인덱스 조회 O(n)'
- '중간 작업은 찾는 데 O(n), 연결 변경은 O(1)'
- '연결 변경은 새 노드 next를 먼저'
- '자바 LinkedList는 이중 연결 + first/last'
---

> **짧은 답변 가이드**  
> 연결 리스트는 값과 **다음 노드의 참조**를 묶은 노드를 이어 붙여 순서를 표현합니다. 맨 앞에 넣을 때는 새 노드가 기존 첫 노드를 가리키게 하고 `head`만 바꾸면 되므로 원소 이동 없이 O(1)입니다. 대신 인덱스로 바로 갈 수 없어서 조회와 중간 위치 찾기는 O(n)입니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 4장(컬렉션 프레임워크 - LinkedList)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 배열 리스트의 단점

[배열 리스트](/articles/java-arraylist)는 내부 배열 때문에 두 가지 낭비가 있습니다. 용량을 넉넉히 잡아 두므로 쓰지 않는 칸이 생기고, 앞쪽에 넣거나 빼면 뒤 원소를 모두 옮겨야 합니다. 필요한 만큼만 공간을 만들고, 이동 없이 끼워 넣을 수는 없을까요?

## 노드와 연결

해답은 원소마다 작은 객체(노드)를 만들고, 각 노드가 다음 노드를 참조하게 하는 것입니다. 순서는 메모리 위치가 아니라 참조가 정합니다. 노드를 만들고 순회하는 기본 코드를 눌러 보세요.

::lab(w:node)

## 연결 리스트 직접 만들기

리스트 클래스는 첫 노드(`head`)와 원소 수(`size`)만 가지고 있으면 됩니다. 나머지 기능은 모두 "필요한 위치까지 따라간 뒤 참조를 바꾸는" 같은 패턴입니다.

```java
public class SimpleLinkedList<E> {
    private Node<E> head;
    private int size;

    public void add(E e) {               // 끝에 추가
        Node<E> node = new Node<>(e);
        if (head == null) head = node;
        else getLastNode().next = node;
        size++;
    }

    private Node<E> getLastNode() {
        Node<E> x = head;
        while (x.next != null) x = x.next;
        return x;
    }

    private Node<E> getNode(int index) {
        Node<E> x = head;
        for (int i = 0; i < index; i++) x = x.next;
        return x;
    }
}
```

`getNode(index)`가 O(n)이라 `get`, `set`, 중간 `add`, `remove` 모두 이 비용을 물려받습니다. 위치별로 참조가 어떻게 바뀌는지 따라가 보세요.

::lab(case)

## 배열 리스트와 비교

두 리스트는 서로 반대쪽에서 강합니다. 표의 칸을 눌러 이유를 확인해 보세요.

::lab(w:compare)

자바가 제공하는 `LinkedList`는 우리가 만든 것과 달리 **이중 연결 리스트**입니다. 노드가 이전 노드(`prev`)도 가리키고, 리스트가 첫 노드와 마지막 노드를 모두 들고 있어서 양 끝 작업이 모두 O(1)이고 뒤에서부터 거꾸로 순회할 수도 있습니다. 이 성질 덕분에 큐나 덱으로도 쓸 수 있습니다.

## 결과 예측

순회 조건과 연결 순서처럼 작은 차이로 결과가 크게 바뀌는 코드를 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 이론상 중간 삽입은 둘 다 O(n)인데 무엇이 빠를까?

이론은 같지만 실제로는 보통 배열 리스트가 더 빠릅니다. 배열 리스트는 연속된 메모리를 한 번에 복사하므로 CPU 캐시와 잘 맞고, 연결 리스트는 노드가 메모리 곳곳에 흩어져 있어 따라갈 때마다 캐시 미스가 납니다. 실측 비교는 다음 장 [List 추상화와 성능 비교](/articles/java-list-interface)에서 다룹니다.

### 노드 하나의 메모리 비용은?

값 참조 외에 next(이중이면 prev까지) 참조와 객체 헤더가 붙습니다. 원소 수가 같으면 연결 리스트가 배열 리스트보다 메모리를 더 많이 쓰는 경우가 대부분입니다.
