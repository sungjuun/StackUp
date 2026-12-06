with c as (insert into categories(name) values ('Network') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body$ {
 "title":"DNS에서 IPv6 주소 찾기",
 "summary":"도메인 이름에 연결된 IPv6 주소를 확인할 때 어떤 레코드를 조회할지 배웁니다.",
 "minutes":3,"level":"입문",
 "concept":"DNS는 이름과 여러 종류의 정보를 연결합니다. A 레코드는 IPv4 주소를, AAAA 레코드는 128비트 IPv6 주소를 담습니다. 같은 이름에 여러 주소가 연결될 수 있습니다.",
 "example":"IPv4에서는 열리는 사이트가 IPv6에서만 실패한다면 해당 이름의 AAAA 응답을 살펴보고 예상한 주소와 일치하는지 확인합니다.",
 "caution":"주소를 조회할 수 있어도 해당 서버까지의 연결이 보장되지는 않습니다. DNS 응답과 실제 연결 성공을 구분하세요.",
 "source":"https://www.rfc-editor.org/rfc/rfc3596.html",
 "kind":"SINGLE","question":"호스트의 IPv6 주소 자체를 담는 DNS 레코드 유형은 무엇일까요?",
 "options":["A","AAAA","CNAME"],"answer":"AAAA",
 "explanation":"AAAA 레코드 하나는 IPv6 주소 하나를 저장합니다. 같은 호스트에 주소가 여러 개라면 여러 레코드가 반환될 수 있습니다.",
 "reasons":["A는 IPv4 주소를 저장합니다.","AAAA는 IPv6 주소를 저장합니다.","CNAME은 다른 이름을 가리키는 별칭입니다."]
}$body$::jsonb from l;
