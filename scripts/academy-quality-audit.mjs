
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const catalogPath = path.join(root, "lib/academy-catalog.ts");
const pathwaysPath = path.join(root, "lib/academy-pathways.ts");
const schemaPath = path.join(root, "prisma/schema.prisma");
const read = (file) => fs.readFileSync(file, "utf8");
const source = (file) => ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const unwrap = (node) => {
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) node = node.expression;
  return node;
};
const propName = (node) => node.name && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) ? node.name.text : "";
const literal = (node) => {
  node = unwrap(node);
  if (!node) return undefined;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const result = {};
    for (const entry of node.properties) if (ts.isPropertyAssignment(entry)) result[propName(entry)] = literal(entry.initializer);
    return result;
  }
  return undefined;
};
const findConstArray = (file, name) => {
  const sf = source(file);
  for (const statement of sf.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText(sf) === name) {
        const value = unwrap(declaration.initializer);
        return value && ts.isArrayLiteralExpression(value) ? value.elements : [];
      }
    }
  }
  return [];
};
const words = (value) => String(value || "").toLowerCase().match(/[a-z0-9]{3,}/g) || [];
const compact = (values) => [...new Set(values.map((v) => String(v || "").trim()).filter(Boolean))];
const errors = [];
const warnings = [];
const courses = findConstArray(catalogPath, "ACADEMY_COURSES")
  .map((node) => literal(node))
  .filter((course) => course && course.published === true);
const ids = new Set();
const courseResults = [];
let totalLessons = 0;
let totalQuestions = 0;
let totalWords = 0;
let coursesWithTraceableSources = 0;

if (courses.length === 0) errors.push("No published base subjects were found in the course catalog.");

for (const course of courses) {
  const label = course.title || course.id || "Untitled course";
  if (!course.id || !course.title) errors.push(`${label}: missing stable course ID or title.`);
  if (ids.has(course.id)) errors.push(`${label}: duplicate course ID ${course.id}.`);
  ids.add(course.id);
  const lessons = Array.isArray(course.lessons) ? course.lessons : [];
  const questions = Array.isArray(course.questions) ? course.questions : [];
  totalLessons += lessons.length;
  totalQuestions += questions.length;
  const lessonTitles = compact(lessons.map((lesson) => lesson.title));
  const lessonText = lessons.flatMap((lesson) => Array.isArray(lesson.content) ? lesson.content : []);
  const body = lessonText.join("\n");
  const courseWords = words([course.description, ...lessonTitles, ...lessonText].join(" ")).length;
  totalWords += courseWords;
  const sourceMarkers = /https?:\/\/|doi\s*:|doi\.org\/|isbn\s*:|bibliograph|reference list|further reading|reading list/i.test(body);
  if (sourceMarkers) coursesWithTraceableSources += 1;
  const questionIds = new Set();
  const stopWords = new Set(["the", "and", "for", "with", "basics", "basic", "fundamentals", "skills", "course", "introduction", "to", "of", "in"]);
  const promptWords = words(course.title).filter((term) => term.length > 3 && !stopWords.has(term));
  const covered = questions.filter((q) => {
    const prompt = String(q.prompt || "").toLowerCase();
    return promptWords.some((term) => term.length > 4 && prompt.includes(term));
  }).length;
  const issues = [];
  if (questions.length && covered / questions.length < 0.4) {
    warnings.push(`${label}: less than 40% of assessment prompts contain exact subject-title terms; human subject review is required.`);
  }
  if (lessons.length < 3) issues.push(`only ${lessons.length} lessons (minimum 3)`);
  if (lessonTitles.length !== lessons.length) issues.push("missing or duplicate lesson titles");
  if (lessonText.some((item) => String(item).trim().length < 20)) issues.push("one or more lesson content items are too short");
  if (courseWords < 900) issues.push(`thin source material (${courseWords} words; review threshold 900)`);
  if (questions.length < 4) issues.push(`only ${questions.length} assessment questions (minimum 4)`);
  for (const q of questions) {
    if (!q.id || questionIds.has(q.id)) issues.push("missing or duplicate question ID");
    questionIds.add(q.id);
    if (!Array.isArray(q.options) || q.options.length < 2 || !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= q.options.length) issues.push(`invalid options or answer key in ${q.id || "question"}`);
    if (!String(q.explanation || "").trim()) issues.push(`missing explanation in ${q.id || "question"}`);
  }
  if (!sourceMarkers) warnings.push(`${label}: no identifiable bibliography/reference marker or source link found in lesson text; verify a real reading list manually.`);
  if (questions.length && covered / questions.length < 0.5) warnings.push(`${label}: fewer than half of question prompts visibly contain course-specific terms; inspect assessment relevance.`);
  if (issues.length) errors.push(`${label}: ${issues.join("; ")}.`);
  courseResults.push({ id: course.id, title: label, category: course.category, lessons: lessons.length, questions: questions.length, wordCount: courseWords, sourceMarkerFound: sourceMarkers, subjectTermQuestionCoverage: questions.length ? Number((covered / questions.length).toFixed(2)) : 0, structuralIssues: issues });
}

