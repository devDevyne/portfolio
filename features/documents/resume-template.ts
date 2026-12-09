function tableSection(
  heading: string,
  columns: string[],
  rows: number,
  labels: string[] = [],
) {
  const header = columns.map(column => `<th scope="col">${column}</th>`).join("");
  const body = Array.from({ length: rows }, (_, index) => {
    const label = labels[index];
    const first = label ? `<th scope="row">${label}</th>` : "<td></td>";
    return "<tr>" + first + "<td></td>".repeat(columns.length - 1) + "</tr>";
  }).join("\n");

  return `## ${heading}

<table>
<thead><tr>${header}</tr></thead>
<tbody>
${body}
</tbody>
</table>`;
}

function projectSection(order: number) {
  return `## 프로젝트 경험 ${order}

<table>
<tbody>
<tr><th scope="row">PROJECT 0${order}</th><td colspan="3"></td></tr>
<tr><th scope="row">수행 기간</th><td></td><th scope="row">프로젝트 구분</th><td></td></tr>
<tr><th scope="row">참여 인원 · 역할</th><td></td><th scope="row">나의 기여도</th><td></td></tr>
<tr><th scope="row">주요 사용 기술</th><td colspan="3"></td></tr>
<tr><th scope="row">프로젝트 개요</th><td colspan="3"></td></tr>
<tr><th scope="row">담당 업무 및 수행 내용</th><td colspan="3"></td></tr>
<tr><th scope="row">문제 해결 경험</th><td colspan="3"></td></tr>
<tr><th scope="row">성과 및 결과</th><td colspan="3"></td></tr>
<tr><th scope="row">결과물 링크</th><td colspan="3"></td></tr>
</tbody>
</table>`;
}

export const resumeTemplate = [
  '<p id="resume-template-caption" lang="en">RESUME</p>',
  `## 인적사항

<table>
<tbody>
<tr><td rowspan="6" align="center">사진</td><th scope="row">성명 (국문)</th><td></td><th scope="row">성명 (영문)</th><td></td></tr>
<tr><th scope="row">생년월일</th><td></td><th scope="row">연락처</th><td></td></tr>
<tr><th scope="row">이메일</th><td colspan="3"></td></tr>
<tr><th scope="row">주소</th><td colspan="3"></td></tr>
<tr><th scope="row">희망 직무</th><td colspan="3"></td></tr>
<tr><th scope="row">GitHub·블로그</th><td></td><th scope="row">포트폴리오</th><td></td></tr>
</tbody>
</table>`,
  tableSection("학력사항", ["재학 기간", "학교명", "전공 (복수/부전공)", "졸업 구분", "학점"], 2),
  tableSection("자격증", ["취득일", "자격증명", "발급기관", "등급 / 자격번호"], 2),
  tableSection("어학 능력", ["언어", "시험명", "점수 / 등급", "취득일", "회화 수준"], 2),
  tableSection("경력사항", ["근무 기간", "회사명", "부서 / 직급", "담당 업무"], 3),
  tableSection("교육사항", ["교육 기간", "교육 과정명", "교육 기관", "시간", "주요 학습 내용"], 4),
  tableSection("보유 기술 (Skill Summary)", ["분야", "기술 스택", "숙련도"], 5,
    ["Language", "Framework / Library", "Cloud / Infra", "Data / AI", "Tool / 협업"]),
  projectSection(1),
  projectSection(2),
  tableSection("일 경험 · 대외활동 · 수상", ["기간", "구분", "활동명 / 기관", "주요 내용 및 얻은 역량"], 5),
  `## 기타 사항

<table>
<tbody>
<tr><th scope="row">병역</th><td></td><th scope="row">보훈 대상</th><td></td></tr>
</tbody>
</table>

<p align="center">위에 기재한 사항은 사실과 틀림없음을 확인합니다.</p>
<p align="center">20　 년　 월　 일</p>`,
  `<h2 id="resume-template-cover-title">자기소개서</h2>

<table id="resume-template-cover">
<tbody>
<tr><td></td></tr>
</tbody>
</table>`,
].join("\n\n") + "\n";
