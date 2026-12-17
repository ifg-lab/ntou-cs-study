"use strict";

// Run before publishing changes to the archive or to chapter page numbers.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const slides = new Map();
const env = vm.createContext({
  StudySite: { registerCourse(course) { slides.set(course.id, new Set(course.slides.map(s => s.page))); } }
});
function load(file) {
  const filename = join(__dirname, "..", "assets", file + ".js");
  vm.runInContext(readFileSync(filename, "utf8"), env, { filename });
}
for (const file of ["catalog", "exam-coverage", "midterm-2026", "past-exam-data",
  "exam-transcripts", "exam-solutions", "exam-topics", "studio-bilingual", "past-exams"]) load(file);

const { studyCatalog, examSyllabus, examConcepts, examPartSteps, examPartTables, examReviewHome,
  examReviewPages, examCountForChapter, detailedExamSolutions, detailedExamWork, StudyPastExams,
  papers, examItemsForPaper, indexExamReadingLinks } = vm.runInContext(`({
    studyCatalog, examSyllabus, examConcepts, examPartSteps, examPartTables, examReviewHome,
    examReviewPages, examCountForChapter, detailedExamSolutions, detailedExamWork, StudyPastExams,
    papers: [studyMidterm2026, ...studyPastExams], examItemsForPaper, indexExamReadingLinks
  })`, env);
const chapters = new Map(studyCatalog.map(course => [Number(course.number), course]));
for (const course of studyCatalog) if (!course.pending) load(course.id + "/data");

const seen = new Set();
const concepts = new Set(examConcepts.flatMap(([, , refs]) => refs));
let parts = 0;
for (const paper of papers) {
  for (const item of examItemsForPaper(paper)) {
    const id = paper.id + "/" + item.number;
    assert.ok(!seen.has(id) && concepts.has(id), id + " duplicated or missing from topics");
    seen.add(id);
    const mapping = examSyllabus.get(id);
    assert.ok(mapping?.subject && mapping.locations.length, id + " missing chapter");
    const locations = new Set();
    const labels = (item.parts ?? []).map(([part]) => part);
    const solution = paper.items ? item : {
      ...detailedExamSolutions[paper.id][item.number], ...detailedExamWork[paper.id]?.[item.number]
    };
    assert.ok(item.title && item.prompt && solution.steps?.length, id + " missing prompt or solution");
    for (const { lecture, page, ranges, reading } of mapping.locations) {
      const pages = slides.get(chapters.get(lecture)?.id);
      assert.ok(!locations.has(lecture) && pages?.has(page), id + " duplicate chapter or bad page");
      locations.add(lecture);
      assert.ok(reading.some(([a, b]) => a <= page && page <= b), id + " unlinked main page");
      for (const [a, b, part] of [...ranges, ...reading]) {
        assert.ok(a <= b && (!part || labels.includes(part)), id + " bad range or part " + part);
        for (let n = a; n <= b; n++) assert.ok(pages.has(n), id + " missing slide " + n);
      }
    }
    for (const label of labels) {
      const ref = id + "/" + label;
      parts++;
      const home = examReviewHome(ref);
      assert.ok(home && examReviewPages(ref, home.lecture).length, ref + " missing review page");
      const steps = examPartSteps[id]?.[label];
      assert.ok(steps?.length && steps.every(i => solution.steps[i]), ref + " missing steps");
      for (const i of examPartTables[id]?.[label] ?? []) assert.ok(solution.tables?.[i], ref + " missing table");
    }
  }
}
assert.deepEqual(new Set(examSyllabus.keys()), seen);
assert.deepEqual(concepts, seen);
const related = indexExamReadingLinks(papers);
for (const [number, chapter] of chapters) {
  if (chapter.pending) continue;
  const questions = new Set((related.get(number) ?? []).map(r => r.paper.id + "/" + r.number));
  assert.ok(questions.size, chapter.label + " empty");
  assert.equal(questions.size, examCountForChapter(number));
  console.log(chapter.label, questions.size);
}
const booklet = StudyPastExams.bookletIndex();
for (const [number, page] of [[7, 28], [8, 10], [9, 47]]) {
  const ref = "2025-final/" + number;
  const { lecture } = examReviewHome(ref);
  assert.equal(chapters.get(lecture).chapter, 8, ref);
  assert.equal(examReviewPages(ref, lecture)[0], page, ref);
  assert.deepEqual(Array.from(booklet.find(q => q.paper === "2025-final" && q.number === number).chapters),
    [chapters.get(lecture).id], ref);
}
console.log(papers.length + " papers, " + seen.size + " questions, " + parts + " subparts verified.");