const stages = findConstArray(pathwaysPath, "STAGES").length;
const pathwaySource = source(pathwaysPath);
const stageUnitDeclaration = pathwaySource.statements.filter(ts.isVariableStatement).flatMap((statement) => [...statement.declarationList.declarations]).find((declaration) => declaration.name.getText(pathwaySource) === "STAGE_UNIT_TITLES");
const stageUnitValue = stageUnitDeclaration ? literal(stageUnitDeclaration.initializer) : undefined;
const stageUnitCounts = stageUnitValue && typeof stageUnitValue === "object"
  ? Object.entries(stageUnitValue).map(([stage, titles]) => ({ stage, count: Array.isArray(titles) ? titles.length : 0, unique: Array.isArray(titles) && new Set(titles.map((title) => String(title).toLowerCase())).size === titles.length }))
  : [];
const units = stageUnitCounts.length === stages && stageUnitCounts.every((entry) => entry.count === 6 && entry.unique) ? 6 : 0;
const templates = findConstArray(pathwaysPath, "ASSESSMENT_TEMPLATES").length;
if (stages !== 5) errors.push(`Expected five programme stages; found ${stages}.`);
if (units !== 6) errors.push("Each of the five programme stages must define six unique stage-specific unit titles.");
if (templates !== 0) errors.push(`Shared generic assessment templates must not be used; found ${templates}.`);

const pathwayText = read(pathwaysPath);
const schemaText = read(schemaPath);
const sharedTemplateAssessment = /ASSESSMENT_TEMPLATES/.test(pathwayText);
const genericAssessmentGeneration = /function\s+buildFocusedStageBank\s*\(/.test(pathwayText) ||
  /const\s+choices\s*=\s*\[answer,/.test(pathwayText) ||
  /const\s+labels\s*=\s*\[["']Certificate foundation["']/.test(pathwayText);
const subjectAuthoredAssessment = /subject\.questions/.test(pathwayText);
const sharedStageUnitTitles = /const UNIT_TITLES\s*=\s*\[/.test(pathwayText) || !stageUnitValue || stageUnitCounts.length !== stages || stageUnitCounts.some((entry) => entry.count !== 6 || !entry.unique);
const inheritedStageAssessmentBank = /const sourceQuestions\s*=\s*Array\.isArray\(subject\.questions\)/.test(pathwayText);
const stageQuestionBankSubjectIds = [...new Set(
  [...pathwayText.matchAll(/subject\.id\s*===\s*["']([^"']+)["']\s*\?\s*([A-Za-z0-9_]*(?:StageQuestions|_STAGE_QUESTIONS))/g)].map((match) => match[1]),
)];
const stageSpecificAssessmentAuthoring = stageQuestionBankSubjectIds.length > 0;
const persistedProjectWorkflow = /model\s+AcademyProjectSubmission\s*\{/.test(schemaText) && /model\s+AcademyProjectReview\s*\{/.test(schemaText);
const reviewerGovernance = /model\s+AcademyAcademicReviewer\s*\{/.test(schemaText) && /model\s+AcademyAcademicSignoff\s*\{/.test(schemaText);
const hasStructuredBibliography = /model\s+AcademyAcademicReference\s*\{/.test(schemaText);
const blockers = [];
const coursesApi = read(path.join(root, "app/api/academy/courses/route.ts"));
const projectApi = read(path.join(root, "app/api/academy/projects/route.ts"));
const reviewerProjectApi = read(path.join(root, "app/api/academy/reviewer/projects/route.ts"));
const reviewerSignoffApi = read(path.join(root, "app/api/academy/reviewer/signoffs/route.ts"));
const assessmentApi = read(path.join(root, "app/api/academy/assessment/route.ts"));
if (!coursesApi.includes("buildAcademyPathwayCourses")) errors.push("The learner catalogue API does not expose all five generated programme stages.");
if (!projectApi.includes("originalityConfirmed") || !projectApi.includes("evidenceUrls")) errors.push("Practical project submission is missing originality or evidence validation.");
if (!reviewerProjectApi.includes("subjectKnowledge") || !reviewerProjectApi.includes("totalScore < 75")) errors.push("Practical project rubric or 75-point approval threshold is missing.");
if (/attempts:\s*\{\s*where:\s*\{\s*passed:\s*true/.test(reviewerProjectApi)) errors.push("Reviewer approval filters out failed attempts and may ignore a newer failed knowledge assessment.");
if (!/attempts:\s*\{\s*orderBy:\s*\{\s*createdAt:\s*"desc"\s*\},\s*take:\s*1\s*\}/.test(reviewerProjectApi)) errors.push("Reviewer approval must inspect the learner latest assessment attempt, regardless of pass/fail status.");
if (!reviewerSignoffApi.includes("criteriaKeys") || !reviewerSignoffApi.includes("verifiedSources < 3")) errors.push("Academic sign-off is missing mandatory criteria or verified-source threshold.");
if (assessmentApi.includes("tx.academyCompletion.create")) errors.push("Knowledge assessment must not independently issue a new course completion record.");
if (sharedTemplateAssessment) blockers.push("Generated programme assessments still use a shared generic template bank; remove it and use subject-authored assessment items.");
if (genericAssessmentGeneration) blockers.push("Generated programme assessments contain a generic question-generation helper or repeated answer-choice template; replace these with independently authored, subject-specific questions, plausible distractors and explanations.");
if (!subjectAuthoredAssessment) blockers.push("Generated programme assessments are not sourced from each subject-authored question bank.");
if (sharedStageUnitTitles) blockers.push("All programme stages are generated from one shared six-unit title scaffold; subject-linked notes do not prove six independently developed stage-specific units.");
if (stageQuestionBankSubjectIds.length < courses.length) blockers.push(`Only ${stageQuestionBankSubjectIds.length}/${courses.length} subjects have explicitly mapped stage-specific assessment banks; the remaining subjects fall back to the base question bank with level framing. Author and validate five genuinely stage-specific question sets, worked solutions and marking guidance for every subject.`);
if (!persistedProjectWorkflow) blockers.push("No persisted project-submission and assessor-review workflow exists in the Prisma schema.");
if (!reviewerGovernance) blockers.push("No structured academic reviewer registry and stage sign-off record exists in the Prisma schema.");
if (!hasStructuredBibliography) blockers.push("No structured, verifiable subject bibliography/reference model exists.");
if (coursesWithTraceableSources < courses.length) blockers.push(`Only ${coursesWithTraceableSources}/${courses.length} base subjects contain embedded source markers. Populate and independently verify structured references for every subject and programme stage.`);
blockers.push("The automated audit checks structure and evidence indicators; it cannot certify factual accuracy, pedagogical suitability, professional safety or expert approval.");

const report = {
  generatedAt: new Date().toISOString(),
  repository: "coreviaholdingsltd-prog/corevia-network",
  auditType: "source-structure-and-academic-readiness",
  counts: { publishedBaseSubjects: courses.length, programmeStages: stages, subjectStageCombinations: courses.length * stages, generatedUnitsPerStage: units, genericAssessmentTemplates: templates, genericAssessmentGenerationDetected: genericAssessmentGeneration, sharedStageUnitTitleScaffold: sharedStageUnitTitles, inheritedStageAssessmentBank, stageSpecificAssessmentAuthoring, subjectsWithStageSpecificAssessmentBanks: stageQuestionBankSubjectIds.length, stageSpecificAssessmentSubjectIds: stageQuestionBankSubjectIds, sourceLessons: totalLessons, sourceQuestions: totalQuestions, sourceWords: totalWords, subjectsWithSourceMarkers: coursesWithTraceableSources },
  structuralStatus: errors.length ? "FAILED" : "PASSED",
  academicApprovalStatus: "BLOCKED",
  errors,
  warnings,
  blockers,
  courses: courseResults,
};
const outDir = path.join(root, "artifacts");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "academy-quality-audit.json"), JSON.stringify(report, null, 2) + "\n");
const markdown = [
  "# Corevia Academy automated quality audit",
  "",
  `Generated: ${report.generatedAt}`,
  "",
  `- Published subjects: **${courses.length}**`,
  `- Programme stages per subject: **${stages}**`,
  `- Subject-stage combinations: **${courses.length * stages}**`,
  `- Source lessons/questions: **${totalLessons}/${totalQuestions}**`,
  `- Source words: **${totalWords.toLocaleString("en-US")}**`,
  `- Shared stage unit-title scaffold detected: **${sharedStageUnitTitles ? "Yes — requires stage-specific development" : "No"}**`,
  `- Stage assessments inherit base question bank: **${inheritedStageAssessmentBank ? "Yes — requires level-specific assessment authoring" : "No"}**`,
  `- Generic question-generation pattern detected: **${genericAssessmentGeneration ? "Yes — release blocker" : "No"}**`,
  `- Subjects with explicitly mapped stage-specific assessment banks: **${stageQuestionBankSubjectIds.length}/${courses.length}**`,
  `- Subjects with source markers: **${coursesWithTraceableSources}/${courses.length}**`,
  `- Structural checks: **${report.structuralStatus}**`,
  "- Academic approval: **BLOCKED — not an accreditation or expert-review certificate**",
  "",
  "## Release blockers",
  ...blockers.map((item) => `- [ ] ${item}`),
  "",
  "## Structural errors",
  ...(errors.length ? errors.map((item) => `- ${item}`) : ["- None detected."]),
  "",
  "## Subject-level source audit",
  "| Subject | Lessons | Questions | Source words | Source marker | Question coverage | Structural issues |",
  "|---|---:|---:|---:|---|---:|---|",
  ...courseResults.map((course) => `| ${course.title.replaceAll("|", "\\|")} | ${course.lessons} | ${course.questions} | ${course.wordCount} | ${course.sourceMarkerFound ? "Found — verify" : "Not found"} | ${Math.round(course.subjectTermQuestionCoverage * 100)}% | ${course.structuralIssues.length ? course.structuralIssues.join("; ").replaceAll("|", "\\|") : "None"} |`),
  "",
  "This report is an automated source-level diagnostic. Human subject review remains mandatory before a paid programme is approved.",
  "",
].join("\n");
fs.writeFileSync(path.join(outDir, "academy-quality-audit.md"), markdown);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(markdown);
if (errors.length) process.exitCode = 1;
if (process.argv.includes("--release-gate") && (errors.length || blockers.length)) process.exitCode = 1;
