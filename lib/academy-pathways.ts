import type { AcademyCourse } from "@/lib/academy-catalog";
import { getSubjectCurriculum, getSubjectStageExtension } from "@/lib/academy-subject-content";

type ProgrammeStage = {
  label: "Certificate" | "Diploma" | "Degree" | "Masters" | "PhD";
  learnerLabel: string;
  priceKsh: number;
  focus: string;
  outcome: string;
  project: string;
  research: string;
  verb: string;
  depth: string;
};

const STAGES: ProgrammeStage[] = [
  { label: "Certificate", learnerLabel: "Certificate", priceKsh: 1500, focus: "foundational concepts, essential terminology, safe procedures and guided practical competence", outcome: "accurately explain key principles and complete a defined task using a supplied procedure", project: "a guided practical demonstration with annotated evidence and a short reflection", research: "use introductory textbooks, authoritative guidance and trustworthy sources; distinguish evidence from assumption", verb: "explain and demonstrate", depth: "accurate foundational understanding and reliable execution" },
  { label: "Diploma", learnerLabel: "Diploma", priceKsh: 3500, focus: "technical application, workflow planning, troubleshooting, documentation and quality control", outcome: "independently plan and deliver a multi-step task, justify choices and document quality checks", project: "an independently planned case study with a working output, records, risk review and improvement plan", research: "compare methods, assess source quality and support recommendations with relevant evidence", verb: "apply, implement and troubleshoot", depth: "independent applied competence and defensible professional decisions" },
  { label: "Degree", learnerLabel: "Degree", priceKsh: 7500, focus: "disciplinary theory, analytical frameworks, research literacy, evidence-based decisions and integrated practice", outcome: "analyse a complex case, apply a suitable framework, evaluate alternatives and defend a reasoned conclusion", project: "a substantial applied project with a structured report, analysis, evidence and evaluation", research: "form a focused research question, critically evaluate relevant literature and justify a suitable methodology", verb: "analyse, evaluate and justify", depth: "integrated theoretical understanding, critical analysis and research-informed practice" },
  { label: "Masters", learnerLabel: "Masters", priceKsh: 12500, focus: "advanced critical analysis, specialist literature, strategic design, complex problem-solving and research synthesis", outcome: "critically compare competing approaches, design an advanced solution and evaluate limitations, impact and implementation", project: "an advanced capstone with a strategy, implementation plan, evaluation framework and critical reflection", research: "synthesise specialist literature, justify research design, interpret evidence and acknowledge methodological limitations", verb: "critically synthesise, design and evaluate", depth: "advanced independent judgement, specialist insight and rigorous evaluation" },
  { label: "PhD", learnerLabel: "Doctoral Research Preparation", priceKsh: 20000, focus: "original inquiry, research-gap identification, rigorous methodology, independent scholarship and contribution to knowledge", outcome: "develop and defend an original, evidence-led contribution while documenting ethics, limitations and reproducibility", project: "a substantial original research portfolio, thesis-style report, contribution statement and oral defence presentation", research: "map and critique prior scholarship, establish a defensible gap, justify a rigorous method and present a scrutinizable contribution", verb: "investigate, contribute and defend", depth: "doctoral-level originality, methodological rigour and independent scholarly contribution" },
];

const STAGE_UNIT_TITLES: Record<ProgrammeStage["label"], string[]> = {
  Certificate: [
    "Essential vocabulary and first principles",
    "Recognising core tools and safe procedures",
    "Guided practice and routine task completion",
    "Responsible use, privacy and basic quality checks",
    "Demonstration of foundational subject skills",
    "Reflection, communication and next learning steps",
  ],
  Diploma: [
    "Technical concepts and operational workflows",
    "Selecting tools, methods and work procedures",
    "Independent application and systematic troubleshooting",
    "Professional standards, risk controls and quality records",
    "Applied casework and documented practical delivery",
    "Evaluation, client communication and process improvement",
  ],
  Degree: [
    "Disciplinary theory and analytical frameworks",
    "Comparative methods, models and specialist resources",
    "Complex case analysis and evidence-based decisions",
    "Ethical reasoning, governance and methodological quality",
    "Integrated applied project and research report",
    "Critical evaluation, synthesis and scholarly communication",
  ],
  Masters: [
    "Advanced concepts and specialist debates",
    "Critical appraisal of methods and strategic approaches",
    "Complex intervention design and systems evaluation",
    "Research ethics, governance and advanced quality assurance",
    "Strategic capstone, implementation and impact assessment",
    "Critical synthesis, limitations and professional leadership",
  ],
  PhD: [
    "Research foundations and the scholarly knowledge frontier",
    "Original inquiry, theory construction and methodological choice",
    "Research design, analysis and reproducibility",
    "Research ethics, integrity and defensible scholarly practice",
    "Original contribution, thesis development and validation",
    "Contribution defence, dissemination and future research agenda",
  ],
};



function compactUnique(values: string[], limit: number): string[] {
  const seen = new Set<string>();
  const output: string[] = [];
  for (const raw of values) {
    const value = raw.replace(/\s+/g, " ").trim();
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    output.push(value);
    if (output.length >= limit) break;
  }
  return output;
}

function sourceMaterial(subject: AcademyCourse): string[] {
  // Reuse the original course's own lesson material so the advanced pathway
  // builds on actual subject content rather than only reusing lesson headings.
  return compactUnique(
    subject.lessons.flatMap((lesson) => [
      lesson.title,
      ...(Array.isArray(lesson.content) ? lesson.content : []),
    ]),
    120,
  );
}

function buildLessons(subject: AcademyCourse, stage: ProgrammeStage, stageIndex: number) {
  const originalLessons = subject.lessons;
  const sourceNotes = sourceMaterial(subject);
  const subjectCurriculum = getSubjectCurriculum(subject.id);
  const topicTitles = compactUnique(
    originalLessons.map((lesson) => lesson.title),
    12,
  );
  const topics = topicTitles.length ? topicTitles : [subject.title, "Disciplinary methods", "Applied practice", "Evaluation"];
  const sourceNote = (index: number) => sourceNotes.length
    ? sourceNotes[index % sourceNotes.length]
    : subject.description;

  return STAGE_UNIT_TITLES[stage.label].map((unit, index) => {
    const tailoredUnit = subjectCurriculum?.[index];
    const topic = tailoredUnit?.title || topics[index % topics.length];
    const unitEvidence = [0, 1, 2, 3, 4].map((offset) =>
      sourceNote(index * 5 + offset),
    );
    const relatedSource = unitEvidence[0];
    const supportingSource = unitEvidence[1];
    const additionalSource = unitEvidence.slice(2);
    const task = [
      "Work through a guided example, reproduce the method accurately and explain the purpose of each step.",
      "Plan and complete the task independently; document decisions, troubleshoot a realistic obstacle and verify the output.",
      "Apply a disciplinary framework to a case, compare at least two approaches and defend the selected conclusion with evidence.",
      "Interrogate assumptions, compare competing interpretations and evaluate consequences, trade-offs and implementation limits.",
      "Design an original and answerable inquiry, critique prior evidence, justify a rigorous method and specify how the contribution will be tested.",
    ][stageIndex];
    const practical = [
      "Complete a small guided exercise and annotate the steps, result and checks.",
      "Produce a case file containing a plan, working output, decision log, quality checks and improvement report.",
      "Develop an applied project and submit a report connecting disciplinary theory, method, evidence and evaluation.",
      "Design an advanced intervention, justify its strategic choices and evaluate measurable outcomes, risks and limitations.",
      "Prepare a research portfolio containing a gap statement, critical literature synthesis, methodology, analysis plan, ethics considerations and defensible original contribution.",
    ][stageIndex];

    const content = [
      "LEARNING OUTCOME — At " + stage.learnerLabel + " level, " + stage.verb + " " + topic + " in " + subject.title + ". You must demonstrate " + stage.depth + ".",
      "SUBJECT FOUNDATION — " + subject.description + " This unit builds directly on the subject's existing lesson material: " + relatedSource,
      ...(getSubjectStageExtension(subject.id, index, stageIndex) ? ["STAGE-SPECIFIC SUBJECT APPLICATION — " + getSubjectStageExtension(subject.id, index, stageIndex)] : []),
      ...(tailoredUnit ? [
        "DETAILED SUBJECT STUDY — " + tailoredUnit.study,
        "SUBJECT WORKED EXAMPLE — " + tailoredUnit.workedExample,
        "SUBJECT PRACTICAL TASK — " + tailoredUnit.practical,
        "SUBJECT EVIDENCE STANDARD — " + tailoredUnit.evidence,
        "MEASURABLE SUBJECT OUTCOME — " + tailoredUnit.outcome,
      ] : []),
      "CORE STUDY MATERIAL — Revisit and master this course topic: " + topic + ". Explain its central terms, principles, assumptions and relationship to the wider discipline. Use the original course material as the starting point, then extend it with authoritative books, standards, peer-reviewed research or professional guidance appropriate to this level.",
      "CONCEPTUAL DEVELOPMENT — Connect the topic to this related course material: " + supportingSource + ". Identify where the ideas reinforce one another, where they differ and what conditions affect their application. Do not treat a definition as sufficient evidence of understanding.",
      "SUBJECT KNOWLEDGE READING — Study these additional items from the original " + subject.title + " course: " + additionalSource.join(" | ") + ". For each item, write a clear explanation in your own words, define unfamiliar terms, give a relevant example and explain how it connects to this unit. If an item is unfamiliar, pause and research it before moving on.",
      "FOUNDATION CHECK — Before attempting advanced work, explain the key terms in this unit without copying the notes. Identify what prior knowledge the task assumes. If you cannot explain the basics, revisit the relevant earlier lesson and complete a short practice example first.",
      "METHOD AND REASONING — " + task + " State the problem or research question, define scope and constraints, select a justified approach, preserve working evidence and explain why the method is suitable.",
      "WORKED SUBJECT APPLICATION — Construct a realistic " + subject.title + " case involving " + topic + ". Identify the relevant facts, distinguish facts from assumptions, explain the governing principles, compare possible responses and state what evidence would confirm whether the chosen response worked.",
      "MODEL RESPONSE AND SELF-CHECK — Write a complete response to the worked case: (1) define the problem, (2) explain the relevant subject concepts, (3) show each reasoning or practical step, (4) justify the decision with evidence, and (5) evaluate the result and its limitations. Compare your response with the unit outcome and revise any unsupported or unclear reasoning.",
      "PRACTICAL ASSIGNMENT — " + practical + " Your submission must include the objective, process, output, supporting evidence, quality checks and a reflection on what should be improved.",
      "ACADEMIC AND PROFESSIONAL STANDARDS — Apply relevant disciplinary standards, ethical duties, safety requirements, privacy protections and intellectual-property rules. Cite sources consistently. Never invent data, references, experiments or claims of originality.",
      "EVIDENCE AND READING — Start with the original lesson material, then consult current authoritative sources appropriate to the subject and level. At Certificate level, prioritise reliable introductory texts and official guidance; at Diploma and Degree levels, add technical manuals, scholarly texts and research; at Masters and doctoral research-preparation levels, critically engage with specialist peer-reviewed literature and primary sources. Record author, title, publication date and the exact claim supported.",
      "QUALITY REVIEW — Check accuracy, completeness, internal consistency, relevance, reproducibility and alignment with the stated learning outcome. Identify uncertainty, limitations and possible sources of bias. Explain what additional evidence would change your conclusion.",
      "REFLECTION AND TRANSFER — Summarise the principle learned, justify one important decision, identify a plausible failure mode and explain how the knowledge transfers to a new " + subject.title + " situation.",
      "PROJECT EXPECTATION — " + stage.project + " Submit your objective, methodology, completed work, findings, reflection and supporting evidence through the Corevia Academy practical assessment workspace. An authorised reviewer records a rubric score and written decision. Clearly label any simulated data and never present it as real-world observation.",
      "PRACTICAL ASSESSMENT RUBRIC — Your submitted project is reviewed by an authorised academic reviewer against five equally weighted dimensions: subject knowledge and accuracy (20); application and method (20); evidence and source quality (20); ethics and safety (20); communication and reflection (20). The pass threshold is 75/100. Reviewer feedback may require revision. A knowledge-test pass alone does not complete the course.",
      "ACADEMIC INTEGRITY — Submit original work, cite every borrowed idea or source, disclose permitted assistance and retain notes or working files that demonstrate how the work was produced. Fabricated references, copied submissions, invented research data and plagiarism invalidate the affected work."
    ];
    return {
      id: subject.id + "-" + stage.label.toLowerCase() + "-unit-" + (index + 1),
      title: (tailoredUnit?.title || unit + ": " + topic) + " — " + stage.learnerLabel,
      minutes: [30, 45, 60, 75, 90][stageIndex],
      content,
    };
  });
}

function buildQuestions(subject: AcademyCourse, stage: ProgrammeStage, stageIndex: number) {
  // Assessments inherit the actual subject's authored question bank. The
  // stage framing and feedback raise the expected reasoning level without
  // inventing unsupported facts or recycling a cross-subject question bank.
  const sourceQuestions = Array.isArray(subject.questions) ? subject.questions : [];
  const accountingQuestions: AcademyCourse["questions"] = [
    {id:"accounting-assessment-1",prompt:"A business owner contributes KES 50,000 to the business bank account. Which treatment best reflects the transaction?",options:["Record it as sales revenue because cash increased.","Record an increase in cash and a corresponding increase in owner's equity.","Record it as a supplier expense and reduce cash.","Record it as a customer receivable until an invoice is issued."],answerIndex:1,explanation:"An owner contribution increases the business asset (cash) and owner's equity; it is not revenue from customers."},
    {id:"accounting-assessment-2",prompt:"A customer pays KES 7,000 against an invoice of KES 12,000. What should the accounting package show after the receipt is correctly allocated?",options:["The invoice is fully settled and the extra KES 5,000 becomes income.","The receipt is recorded as a new sale and the original invoice remains unchanged.","The customer receivable is reduced by KES 7,000 and KES 5,000 remains outstanding.","The invoice should be deleted and recreated for KES 5,000."],answerIndex:2,explanation:"Allocating a partial receipt against the correct invoice reduces the receivable by the amount received and leaves the unpaid balance visible."},
    {id:"accounting-assessment-3",prompt:"Before recording a supplier bill, which evidence and control combination is most appropriate?",options:["A verbal request alone, entered immediately as paid.","A supplier document with date, identity, description and amount, checked for duplication and required approval.","A bank balance screenshot without the supplier or transaction details.","A prior month's bill copied forward without checking the current purchase."],answerIndex:1,explanation:"A supplier bill should be supported by traceable source evidence, checked for duplication and processed under the organisation's approval controls."},
    {id:"accounting-assessment-4",prompt:"A bank reconciliation shows a difference that cannot yet be explained. What is the correct response?",options:["Post a miscellaneous adjustment for the exact difference so the report balances.","Delete the unmatched bank line and close the period.","Change the opening balance until it agrees with the statement.","Investigate dates, duplicates, missing entries and timing items, document the cause and post only supported corrections."],answerIndex:3,explanation:"A reconciliation difference must be investigated and documented; forcing a balance hides errors and weakens the audit trail."},
    {id:"accounting-assessment-5",prompt:"A business records KES 80,000 in sales invoices but receives only KES 45,000 from customers during the month. Which statement is most accurate?",options:["Sales revenue and cash received are different measures; outstanding receivables may explain part of the gap.","The remaining KES 35,000 must automatically be treated as a bank overdraft.","The business has no revenue until every customer has paid, regardless of its accounting basis.","The bank balance must increase by KES 80,000 when invoices are issued."],answerIndex:0,explanation:"Invoices can create revenue and receivables before cash is collected; cash flow and reported revenue should not be treated as identical."},
    {id:"accounting-assessment-6",prompt:"Which month-end control best protects the integrity of accounting records?",options:["Allow all staff to share one administrator password for convenience.","Delete source documents after entering transactions to reduce storage.","Reconcile accounts, review unusual entries, retain supporting documents and restrict adjustments to authorised users.","Close the period before unresolved supplier bills and bank differences are reviewed."],answerIndex:2,explanation:"A controlled close combines reconciliations, evidence retention, review and restricted authority so errors can be detected and traced."}
  ];
  const digitalFoundationsStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"df-certificate-1",prompt:"Which setting should a learner check before installing a new application?",options:["Whether the device has enough storage and meets the stated requirements.","Whether a social-media post recommends it.","Whether the installer promises unlimited features.","Whether another learner shares their password."],answerIndex:0,explanation:"Check compatibility, storage, source and requirements before installation."},
      {id:"df-certificate-2",prompt:"A file is saved in a folder named 'Final'. What is the best next step to avoid confusion?",options:["Create several folders all named Final.","Use a clear filename, date or version convention and suitable folder.","Delete earlier versions without checking.","Share the folder publicly."],answerIndex:1,explanation:"Consistent names and version conventions make files easier to identify and retrieve."},
      {id:"df-certificate-3",prompt:"Which source is usually the best starting point for checking a current government service requirement?",options:["An undated social post.","A forwarded message.","The responsible government agency's current official guidance.","A commercial advert with no references."],answerIndex:2,explanation:"Use the responsible authority's current primary guidance and note its date."},
      {id:"df-certificate-4",prompt:"What should you do with an unexpected message asking you to confirm your password through a link?",options:["Open it quickly before the deadline.","Forward it to all contacts.","Reply with your password to verify identity.","Avoid the link and verify through a separately obtained official channel."],answerIndex:3,explanation:"Independent verification reduces phishing and impersonation risk."},
      {id:"df-certificate-5",prompt:"Before sharing a document with a group, what should you check?",options:["That the document contains no unnecessary personal data and permissions match the audience.","That anyone on the internet can edit it.","That the filename contains a password.","That access logs are disabled."],answerIndex:0,explanation:"Minimise personal data and grant only the access recipients need."}
    ],
    [
      {id:"df-diploma-1",prompt:"A team needs to select laptops for field staff. Which comparison is most defensible?",options:["Choose the most expensive model.","Compare requirements, compatibility, support life, accessibility and total cost using documented evidence.","Choose whichever model is trending.","Ignore repair and warranty costs."],answerIndex:1,explanation:"A documented decision matrix makes trade-offs and assumptions transparent."},
      {id:"df-diploma-2",prompt:"A cloud folder synchronises deleted files across devices. What does this demonstrate?",options:["That synchronisation is always a complete backup.","That deleted files can never be recovered.","That synchronisation may replicate unwanted changes, so independent backups and restore tests matter.","That access controls are unnecessary."],answerIndex:2,explanation:"A separate, recoverable backup protects against synchronised deletion or corruption."},
      {id:"df-diploma-3",prompt:"Three websites disagree about a software support date. What is the best evaluation method?",options:["Use the first search result.","Average the dates.","Choose the newest-looking design.","Check the vendor's dated lifecycle notice and corroborate it with reliable documentation."],answerIndex:3,explanation:"Primary, dated lifecycle documentation is the strongest basis for support status."},
      {id:"df-diploma-4",prompt:"A shared meeting pack contains confidential notes. Which permission is appropriate?",options:["Give named participants view access only where editing is not needed.","Publish an unrestricted public link.","Give every participant administrator rights.","Reuse a former employee's account."],answerIndex:0,explanation:"Least-privilege access limits accidental disclosure and unwanted changes."},
      {id:"df-diploma-5",prompt:"A staff member reports a suspicious attachment. What should the support team do first?",options:["Ask them to open it again.","Isolate the message/device according to policy and report it through the approved incident channel.","Upload it to a public file-sharing site.","Delete all logs immediately."],answerIndex:1,explanation:"Follow the incident process, preserve relevant evidence and avoid further exposure."}
    ],
    [
      {id:"df-degree-1",prompt:"An organisation is comparing cloud and local storage. Which evaluation approach is strongest?",options:["Compare only monthly subscription prices.","Assume cloud storage is automatically safer.","Assess confidentiality, availability, recovery, integrity, jurisdiction and lifecycle cost against requirements.","Choose the option with the shortest product name."],answerIndex:2,explanation:"A multi-criteria assessment connects technical choices to operational and governance requirements."},
      {id:"df-degree-2",prompt:"A research report cites a statistic but gives no method or original source. How should it be treated?",options:["As conclusive because it is in a report.","As verified if repeated on social media.","As a primary source.","As an unverified claim until the original evidence and method are located."],answerIndex:3,explanation:"Trace claims to original evidence and evaluate how the data were produced."},
      {id:"df-degree-3",prompt:"Which measure best tests whether a digital communication change improved accessibility?",options:["Test with intended users and relevant accessibility criteria, then report limitations.","Count how many colours the page uses.","Ask only the designer whether it looks good.","Assume a mobile layout is accessible."],answerIndex:0,explanation:"User testing and explicit criteria provide evidence beyond visual opinion."},
      {id:"df-degree-4",prompt:"A threat assessment lists many risks but no owners or treatment priorities. What is missing?",options:["More decorative diagrams.","A likelihood-impact rationale, accountable owners, control options and residual-risk decisions.","A longer project title.","A list of staff passwords."],answerIndex:1,explanation:"Risk management requires prioritisation, ownership, treatment and review."},
      {id:"df-degree-5",prompt:"A workflow evaluation finds that a faster process exposes personal data to more people. What should the recommendation do?",options:["Ignore privacy because speed improved.","Publish the data to prove transparency.","Compare benefits and harms, minimise exposure and recommend proportionate controls.","Remove the evaluation evidence."],answerIndex:2,explanation:"A sound recommendation balances performance with privacy and security obligations."}
    ],
    [
      {id:"df-masters-1",prompt:"A distributed organisation has inconsistent endpoint configurations. Which governance response is most complete?",options:["Let each team choose any settings.","Buy a monitoring tool without defining responsibilities.","Require monthly screenshots only.","Set configuration baselines, accountable owners, exception handling, patch governance and measurable compliance."],answerIndex:3,explanation:"A sustainable control system combines standards, ownership, exceptions and assurance."},
      {id:"df-masters-2",prompt:"A backup strategy has never been restored in a test. What conclusion is justified?",options:["Recoverability is unproven; schedule controlled restoration tests against defined recovery objectives.","The backup is guaranteed to work.","The organisation should delete the backup.","A successful upload proves recovery."],answerIndex:0,explanation:"Backup completion does not prove that data can be restored within required time and integrity limits."},
      {id:"df-masters-3",prompt:"A literature review search returns mostly studies supporting the preferred design. What should the researcher do?",options:["Exclude opposing evidence.","Review search bias, broaden transparent criteria and assess contradictory findings.","Claim unanimous consensus.","Change the research question after seeing results without disclosure."],answerIndex:1,explanation:"Transparent search methods and contrary evidence reduce confirmation bias."},
      {id:"df-masters-4",prompt:"A communication policy is adopted but staff bypass it. Which evaluation is most useful?",options:["Assume the policy is effective because it was published.","Punish all staff without investigation.","Examine user needs, workflow friction, training, accessibility and compliance evidence before revising controls.","Remove all safeguards."],answerIndex:2,explanation:"Policy effectiveness depends on workable processes, user understanding and measurable outcomes."},
      {id:"df-masters-5",prompt:"A security improvement plan reports fewer incidents but also fewer reports submitted. What is the key analytical concern?",options:["The plan must be successful.","Incident reporting is irrelevant.","Only the number of installed tools matters.","The apparent decline may reflect under-reporting; examine reporting rates and independent indicators."],answerIndex:3,explanation:"Outcome measures need context so reduced reporting is not mistaken for reduced risk."}
    ],
    [
      {id:"df-phd-1",prompt:"Which research question is most suitable for a study of digital inclusion?",options:["How do specified accessibility and connectivity barriers affect completion of a defined online task among a clearly described participant group?","Is technology good?","Why are all users the same?","Can a researcher prove a preferred conclusion?"],answerIndex:0,explanation:"A focused question defines constructs, population and an observable outcome."},
      {id:"df-phd-2",prompt:"A proposed study collects screenshots containing account identifiers. What is the first ethical design priority?",options:["Publish the screenshots unchanged.","Minimise or redact identifiers, justify data collection, obtain appropriate consent and secure the material.","Keep the data forever.","Share raw data with all collaborators."],answerIndex:1,explanation:"Data minimisation, consent, access control and retention safeguards should be designed before collection."},
      {id:"df-phd-3",prompt:"A literature map identifies conflicting results from studies with different samples. What should the researcher do?",options:["Discard the less convenient studies.","Combine all results without checking methods.","Compare populations, measures, context and study quality before interpreting differences.","Claim that one study proves universal causation."],answerIndex:2,explanation:"Methodological and contextual differences may explain variation and limit generalisation."},
      {id:"df-phd-4",prompt:"Which practice most improves reproducibility of a proposed digital-workflow study?",options:["Keep search terms private.","Change measures during analysis without recording them.","Report only favourable outcomes.","Predefine procedures, preserve versioned materials and document deviations and analysis decisions."],answerIndex:3,explanation:"A transparent protocol and documented deviations allow others to understand and assess the work."},
      {id:"df-phd-5",prompt:"A pilot study produces an unexpected result. What is the most defensible response?",options:["Report the result, examine data quality and alternative explanations, and revise the next study transparently.","Delete the result because it was unexpected.","Claim the hypothesis is proven.","Invent additional observations."],answerIndex:0,explanation:"Unexpected findings should be investigated and reported honestly without overstating conclusions."}
    ]
  ];

  const computerOfficeStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"co-c1",prompt:"How should a learner organise course files in Windows?",options:["Create a clearly named folder in the correct location.","Save everything to the desktop.","Rename a system folder.","Keep files only in email."],answerIndex:0,explanation:"A clear folder structure improves retrieval."},
      {id:"co-c2",prompt:"Which Word feature keeps headings consistent?",options:["Repeated spaces.","Built-in heading styles.","Different fonts chosen by eye.","Screenshots."],answerIndex:1,explanation:"Heading styles create consistent structure and navigation."},
      {id:"co-c3",prompt:"What does =SUM(B2:B6) do?",options:["Counts text.","Deletes cells.","Adds values in B2 through B6.","Locks the workbook."],answerIndex:2,explanation:"SUM adds the numeric values in a range."},
      {id:"co-c4",prompt:"What improves PowerPoint accessibility?",options:["Many animations.","Tiny text.","No titles.","Readable text, logical order and alternative text for meaningful images."],answerIndex:3,explanation:"Accessible structure and visuals support the audience."},
      {id:"co-c5",prompt:"An unexpected Microsoft 365 message requests sign-in. What is safest?",options:["Navigate independently to the known sign-in page.","Enter your password immediately.","Forward the link.","Disable alerts."],answerIndex:0,explanation:"An independent trusted route helps avoid phishing."}
    ],
    [
      {id:"co-d1",prompt:"An Excel formula is copied down but its tax-rate cell must stay fixed. Which reference is appropriate?",options:["Relative D2.","Absolute $B$1.","A deleted cell.","A text label."],answerIndex:1,explanation:"An absolute reference remains fixed when copied."},
      {id:"co-d2",prompt:"A Word report has inconsistent spacing and a broken table layout. What is the best repair?",options:["Insert blank lines repeatedly.","Convert pages to images.","Use styles and table layout controls, then inspect the exported PDF.","Shrink all text."],answerIndex:2,explanation:"Structured layout controls are more reliable than manual spacing."},
      {id:"co-d3",prompt:"An Excel workbook accepts inconsistent date formats. Which control helps?",options:["Cell colour only.","Unrestricted free text.","Remove headings.","Data validation and a consistent date format, followed by review of existing entries."],answerIndex:3,explanation:"Validation prevents some new errors; existing data also need review."},
      {id:"co-d4",prompt:"A Teams meeting must produce decisions and assigned actions. What workflow is strongest?",options:["Record decisions, owners and due dates in an agreed shared location.","Rely on chat reactions.","Leave without recording outcomes.","Publish the link publicly."],answerIndex:0,explanation:"A shared action record makes ownership traceable."},
      {id:"co-d5",prompt:"How should confidential personnel files in OneDrive be shared?",options:["Public link.","Named authorised people with minimum permissions and periodic review.","Edit access for everyone.","Former employee account."],answerIndex:1,explanation:"Named access and least privilege reduce disclosure risk."}
    ],
    [
      {id:"co-g1",prompt:"A workbook contains missing values, duplicates and inconsistent categories. What precedes analysis?",options:["Delete rows until charts look clear.","Replace missing values with zero without justification.","Profile data, document cleaning rules, assess missingness and preserve an auditable original.","Publish the first pivot table."],answerIndex:2,explanation:"Transparent preparation supports validity and reproducibility."},
      {id:"co-g2",prompt:"Which Word design best supports screen-reader navigation?",options:["Bold text alone as headings.","Tables for all layout.","A single image of the policy.","Semantic heading styles, meaningful links, accessible tables and language metadata."],answerIndex:3,explanation:"Semantic structure supports assistive technology."},
      {id:"co-g3",prompt:"What should accompany a complex PowerPoint chart?",options:["Clear title, labelled axes and units, explanation and source attribution.","Decorative effects obscuring values.","Unexplained abbreviations.","Unreadable screenshot."],answerIndex:0,explanation:"Context and labels make evidence interpretable."},
      {id:"co-g4",prompt:"A researcher proposes using Teams chat exports to study employees. What comes first?",options:["Assume internal messages are public.","Establish lawful and ethical basis, minimise data and address confidentiality and bias.","Collect all messages indefinitely.","Publish identifiable quotations."],answerIndex:1,explanation:"Workplace communications require privacy and ethics safeguards."},
      {id:"co-g5",prompt:"A manager claims more files created proves Microsoft 365 improved productivity. What evaluation is strongest?",options:["Accept file count.","Ignore user experience.","Define outcome measures, compare a baseline and assess quality, task mix and confounders.","Count installed applications."],answerIndex:2,explanation:"Activity volume alone is not a valid productivity measure."}
    ],
    [
      {id:"co-m1",prompt:"Which approach best balances usability and control in Microsoft 365 governance?",options:["Unrelated team rules.","Unrestricted sharing.","Disable audit logging.","Classify information, define retention and access, assign owners, configure controls and monitor exceptions."],answerIndex:3,explanation:"Governance links lifecycle rules to ownership, controls and assurance."},
      {id:"co-m2",prompt:"Which assurance is strongest for an Excel model used in financial decisions?",options:["Separate inputs, calculations and outputs; protect formulas; test edge cases; reconcile independently; version changes.","Hide formulas.","Allow unrestricted edits.","Rely on author's reputation."],answerIndex:0,explanation:"Layered controls improve transparency and validation."},
      {id:"co-m3",prompt:"What should precede migration of shared drives to SharePoint?",options:["Copy everything and grant broad access.","Inventory and classify content, map owners and permissions, define acceptance tests and adoption plans.","Delete source before testing.","Assume folder names indicate sensitivity."],answerIndex:1,explanation:"Discovery and permission mapping reduce migration risks."},
      {id:"co-m4",prompt:"What matters most in a governed PowerPoint reporting template?",options:["Identical slide counts.","Animation consistency.","Accessible layouts, data standards, source attribution and audience-specific analysis.","Remove sources."],answerIndex:2,explanation:"Consistency should not sacrifice accessibility or evidence."},
      {id:"co-m5",prompt:"Teams adoption is high but confidential files are repeatedly overshared. What should leadership do?",options:["Declare success.","Remove all tools.","Ignore incidents.","Analyse workflows, redesign defaults and training, assign owners and track residual risk."],answerIndex:3,explanation:"Adoption alone does not demonstrate safe effectiveness."}
    ],
    [
      {id:"co-p1",prompt:"A study asks whether spreadsheet automation improves decision quality. Which design is most defensible?",options:["Operationalise decision quality, specify comparison and sampling, predefine analysis and address confounders and ethics.","Ask the vendor.","Count formulas as quality.","Select only supporters."],answerIndex:0,explanation:"Rigorous design anticipates bias, confounding and ethical constraints."},
      {id:"co-p2",prompt:"A researcher analyses Teams collaboration metadata. Which limitation must be addressed?",options:["Metadata reveal communication meaning.","Activity metadata may not represent collaboration quality and may encode role and workload differences.","More messages mean better collaboration.","Anonymisation removes every ethical issue."],answerIndex:1,explanation:"Metadata are proxies; validity and privacy need explicit treatment."},
      {id:"co-p3",prompt:"A study compares document accessibility before and after a Word template intervention. What strengthens validity?",options:["Undocumented convenience sampling.","Changing criteria between measurements.","Predefined criteria, consistent testing, user testing and transparent limitations.","Reporting only improved documents."],answerIndex:2,explanation:"Consistent measures strengthen validity."},
      {id:"co-p4",prompt:"An audit-log retention setting changes during data collection. What is the proper response?",options:["Silently merge periods.","Invent missing events.","Omit the limitation.","Document the deviation, assess its effect and revise claims transparently."],answerIndex:3,explanation:"Transparent deviation reporting lets readers assess evidential impact."},
      {id:"co-p5",prompt:"What supports a credible contribution claim for a new collaborative-workflow governance framework?",options:["Derivation from literature and requirements, evaluation, empirical testing where appropriate and clear boundary conditions.","A name and diagram.","An undocumented novelty claim.","One colleague's feedback."],answerIndex:0,explanation:"A contribution needs a defensible gap, method, evaluation and stated limits."}
    ]
  ];

  const cybersecurityStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"cy-c1",prompt:"A message asks you to share a one-time login code. What is the safest response?",options:["Send it if the sender knows your name.","Never share the code; verify the request through the official service.","Post it in a support group.","Reply and ask for a discount."],answerIndex:1,explanation:"One-time codes are authentication secrets and should never be disclosed to another person."},
      {id:"cy-c2",prompt:"Why should a phone receive security updates?",options:["They guarantee no attack can succeed.","They increase screen brightness.","They can fix known vulnerabilities and improve protection.","They remove the need for backups."],answerIndex:2,explanation:"Updates often correct known weaknesses; they are one layer of protection."},
      {id:"cy-c3",prompt:"What is a strong first step when a suspicious link arrives?",options:["Pause and check the sender and destination independently without opening the link.","Open it quickly.","Forward it to everyone.","Enter a password to see whether it is genuine."],answerIndex:0,explanation:"Independent verification avoids interacting with a potentially harmful link."}
    ],
    [
      {id:"cy-d1",prompt:"A small business has no written incident process. What should it create first?",options:["A list of staff passwords.","A plan assigning reporting contacts, containment steps, evidence handling and recovery responsibilities.","A public folder of customer records.","A rule to ignore alerts after hours."],answerIndex:1,explanation:"A simple, assigned incident process helps staff respond consistently."},
      {id:"cy-d2",prompt:"Which control best reduces the impact of a compromised staff account?",options:["Shared administrator access.","Disabling all backups.","Least privilege, multi-factor authentication and prompt access revocation.","Using one password across the team."],answerIndex:2,explanation:"Layered identity and access controls reduce account misuse and limit its reach."},
      {id:"cy-d3",prompt:"How should a team prioritise a list of security weaknesses?",options:["Fix them in alphabetical order.","Choose the easiest-looking item only.","Ignore business context.","Assess likelihood, impact, exposure and available mitigations, then document priorities."],answerIndex:3,explanation:"Risk-based prioritisation connects remediation to likely harm and context."}
    ],
    [
      {id:"cy-g1",prompt:"A vulnerability scan reports a critical issue on a public-facing service. What should the analyst do?",options:["Validate the finding safely, assess exposure and business impact, then recommend a controlled remediation and retest.","Immediately delete production data.","Assume every scanner result is accurate.","Publish the system details."],answerIndex:0,explanation:"Validation and controlled remediation reduce false positives and operational risk."},
      {id:"cy-g2",prompt:"Which evidence is most useful when evaluating whether phishing training works?",options:["Attendance alone.","A single promotional testimonial.","Repeated measures of reporting behaviour and simulation outcomes, with privacy and limitations considered.","The number of slides in the training."],answerIndex:2,explanation:"Effectiveness needs behavioural evidence and careful interpretation, not attendance alone."},
      {id:"cy-g3",prompt:"An organisation has strong technical controls but no named owners. What is the key weakness?",options:["Too many backups.","Lack of accountability for operation, exceptions and review of controls.","Too much documentation.","A need to publish internal logs."],answerIndex:1,explanation:"Controls require accountable ownership and review to remain effective."}
    ],
    [
      {id:"cy-m1",prompt:"A security programme reports fewer incidents but reporting has also fallen sharply. What is the strongest interpretation?",options:["Risk is certainly eliminated.","The programme is automatically successful.","Only antivirus counts matter.","The apparent improvement may reflect under-reporting; triangulate with independent indicators and reporting confidence."],answerIndex:3,explanation:"Outcome trends must be interpreted alongside reporting behaviour and independent evidence."},
      {id:"cy-m2",prompt:"How should leadership evaluate a proposed enterprise security control?",options:["Compare risk reduction, implementation cost, operational impact, residual risk and measurable ownership.","Buy the most expensive tool.","Rely only on a vendor claim.","Avoid documenting assumptions."],answerIndex:0,explanation:"Governance decisions need transparent trade-offs and residual-risk ownership."},
      {id:"cy-m3",prompt:"A third-party supplier cannot provide evidence for a critical control. What should the organisation do?",options:["Assume compliance.","Ignore the supplier relationship.","Record the assurance gap, assess exposure and require proportionate evidence or compensating measures.","Share customer credentials."],answerIndex:2,explanation:"Unverified supplier controls are an assurance gap that requires risk treatment."}
    ],
    [
      {id:"cy-p1",prompt:"Which research design best evaluates whether a security awareness intervention reduces risky behaviour?",options:["Survey only the intervention designer.","Define behaviours and outcomes in advance, use an ethical comparison design and report confounders and limitations.","Select only favourable incidents.","Change measures after seeing results without disclosure."],answerIndex:1,explanation:"Predefined measures and transparent methods support credible evaluation."},
      {id:"cy-p2",prompt:"A cybersecurity study proposes collecting identifiable employee activity logs. What is essential before collection?",options:["Publish raw logs.","Retain everything indefinitely.","Obtain appropriate approvals, minimise data, justify purpose and define access and retention safeguards.","Allow unrestricted access."],answerIndex:2,explanation:"Research involving identifiable activity requires ethical and privacy safeguards."},
      {id:"cy-p3",prompt:"Two security studies reach different conclusions. What should a doctoral researcher examine?",options:["Differences in population, threat model, measures, context and method before drawing conclusions.","Discard one study automatically.","Choose the result that agrees with a hypothesis.","Claim universal certainty."],answerIndex:0,explanation:"Methodological and contextual differences can explain conflicting findings."}
    ]
  ];
  const webDevelopmentStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"web-c1",prompt:"Which HTML element is most appropriate for the main heading of a page?",options:["A semantic heading such as h1.","A random span with large text.","A screenshot of text.","An empty div."],answerIndex:0,explanation:"Semantic headings communicate document structure to browsers and assistive technology."},
      {id:"web-c2",prompt:"What does CSS primarily control?",options:["Database passwords.","Page presentation, layout and visual styling.","The server's private keys.","The domain registration."],answerIndex:1,explanation:"CSS describes how HTML content is presented."},
      {id:"web-c3",prompt:"What should a developer do before publishing a contact form?",options:["Assume it works because it looks correct.","Remove labels.","Test valid and invalid input, keyboard access and the response message.","Put secrets in browser code."],answerIndex:2,explanation:"Functional and accessibility testing is required beyond visual appearance."}
    ],
    [
      {id:"web-d1",prompt:"A page looks good on a laptop but overflows on a phone. What is the best next step?",options:["Hide all content.","Test responsive layout at narrow widths and adjust flexible containers and media rules.","Require users to rotate every phone.","Replace text with images."],answerIndex:1,explanation:"Responsive layouts adapt content to different viewport sizes."},
      {id:"web-d2",prompt:"A developer needs to store a private API key. Where should it be kept?",options:["In a public JavaScript bundle.","In a GitHub issue.","In an image filename.","In a protected server-side secret store or environment configuration."],answerIndex:3,explanation:"Secrets must not be exposed to client-side code or public repositories."},
      {id:"web-d3",prompt:"A form accepts malformed data when browser validation is bypassed. What is required?",options:["Server-side validation and appropriate error handling.","A brighter submit button.","More placeholder text.","Disable all browser testing."],answerIndex:0,explanation:"Client-side validation improves usability but cannot replace server-side validation."}
    ],
    [
      {id:"web-g1",prompt:"A page has low accessibility scores. Which evaluation is most complete?",options:["Check only the colour palette.","Use automated checks plus keyboard, semantic, contrast and assistive-technology testing, then fix issues and retest.","Ask only the developer.","Remove all images."],answerIndex:1,explanation:"Accessibility needs multiple methods; automated tools alone cannot detect every barrier."},
      {id:"web-g2",prompt:"A JavaScript feature works locally but fails after deployment. What should be examined first?",options:["Change the page title.","Delete the repository.","Inspect deployment logs, environment differences, network requests and browser console errors.","Assume the user's device is faulty."],answerIndex:2,explanation:"Comparing runtime evidence helps isolate environment and integration failures."},
      {id:"web-g3",prompt:"Which test gives the strongest confidence that a critical user journey works?",options:["A screenshot of the landing page.","A code comment.","A developer's verbal assurance.","An automated end-to-end test of the journey, complemented by edge-case and accessibility checks."],answerIndex:3,explanation:"End-to-end tests validate integrated behaviour while complementary tests cover other quality dimensions."}
    ],
    [
      {id:"web-m1",prompt:"A team wants to improve web performance without harming accessibility. What is the best approach?",options:["Measure representative user journeys, identify bottlenecks and validate changes against performance and accessibility criteria.","Remove labels to reduce markup.","Load every asset immediately.","Optimise only for one developer's laptop."],answerIndex:0,explanation:"Evidence-led optimisation balances performance with usable and accessible experiences."},
      {id:"web-m2",prompt:"A production release introduces a severe defect. Which release practice best limits harm?",options:["Disable monitoring.","Use a tested rollback or mitigation plan, communicate impact and preserve diagnostic evidence.","Delete issue reports.","Wait without assigning an owner."],answerIndex:1,explanation:"Controlled rollback and incident communication reduce user impact."},
      {id:"web-m3",prompt:"How should a team choose a framework for a long-lived application?",options:["Follow social media popularity only.","Choose the newest framework automatically.","Evaluate requirements, maintainability, security, accessibility, team capability and lifecycle support.","Ignore migration cost."],answerIndex:2,explanation:"Technology choices should be justified against operational and user requirements."}
    ],
    [
      {id:"web-p1",prompt:"Which study best evaluates a new web accessibility technique?",options:["Claim success from a single screenshot.","Define accessibility outcomes, recruit an appropriate sample ethically, compare against a baseline and report limitations.","Select only successful pages.","Change the criteria after testing."],answerIndex:1,explanation:"A transparent evaluation design supports reproducible and appropriately bounded claims."},
      {id:"web-p2",prompt:"A research dataset contains user interaction logs. What is the priority?",options:["Publish identifiers.","Collect more data by default.","Minimise and protect personal data, establish lawful/ethical basis and define retention.","Share raw logs publicly."],answerIndex:2,explanation:"Privacy and research ethics must be designed into data collection."},
      {id:"web-p3",prompt:"Two experiments report different performance results for the same technique. What should be compared?",options:["Hardware, network, workload, measurement method and participant context.","Only the paper titles.","Which author is more famous.","The colour of the charts."],answerIndex:0,explanation:"Experimental context and measurement methods affect whether results are comparable."}
    ]
  ];
  const financialLiteracyStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"fin-c1",prompt:"A person receives irregular weekly income. What is a sensible first budgeting step?",options:["Spend the highest week every week.","Estimate income conservatively and list essential costs and due dates.","Ignore small expenses.","Borrow to match a target budget."],answerIndex:1,explanation:"A conservative plan protects essentials when income changes."},
      {id:"fin-c2",prompt:"Why should a receipt be kept after a purchase?",options:["It replaces a bank statement in every case.","It guarantees a refund.","It provides evidence to check the amount, date and purpose of a transaction.","It is a savings account."],answerIndex:2,explanation:"Receipts support record keeping and reconciliation."},
      {id:"fin-c3",prompt:"What should you do before sharing a mobile-money PIN or one-time code?",options:["Never share it; legitimate support should not need your secret code.","Share it with a caller who sounds official.","Write it in a public post.","Send it to a friend for safekeeping."],answerIndex:0,explanation:"PINs and one-time codes protect access to funds and accounts."}
    ],
    [
      {id:"fin-d1",prompt:"A small shop's cashbook shows KES 12,000 but the cash count is KES 10,500. What is the proper response?",options:["Change the count to KES 12,000.","Record an unexplained profit.","Delete the day's transactions.","Recheck entries and supporting evidence, identify the KES 1,500 difference and document a supported correction."],answerIndex:3,explanation:"Reconciliation differences should be investigated, not concealed by unsupported adjustments."},
      {id:"fin-d2",prompt:"A loan advert shows a low monthly instalment but omits fees. What should a borrower compare?",options:["Only the instalment amount.","The total cost of credit, fees, interest, repayment period and consequences of late payment.","The advert's colours.","The lender's social media followers."],answerIndex:1,explanation:"The total cost and terms matter more than a headline instalment."},
      {id:"fin-d3",prompt:"Why should business and personal transactions be recorded separately?",options:["It makes every tax issue disappear.","It guarantees profit.","It improves clarity, reconciliation and evidence of business performance.","It removes the need for receipts."],answerIndex:2,explanation:"Separate records make business activity easier to understand and verify."}
    ],
    [
      {id:"fin-g1",prompt:"A household compares two savings products. Which analysis is most useful?",options:["Compare fees, access, risks, protections, terms and suitability using current provider disclosures.","Choose the one with the largest advertisement.","Assume all products are identical.","Ignore withdrawal conditions."],answerIndex:0,explanation:"A fair comparison uses relevant costs, terms, access and risks."},
      {id:"fin-g2",prompt:"A business reports a profit but cannot pay suppliers on time. What should be examined?",options:["Only the logo.","Only the sales total.","Cash-flow timing, receivables, payables, stock and financing obligations.","The number of social media posts."],answerIndex:2,explanation:"Profit and cash availability differ; working-capital timing can create liquidity pressure."},
      {id:"fin-g3",prompt:"How should inflation affect a long-term savings plan?",options:["Assume prices never change.","Ignore purchasing power.","Spend all savings immediately.","Consider how rising prices affect the real value of future money and review assumptions."],answerIndex:3,explanation:"Inflation reduces purchasing power, so plans should state and review assumptions."}
    ],
    [
      {id:"fin-m1",prompt:"A business has growing sales but worsening cash flow. What is the strongest management response?",options:["Analyse collection periods, inventory, supplier terms and operating cash flows before selecting corrective actions.","Increase sales forecasts only.","Stop recording expenses.","Treat unpaid invoices as cash."],answerIndex:0,explanation:"Cash conversion and working-capital drivers explain why sales growth may not create liquidity."},
      {id:"fin-m2",prompt:"A financial product promises unusually high guaranteed returns. What should a reviewer advise?",options:["Invest immediately.","Verify the provider and regulatory status, examine risks and fees, and treat guaranteed high returns as a warning sign.","Borrow to invest.","Trust testimonials only."],answerIndex:1,explanation:"Independent checks and risk assessment help protect consumers from misleading offers."},
      {id:"fin-m3",prompt:"A budget repeatedly misses actual spending. What is the best improvement?",options:["Hide the differences.","Delete prior budgets.","Review assumptions and categories against evidence, identify causes and document revised forecasts.","Increase every estimate without explanation."],answerIndex:2,explanation:"Forecasts improve through evidence-based variance analysis and transparent revisions."}
    ],
    [
      {id:"fin-p1",prompt:"Which design best evaluates whether a financial education programme improves decision quality?",options:["Ask only programme sponsors.","Count leaflets distributed as the sole outcome.","Report only positive testimonials.","Predefine knowledge and behaviour measures, use an ethical comparison where feasible and report context and limitations."],answerIndex:3,explanation:"Outcome evaluation needs transparent measures and cautious interpretation."},
      {id:"fin-p2",prompt:"A study collects household financial records. What safeguards are essential?",options:["Informed consent, data minimisation, secure storage, restricted access and clear retention rules.","Publish account identifiers.","Collect unrelated personal data.","Keep records indefinitely."],answerIndex:0,explanation:"Financial records are sensitive and require strong privacy and research safeguards."},
      {id:"fin-p3",prompt:"A study finds that budgeting training correlates with higher savings. What is needed before claiming causation?",options:["A larger headline.","Examine alternative explanations, selection effects, baseline differences and study design limitations.","Ignore missing data.","Assume correlation proves causation."],answerIndex:1,explanation:"Causal claims require design and analysis that address confounding and selection."}
    ]
  ];


  const numeracyStageQuestions: AcademyCourse["questions"][] = [
    [{id:"num-c1",prompt:"A seller has 7 baskets with 8 oranges each. How many oranges are there?",options:["15","48","56","78"],answerIndex:2,explanation:"7 × 8 = 56."},{id:"num-c2",prompt:"In 5,407, what is the value of 4?",options:["4","40","400","4,000"],answerIndex:2,explanation:"The 4 is in the hundreds place."}],
    [{id:"num-d1",prompt:"A shop buys 12 books at KES 75 each and sells them for KES 1,080. What is the gross profit?",options:["KES 120","KES 180","KES 900","KES 1,080"],answerIndex:1,explanation:"12 × 75 = 900; 1,080 − 900 = 180."},{id:"num-d2",prompt:"A tank holds 250 L and is 3/5 full. How much water is inside?",options:["100 L","125 L","150 L","200 L"],answerIndex:2,explanation:"3/5 × 250 = 150 L."}],
    [{id:"num-g1",prompt:"Monthly spending is KES 18,000, 21,000, 19,500 and 21,500. What is the mean?",options:["19,000","20,000","20,500","21,000"],answerIndex:1,explanation:"The total is 80,000; divided by four gives 20,000."},{id:"num-g2",prompt:"A 18 m by 12 m plot has an inside path 1 m wide on every edge. What is the remaining inner area?",options:["144 m²","160 m²","170 m²","216 m²"],answerIndex:1,explanation:"Inner dimensions are 16 m × 10 m = 160 m²."}],
    [{id:"num-m1",prompt:"Revenue rises from KES 240,000 to KES 276,000. What is the percentage increase?",options:["10%","12%","15%","18%"],answerIndex:2,explanation:"36,000 ÷ 240,000 × 100 = 15%."},{id:"num-m2",prompt:"A dataset's mean is 42 and median is 30. A few very high values are present. What is a likely explanation?",options:["Right-skew may pull the mean above the median.","The data must be symmetrical.","There are no outliers.","The median is always larger."],answerIndex:0,explanation:"High extreme values can pull the mean upward."}],
    [{id:"num-p1",prompt:"Two numeracy training groups began with different baseline scores. What is the strongest evaluation approach?",options:["Compare final raw scores only.","Account for baseline differences and report uncertainty and limitations.","Remove learners whose scores fell.","Select the measure with the largest effect."],answerIndex:1,explanation:"Baseline adjustment and transparent uncertainty improve comparison."},{id:"num-p2",prompt:"A doctoral study proposes a new method for teaching proportional reasoning. What supports a credible contribution?",options:["A novel name only.","A clear gap, rigorous method, suitable comparison and reproducible analysis.","Positive comments only.","A universal claim without evidence."],answerIndex:1,explanation:"A defensible contribution requires a research gap and rigorous evaluation."}]
  ];
  const englishStageQuestions: AcademyCourse["questions"][] = [
    [{id:"eng-c1",prompt:"Which is a complete sentence?",options:["Because the meeting ended.","The learner submitted the form.","After lunch and before work.","When the teacher arrived."],answerIndex:1,explanation:"It expresses a complete thought with a subject and verb."},{id:"eng-c2",prompt:"Choose the correctly punctuated question.",options:["Where is the office.","Where is the office?","Where is the office,","Where is the office!"],answerIndex:1,explanation:"A direct question ends with a question mark."}],
    [{id:"eng-d1",prompt:"Which opening best suits a formal request to an unfamiliar organisation?",options:["Hey you!","Dear Sir or Madam,","Yo, listen,","What's up?"],answerIndex:1,explanation:"A respectful neutral greeting suits formal correspondence."},{id:"eng-d2",prompt:"Which revision makes “Send it soon” clearer?",options:["Send it whenever.","Please send the signed report by 4 p.m. Friday.","Do the thing quickly.","Send that there."],answerIndex:1,explanation:"It identifies the item and a precise deadline."}],
    [{id:"eng-g1",prompt:"A paragraph has examples but no central claim. What revision improves coherence?",options:["Add a topic sentence and organise examples around it.","Add unrelated details.","Remove transitions.","Repeat one sentence."],answerIndex:0,explanation:"A topic sentence gives the paragraph an organising idea."},{id:"eng-g2",prompt:"A writer paraphrases a report's argument and evidence. What is still required?",options:["No attribution.","Cite the source of the ideas and evidence.","Claim the findings as original.","Remove the bibliography."],answerIndex:1,explanation:"Paraphrased ideas still require attribution."}],
    [{id:"eng-m1",prompt:"A policy brief is accurate but decision-makers misunderstand its recommendation. What should an editor prioritise?",options:["More jargon.","Clarify the recommendation and organise evidence for the audience.","Remove evidence.","Lengthen every paragraph."],answerIndex:1,explanation:"Audience-centred structure makes reasoning actionable."},{id:"eng-m2",prompt:"Two studies define “literacy” differently. What should a critical synthesis do?",options:["Choose one silently.","Treat terms as identical.","Compare definitions, contexts and measures before synthesis.","Ignore the difference."],answerIndex:2,explanation:"Conceptual differences affect whether findings can be compared."}],
    [{id:"eng-p1",prompt:"A doctoral study tests whether feedback improves adult writing. Which design is strongest?",options:["Define outcomes, justify sampling and comparison, use reliable assessment and address ethics and bias.","Select only improved essays.","Change the rubric after results without disclosure.","Treat one view as universal."],answerIndex:0,explanation:"Predefined outcomes and defensible methods support credible inquiry."},{id:"eng-p2",prompt:"Two studies disagree about peer feedback. What should a reviewer examine?",options:["Title length.","Population, feedback protocol, measures, study quality and context.","Font choice.","Which author is more famous."],answerIndex:1,explanation:"Design and context differences may explain variation."}]
  ];
  const literacyStageQuestions: AcademyCourse["questions"][] = [
    [{id:"lit-c1",prompt:"Which word begins with the same sound as “fish”?",options:["van","fan","ship","thin"],answerIndex:1,explanation:"Fish and fan begin with the /f/ sound."},{id:"lit-c2",prompt:"In “unhelpful”, which part means “not”?",options:["help","ful","un","hel"],answerIndex:2,explanation:"The prefix un- commonly gives a negative meaning."}],
    [{id:"lit-d1",prompt:"A learner pronounces every word but cannot explain a paragraph. What activity best supports comprehension?",options:["Read faster.","Identify the main idea, discuss unfamiliar words and retell it.","Copy it repeatedly.","Skip the title."],answerIndex:1,explanation:"Vocabulary, main-idea work and retelling build comprehension."},{id:"lit-d2",prompt:"Text says: “The ground was wet and Musa carried an open umbrella.” What is a supported inference?",options:["It may have been raining.","Musa bought a house.","The sun was hot.","Musa travelled by bus."],answerIndex:0,explanation:"The clues support rain as a possibility, not certainty."}],
    [{id:"lit-g1",prompt:"A reading test shows high oral speed but weak passage explanation. What does this indicate?",options:["Fluency and comprehension are distinct and both need assessment.","Speed proves understanding.","Comprehension is irrelevant.","Reading instruction is unnecessary."],answerIndex:0,explanation:"Fluent word reading does not itself establish comprehension."},{id:"lit-g2",prompt:"Which approach best develops vocabulary from an informational text?",options:["Memorise unrelated words only.","Use context and word parts, verify with a dictionary, then use words in new sentences.","Ignore unfamiliar terms.","Guess without checking."],answerIndex:1,explanation:"Learners infer, verify and apply word meanings."}],
    [{id:"lit-m1",prompt:"A programme improves decoding but not comprehension. What is the best response?",options:["Declare all outcomes achieved.","Review comprehension teaching, assessment and implementation evidence before adapting.","Stop measuring comprehension.","Use speed drills only."],answerIndex:1,explanation:"Different outcomes need diagnosis and targeted improvement."},{id:"lit-m2",prompt:"A translated reading test appears more difficult. What is the key concern?",options:["It may not measure the same construct comparably; adaptation and validation are needed.","Translation guarantees equivalence.","Copy the original scores.","Language cannot affect assessment."],answerIndex:0,explanation:"Translation may alter meaning and difficulty."}],
    [{id:"lit-p1",prompt:"A doctoral study evaluates a community adult-literacy programme. Which design is most defensible?",options:["A celebratory story only.","Specify outcomes and theory, justify sampling and comparison, combine suitable evidence and report ethics and limitations.","Exclude slow learners.","Infer causation from attendance."],answerIndex:1,explanation:"Rigorous evaluation links theory, method, outcomes and ethical safeguards."},{id:"lit-p2",prompt:"A researcher compares reading scores across two languages. What must be examined first?",options:["Comparable constructs, linguistic demands, difficulty and measurement properties.","Paper size.","Similar test names.","Whether scores are whole numbers."],answerIndex:0,explanation:"Cross-language comparisons require measurement comparability."}]
  ];

const BUSINESS_ESSENTIALS_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [{id:"a-kiosk-sells-20-noteboo-1-1",prompt:"A kiosk sells 20 notebooks at KES 50 each. What is its sales revenue?",options:["KES 500","KES 1,000","KES 1,500","KES 2,000"],answerIndex:1,explanation:"Revenue is units sold multiplied by selling price: 20 × 50 = KES 1,000."},
   {id:"which-statement-best-des-1-2",prompt:"Which statement best describes a customer need?",options:["A feature the owner personally likes","A problem or task a customer wants solved","A discount offered to every buyer","A competitor's slogan"],answerIndex:1,explanation:"A customer need is the problem, goal or task that motivates a purchase."}],
  [{id:"a-product-costs-kes-300--2-1",prompt:"A product costs KES 300 to make and sells for KES 450. Ignoring other costs, what is the gross profit per unit?",options:["KES 100","KES 150","KES 300","KES 750"],answerIndex:1,explanation:"Gross profit per unit is selling price less direct cost: KES 450 − KES 300 = KES 150."},
   {id:"a-shop-s-sales-are-risin-2-2",prompt:"A shop's sales are rising but cash is short because customers pay late. Which action best addresses the immediate cause?",options:["Record unpaid invoices as cash","Review receivables and introduce clear, fair collection terms","Stop recording credit sales","Increase stock purchases"],answerIndex:1,explanation:"Late collection ties up working capital; monitoring receivables and agreed collection terms can improve cash timing."}],
  [{id:"a-business-wants-to-test-3-1",prompt:"A business wants to test demand before investing in equipment. Which method gives the strongest early evidence?",options:["Ask only family members whether the idea sounds good","Run a small, measured pilot with target customers and record actual purchases","Assume social-media likes equal sales","Copy a competitor's forecast"],answerIndex:1,explanation:"A controlled pilot with target customers and actual buying behaviour is stronger evidence than opinions or engagement alone."},
   {id:"two-products-have-equal--3-2",prompt:"Two products have equal revenue but different direct costs. Which measure helps compare their contribution before overheads?",options:["Gross margin","Number of followers","Invoice font size","Business age"],answerIndex:0,explanation:"Gross margin reflects revenue remaining after direct costs and helps compare product contribution before overheads."}],
  [{id:"a-firm-considers-opening-4-1",prompt:"A firm considers opening a second branch. Which analysis is most decision-useful?",options:["A slogan and a single optimistic sales estimate","Scenario-based cash-flow forecasts, demand evidence, capacity, risks and break-even assumptions","Last month's revenue alone","A competitor's location alone"],answerIndex:1,explanation:"Expansion requires integrated demand, capacity, cash-flow and risk analysis under explicit assumptions."},
   {id:"a-manager-s-forecast-rep-4-2",prompt:"A manager's forecast repeatedly misses actual results. What is the strongest governance response?",options:["Delete prior forecasts","Change actual figures to match the forecast","Analyse variances, test assumptions, document revisions and assign review responsibility","Stop measuring performance"],answerIndex:2,explanation:"Transparent variance analysis and documented assumption changes improve forecast accountability."}],
  [{id:"a-doctoral-proposal-exam-5-1",prompt:"A doctoral proposal examines whether microenterprise training improves survival. Which design is most defensible?",options:["Interview only businesses that survived and claim causation","Define outcomes and comparison strategy, address selection and confounding, and pre-specify ethical data collection","Use attendance as the only proof of survival","Change the outcome after seeing results"],answerIndex:1,explanation:"A defensible study defines outcomes and methods in advance and addresses selection, confounding, ethics and limitations."},
   {id:"a-researcher-finds-an-as-5-2",prompt:"A researcher finds an association between bookkeeping use and profit. What is required before claiming bookkeeping caused higher profit?",options:["A larger headline","A causal design or careful analysis of alternative explanations and confounders","A testimonial from one owner","Removing businesses with lower profit"],answerIndex:1,explanation:"Association alone does not establish causation; design and analysis must address plausible alternative explanations."}]
];

const AI_LITERACY_BASICS_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [{id:"an-ai-chatbot-gives-a-fl-1-1",prompt:"An AI chatbot gives a fluent answer containing a false date. What should the learner do?",options:["Share it because it sounds confident","Check the date against a reliable independent source","Ask the chatbot to repeat it until it agrees","Treat the wording as proof"],answerIndex:1,explanation:"Fluent generated text can be wrong; important facts should be independently verified."},
   {id:"which-prompt-is-most-use-1-2",prompt:"Which prompt is most useful for a simple, low-risk task?",options:["Do everything","Write a polite three-sentence reminder for a meeting tomorrow; use a neutral tone","Tell me secrets","Make it perfect"],answerIndex:1,explanation:"A clear task, context, length and tone give the system useful constraints."}],
  [{id:"a-team-wants-ai-to-summa-2-1",prompt:"A team wants AI to summarise customer feedback. Which workflow is safest?",options:["Upload all identifiable customer records to any free tool","Remove unnecessary identifiers, use an approved tool and check the summary against source feedback","Publish the generated summary without review","Let AI decide refunds automatically"],answerIndex:1,explanation:"Data minimisation, approved tools and human checking reduce privacy and accuracy risks."},
   {id:"a-generated-summary-omit-2-2",prompt:"A generated summary omits several negative comments. What is the best response?",options:["Assume the comments were unimportant","Compare it with the original sample, identify omissions and revise the prompt or method","Delete the original feedback","Report only the summary"],answerIndex:1,explanation:"Output quality must be checked against source material, including omissions and distortions."}],
  [{id:"a-study-compares-two-ai--3-1",prompt:"A study compares two AI tools on document classification. Which evaluation is strongest?",options:["Choose the tool with the more attractive interface","Use a representative labelled test set, define metrics and error costs, and report limitations","Test one example only","Use the vendor's marketing claims as results"],answerIndex:1,explanation:"A representative test set and predefined metrics allow a meaningful, reproducible comparison."},
   {id:"a-model-performs-well-ov-3-2",prompt:"A model performs well overall but poorly for one language group. What should the analyst do?",options:["Hide subgroup results","Investigate data coverage and error patterns, assess impact and document mitigation limits","Assume the overall score proves fairness","Remove the affected group from reporting"],answerIndex:1,explanation:"Aggregate performance can conceal unequal error rates; subgroup analysis and impact assessment are necessary."}],
  [{id:"an-organisation-proposes-4-1",prompt:"An organisation proposes AI-assisted recruitment screening. What is the most responsible first step?",options:["Deploy immediately and let the model rank everyone","Assess legality, necessity, bias, accessibility, data protection, human oversight and appeal routes before any pilot","Use age and family status to improve predictions","Keep the process secret"],answerIndex:1,explanation:"High-impact use requires governance, impact assessment, lawful data handling, oversight and contestability before deployment."},
   {id:"a-model-s-accuracy-falls-4-2",prompt:"A model's accuracy falls after business conditions change. What does this indicate?",options:["The model can never change","Potential data or concept drift; monitor performance and define retraining and rollback controls","The original test was necessarily fraudulent","Accuracy no longer matters"],answerIndex:1,explanation:"Changing inputs or relationships can degrade performance, so monitoring and controlled updates are needed."}],
  [{id:"a-doctoral-study-claims--5-1",prompt:"A doctoral study claims an AI system reduces diagnostic errors. What evidence is essential before making the claim?",options:["A demonstration on selected examples","A preregistered or otherwise transparent evaluation with suitable comparators, representative data, uncertainty, ethics and external validation","A vendor brochure","A high training-set score"],answerIndex:1,explanation:"High-stakes claims require rigorous comparative evidence, representative validation, uncertainty reporting and ethical safeguards."},
   {id:"a-researcher-releases-an-5-2",prompt:"A researcher releases an AI benchmark. Which practice most improves reproducibility?",options:["Withhold all dataset and method details","Document data provenance, inclusion rules, splits, metrics, code or procedures, and known limitations while protecting privacy","Report only the best run","Change the metric for each model"],answerIndex:1,explanation:"Transparent methods and provenance support independent scrutiny and reproducibility without exposing protected data."}]
];

const DIGITAL_MARKETING_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [{id:"a-small-bakery-wants-mor-1-1",prompt:"A small bakery wants more local orders. Which campaign goal is most measurable?",options:["Become famous","Receive 30 qualified order enquiries from nearby customers this month","Post whenever possible","Get many unrelated followers"],answerIndex:1,explanation:"A measurable goal identifies a desired action, audience and time period."},
   {id:"which-social-post-is-mos-1-2",prompt:"Which social post is most likely to help a customer decide?",options:["A vague claim that everything is the best","A clear product photo, accurate price, collection area and ordering instructions","A copied competitor review","A post with no product details"],answerIndex:1,explanation:"Useful, accurate details reduce uncertainty and give customers a clear next step."}],
  [{id:"a-campaign-receives-many-2-1",prompt:"A campaign receives many clicks but few purchases. What should the marketer examine first?",options:["Buy more followers","Landing-page relevance, price clarity, checkout friction and whether clicks match the target audience","Delete all campaign records","Assume the campaign has succeeded"],answerIndex:1,explanation:"The gap may arise after the click; review audience quality and the conversion journey before increasing spend."},
   {id:"which-metric-best-measur-2-2",prompt:"Which metric best measures the share of visitors who complete a desired purchase?",options:["Reach","Conversion rate","Impressions","Follower count"],answerIndex:1,explanation:"Conversion rate is the proportion of relevant visitors who complete the defined action."}],
  [{id:"a-marketer-compares-two--3-1",prompt:"A marketer compares two advert versions. Which test supports a more credible conclusion?",options:["Change the image, audience, budget and offer simultaneously","Change one planned variable, define the outcome and run a sufficiently controlled comparison","Stop the test as soon as one version leads","Select whichever has more likes"],answerIndex:1,explanation:"A controlled test isolates a variable and uses a predefined outcome to reduce confounding."},
   {id:"a-campaign-reports-a-low-3-2",prompt:"A campaign reports a low cost per click but no sales. What is the best interpretation?",options:["The campaign is profitable","The click metric alone does not establish business value; assess qualified leads, conversions and acquisition cost","All clicks are customers","Sales tracking is unnecessary"],answerIndex:1,explanation:"Clicks are an intermediate metric; business outcomes and tracking quality determine whether spend is effective."}],
  [{id:"a-company-wants-to-use-c-4-1",prompt:"A company wants to use customer email addresses for a new advertising purpose. What should it do first?",options:["Upload the list without review","Check lawful basis, notices, consent where required, platform terms, security and opt-out obligations","Assume prior purchase permits every use","Share the list with partners"],answerIndex:1,explanation:"Marketing data use must comply with applicable privacy law, transparency, platform rules and user rights."},
   {id:"a-campaign-s-reported-re-4-2",prompt:"A campaign's reported return changes sharply after tracking settings are updated. What should the analyst do?",options:["Compare the numbers without qualification","Document attribution changes, validate event implementation and avoid treating unlike measurement periods as directly comparable","Choose the higher figure","Delete the earlier report"],answerIndex:1,explanation:"Attribution and tracking changes affect comparability; measurement definitions and implementation must be documented."}],
  [{id:"a-regional-campaign-has--5-1",prompt:"A regional campaign has strong average results but poor performance in rural areas. What is the strongest response?",options:["Ignore geographic differences","Segment results, investigate access and delivery constraints, test locally appropriate creative and report uncertainty","Increase all budgets equally","Claim the campaign works for everyone"],answerIndex:1,explanation:"Segmentation helps identify context-specific barriers and supports evidence-led adaptation."},
   {id:"a-team-proposes-automate-5-2",prompt:"A team proposes automated audience targeting using sensitive personal traits. What should governance require?",options:["Use every available attribute","Assess legal restrictions, necessity, discrimination risk, transparency and less intrusive alternatives before use","Hide targeting from customers","Assume platform availability makes it lawful"],answerIndex:1,explanation:"Sensitive targeting can create legal and fairness risks and requires careful assessment and safeguards."}],
  [{id:"a-doctoral-study-evaluat-6-1",prompt:"A doctoral study evaluates whether social-media advertising changes purchasing behaviour. Which design is strongest?",options:["Count likes and infer purchases","Define causal estimands, use a defensible comparison or experimental design, validate outcome measurement and address privacy and selection bias","Interview only the campaign team","Report the platform's reach as sales"],answerIndex:1,explanation:"Causal evaluation requires a defensible comparison, valid outcome measurement and attention to bias and ethics."},
   {id:"two-attribution-models-a-6-2",prompt:"Two attribution models assign different credit to the same sale. What should a researcher conclude?",options:["One model is automatically correct","Attribution depends on assumptions and observed data; compare model validity, sensitivity and decision consequences","Credit every channel fully","Ignore the modelling assumptions"],answerIndex:1,explanation:"Attribution is model-dependent; assumptions and sensitivity should be made explicit before decisions."}]
];


  const stageQuestion = (id: string, prompt: string, options: string[], answerIndex: number, explanation: string): AcademyCourse["questions"][number] => ({ id, prompt, options, answerIndex, explanation });
  const PRIMARY_SCIENCE_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [
    stageQuestion("sci-c1", "Which feature helps a cactus survive in a dry environment?", ["A thick stem that stores water.","Large thin leaves.","Soft roots above the soil only.","A constant need for shade."], 0, "Water storage helps some desert plants survive dry periods."),
    stageQuestion("sci-c2", "What is the safest way to observe a small insect?", ["Watch it without handling it and leave its habitat undisturbed.","Put it in a container in direct sun.","Pull off a wing to identify it.","Touch it to test whether it is poisonous."], 0, "Observe living things without causing harm."),
    stageQuestion("sci-c3", "Which item is a non-living part of a habitat?", ["A rock.","A bird.","A grass plant.","An earthworm."], 0, "Rocks are abiotic parts of habitats.")
  ],
  [
    stageQuestion("sci-d1", "In a fair plant-growth test, what should be changed if water is the factor being tested?", ["Only the amount of water.","The soil, light and seed type together.","The plant species and pot size.","The measurement method each day."], 0, "Changing one variable makes the test interpretable."),
    stageQuestion("sci-d2", "Why do scientists repeat measurements?", ["To check consistency and reduce the effect of unusual readings.","To guarantee the result they expect.","To avoid recording differences.","To replace careful methods."], 0, "Repeated measurements improve confidence in observations."),
    stageQuestion("sci-d3", "A metal spoon and a wooden spoon are placed in warm water. Which property is being compared?", ["Thermal conductivity.","Magnetism.","Transparency.","Solubility in air."], 0, "The test compares how readily heat travels through materials.")
  ],
  [
    stageQuestion("sci-g1", "Why does a shadow change direction during the day?", ["The apparent position of the Sun changes across the sky.","The object changes its shape every hour.","The ground rotates around the object.","Light travels only at night."], 0, "Changing sunlight direction changes shadow direction."),
    stageQuestion("sci-g2", "Which method best reduces soil erosion on a sloping farm?", ["Maintain ground cover and plant along contour lines.","Remove all vegetation.","Leave soil bare before heavy rain.","Direct runoff into one fast channel."], 0, "Ground cover and contour practices slow runoff."),
    stageQuestion("sci-g3", "What is the main role of decomposers in an ecosystem?", ["Break down dead material and return nutrients to the environment.","Produce sunlight.","Stop all organisms from competing.","Turn rocks into animals."], 0, "Decomposers recycle nutrients.")
  ],
  [
    stageQuestion("sci-m1", "A stream becomes muddy after rain near a cleared field. What is a reasonable first investigation?", ["Compare upstream and downstream turbidity and inspect runoff pathways.","Taste the water.","Assume a factory caused it without evidence.","Add chemicals to the stream."], 0, "Safe, comparative observation helps identify possible runoff impacts."),
    stageQuestion("sci-m2", "A class wants to estimate tree abundance in a woodland. Which method is suitable?", ["Use repeated sample plots selected by a consistent method.","Count only trees beside the classroom.","Choose the largest trees and extrapolate.","Ask one person to guess."], 0, "Consistent sampling supports a more representative estimate."),
    stageQuestion("sci-m3", "Why should a thermometer be read at eye level?", ["To reduce reading error from viewing angle.","To make the temperature rise.","To change the scale units.","To avoid recording the result."], 0, "Eye-level reading reduces parallax error.")
  ],
  [
    stageQuestion("sci-p1", "Which evidence best supports a claim that local rainfall patterns are changing?", ["Comparable rainfall records collected over many years.","One unusually rainy afternoon.","A single social media post.","A memory of last week's weather."], 0, "Long-term comparable records are needed to assess trends."),
    stageQuestion("sci-p2", "A proposed waste site is near a wetland. What should an environmental assessment examine?", ["Potential effects on water, habitats, people and alternatives.","Only the construction cost.","Only the site's distance from a road.","Whether the site looks attractive."], 0, "Assessment should consider ecological and community impacts."),
    stageQuestion("sci-p3", "A student reports a surprising experiment result. What is the best scientific response?", ["Check the method, repeat the test and report the result honestly.","Delete the result because it is unexpected.","Change the data to match the hypothesis.","Claim certainty from one trial."], 0, "Scientific practice tests unexpected findings transparently.")
  ]
];

  const SOCIAL_STUDIES_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [
    stageQuestion("soc-c1", "Which is an example of a community responsibility?", ["Keeping shared public spaces clean.","Damaging public property.","Blocking access to a public path.","Sharing another person's private details."], 0, "Community responsibilities help protect shared spaces and rights."),
    stageQuestion("soc-c2", "A map key shows a blue line. What does the key help a reader understand?", ["The meaning of symbols used on the map.","The age of the paper.","The map's author salary.","The weather tomorrow."], 0, "A key explains map symbols."),
    stageQuestion("soc-c3", "If 1 cm on a map represents 2 km, how far is 4 cm?", ["8 km.","2 km.","4 km.","6 km."], 0, "Multiply 4 cm by 2 km per centimetre.")
  ],
  [
    stageQuestion("soc-d1", "Why do communities establish local rules?", ["To coordinate behaviour and protect shared interests.","To remove every individual right.","To prevent all public discussion.","To make services unnecessary."], 0, "Rules can support safety, fairness and coordination."),
    stageQuestion("soc-d2", "Which source is most useful for confirming a current county service location?", ["An official, recently updated county directory.","An undated rumour.","A fictional story.","A decade-old informal note."], 0, "Current official records are preferable for service details."),
    stageQuestion("soc-d3", "A learner compares two settlements. Which factor is useful for understanding settlement patterns?", ["Access to water, transport, land and services.","The colour of house doors.","The number of songs people know.","The shape of one person's shoes."], 0, "Physical and service access influence settlement patterns.")
  ],
  [
    stageQuestion("soc-g1", "Why should a historian compare more than one source?", ["Sources may contain different perspectives, omissions or errors.","Every source is always false.","One source always tells the whole story.","To avoid checking dates."], 0, "Corroboration and comparison strengthen historical interpretation."),
    stageQuestion("soc-g2", "What does a map scale allow a user to do?", ["Estimate real-world distance from map distance.","Identify every resident by name.","Predict election results.","Measure the age of a building."], 0, "Scale relates map measurements to ground distances."),
    stageQuestion("soc-g3", "A public meeting has low attendance from a neighbourhood affected by a project. What is a fair next step?", ["Provide accessible ways and adequate time for affected residents to participate.","Proceed as if everyone agrees.","Exclude residents who disagree.","Hide the meeting records."], 0, "Meaningful participation requires accessible engagement.")
  ],
  [
    stageQuestion("soc-m1", "Which indicator best compares access to clean water across communities?", ["The share of households with reliable safe water access.","The number of colourful water containers.","The distance to the capital city only.","The number of shops in town."], 0, "A comparable access indicator measures service availability and reliability."),
    stageQuestion("soc-m2", "A local oral history differs from a written account. What should a researcher do?", ["Record both accounts and examine context, provenance and corroborating evidence.","Discard oral history automatically.","Assume the written account cannot be wrong.","Combine details without noting differences."], 0, "Responsible history recognises source context and uncertainty."),
    stageQuestion("soc-m3", "Why are county budgets made public?", ["To support transparency and public accountability.","To prevent residents from asking questions.","To guarantee every project succeeds.","To replace financial audits."], 0, "Public budgets help citizens scrutinise public resource decisions.")
  ],
  [
    stageQuestion("soc-p1", "A new road may affect a community forest. Which planning principle matters?", ["Assess environmental and social impacts and consult affected groups.","Ignore impacts outside the road reserve.","Measure only vehicle speed.","Start construction before review."], 0, "Responsible planning weighs impacts and participation."),
    stageQuestion("soc-p2", "What is one benefit of regional trade?", ["It can expand markets and exchange goods and services.","It removes the need for standards.","It guarantees equal profits for all traders.","It prevents movement of information."], 0, "Trade can broaden markets, though outcomes depend on conditions."),
    stageQuestion("soc-p3", "A researcher publishes a population comparison. What should accompany the figures?", ["Definitions, dates, methods and limitations.","Only a dramatic headline.","Names of private individuals without consent.","Unexplained estimates presented as exact."], 0, "Transparent methods make comparisons interpretable.")
  ]
];

  const AGRICULTURE_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
  [
    stageQuestion("agr-c1", "Which factor should guide crop selection before planting?", ["Local climate, soil, water availability and market needs.","Seed packet colour alone.","A neighbour's favourite crop regardless of conditions.","The largest advertised harvest claim."], 0, "Crop selection should fit production conditions and intended market."),
    stageQuestion("agr-c2", "What is the purpose of preparing a seedbed?", ["Create suitable conditions for seed germination and early growth.","Remove all soil organisms.","Guarantee rain every day.","Replace the need for seed quality."], 0, "A suitable seedbed supports establishment."),
    stageQuestion("agr-c3", "Why is mature compost useful in soil management?", ["It adds organic matter and can improve soil structure.","It guarantees all nutrient needs are met.","It sterilises the entire farm.","It eliminates the need for water."], 0, "Compost can improve soil properties but does not replace all nutrient planning.")
  ],
  [
    stageQuestion("agr-d1", "What is crop rotation?", ["Growing different crops in sequence on the same land over seasons.","Planting one crop repeatedly forever.","Harvesting all crops on one day.","Moving harvested produce between markets."], 0, "Rotation can help manage soil fertility, pests and diseases."),
    stageQuestion("agr-d2", "Which record is most useful for tracking farm input costs?", ["A dated log of quantities, unit prices and suppliers.","A memory of total spending.","A list of crop names only.","A photograph of the field."], 0, "Detailed input records support cost control."),
    stageQuestion("agr-d3", "A farmer tests two seed varieties. What makes the comparison fair?", ["Use comparable plots and management, then record the same measures.","Give one variety extra fertiliser without noting it.","Use different planting dates and ignore the difference.","Select the result before harvest."], 0, "Comparable trial conditions support valid comparisons.")
  ],
  [
    stageQuestion("agr-g1", "What is an early sign that stored grain may be too damp?", ["Visible mould or a musty smell.","A brighter label.","A heavier storage sack alone.","A quieter store room."], 0, "Moisture can encourage mould; grain should be stored dry and inspected safely."),
    stageQuestion("agr-g2", "Why should farmers scout fields regularly for pests?", ["Early detection can guide timely, targeted management.","It guarantees pests never arrive.","It removes the need to identify the pest.","It makes records unnecessary."], 0, "Regular scouting supports informed integrated pest management."),
    stageQuestion("agr-g3", "Which practice helps conserve water in crop production?", ["Mulching soil to reduce evaporation.","Leaving soil bare in hot weather.","Watering during the hottest part of the day without need.","Allowing irrigation leaks to continue."], 0, "Mulch can reduce evaporation and protect soil.")
  ],
  [
    stageQuestion("agr-m1", "A crop has yellow leaves in patches. What should happen before treatment?", ["Check soil moisture, pests, nutrient history and soil-test results if available.","Apply several chemicals immediately.","Assume the cause without inspection.","Remove the entire crop."], 0, "Several factors cause yellowing; diagnosis should precede intervention."),
    stageQuestion("agr-m2", "What is integrated pest management?", ["Combining monitoring, prevention and suitable control methods based on evidence.","Applying the same pesticide every week regardless of need.","Ignoring pest levels and crop damage.","Using only one control method in every situation."], 0, "IPM uses multiple approaches and informed thresholds."),
    stageQuestion("agr-m3", "Why should produce be graded before sale?", ["To sort by agreed quality and size standards and communicate value clearly.","To hide damaged produce among good produce.","To make weights impossible to verify.","To avoid customer information."], 0, "Grading supports consistent quality and transparent transactions.")
  ],
  [
    stageQuestion("agr-p1", "A farm has positive annual profit but cannot pay bills this week. What should be reviewed?", ["Cash-flow timing, receivables, stock and upcoming obligations.","Only the annual profit figure.","The farm's social media likes.","The colour of the accounts book."], 0, "Profit and available cash are different; timing matters."),
    stageQuestion("agr-p2", "What should a farmer check before using an agricultural chemical?", ["Product label, approved crop/use, protective measures and local requirements.","Only the product's colour.","Whether a neighbour used it once.","Whether the container is large."], 0, "Safe use requires following the label and applicable rules."),
    stageQuestion("agr-p3", "A farmer wants to expand production. What is a prudent first step?", ["Assess demand, costs, capacity, risks and financing before scaling.","Borrow the maximum amount immediately.","Expand without checking water or labour.","Assume current prices will never change."], 0, "A feasibility review helps avoid unmanaged expansion.")
  ]
];

  const assessmentQuestions = subject.id === "primary-science-environment"
    ? PRIMARY_SCIENCE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "primary-social-studies-citizenship"
      ? SOCIAL_STUDIES_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "agriculture-agribusiness"
        ? AGRICULTURE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "study-skills-learning-confidence"
    ? STUDY_SKILLS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "freelancing-digital-careers"
    ? FREELANCING_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "ai-literacy-responsible-use"
      ? AI_RESPONSIBLE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "research-methods-critical-thinking"
        ? RESEARCH_METHODS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "project-management-fundamentals"
    ? PROJECT_MANAGEMENT_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "data-analysis-spreadsheet-skills"
      ? DATA_ANALYSIS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "procurement-supply-chain-fundamentals"
        ? PROCUREMENT_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "entrepreneurship-business-planning"
    ? ENTREPRENEURSHIP_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "ecommerce-online-selling"
      ? ECOMMERCE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "leadership-communication"
        ? LEADERSHIP_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "business-essentials"
    ? BUSINESS_ESSENTIALS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "ai-literacy-basics"
      ? AI_LITERACY_BASICS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "digital-marketing-social-media"
        ? DIGITAL_MARKETING_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "accounting-software-practice"
    ? accountingQuestions
    : subject.id === "digital-foundations"
      ? digitalFoundationsStageQuestions[stageIndex] ?? sourceQuestions
      : subject.id === "computer-office-skills"
        ? computerOfficeStageQuestions[stageIndex] ?? sourceQuestions
        : subject.id === "cybersecurity-online-safety"
          ? cybersecurityStageQuestions[stageIndex] ?? sourceQuestions
          : subject.id === "web-development-programming"
            ? webDevelopmentStageQuestions[stageIndex] ?? sourceQuestions
            : subject.id === "financial-literacy-record-keeping"
              ? financialLiteracyStageQuestions[stageIndex] ?? sourceQuestions
              : subject.id === "basic-numeracy-mathematics"
                ? numeracyStageQuestions[stageIndex] ?? sourceQuestions
                : subject.id === "foundational-english-communication"
                  ? englishStageQuestions[stageIndex] ?? sourceQuestions
                  : subject.id === "basic-literacy-reading"
                    ? literacyStageQuestions[stageIndex] ?? sourceQuestions
                    : sourceQuestions;
  const levelFraming = [
    "CERTIFICATE FOUNDATION CHECK — Define and recognise the subject principle. ",
    "DIPLOMA APPLICATION CHECK — Apply the subject principle to a practical task. ",
    "DEGREE ANALYSIS CHECK — Analyse the subject principle and evaluate its implications. ",
    "MASTERS CRITICAL EVALUATION — Critically evaluate the subject principle, assumptions and alternatives. ",
    "DOCTORAL RESEARCH PREPARATION — Critique the evidence and identify what further inquiry is required. ",
  ][stageIndex];

  return assessmentQuestions.map((question, index) => ({
    ...question,
    id: subject.id + "-" + stage.label.toLowerCase() + "-subject-assessment-" + (index + 1),
    prompt: levelFraming + question.prompt + " Select the best-supported answer.",
    explanation: (question.explanation?.trim() || "Review the relevant subject lesson and identify the evidence supporting the answer.") + " At " + stage.learnerLabel + " level, demonstrate: " + stage.outcome + ". WORKED-ANSWER GUIDE — Identify the principle tested, point to the key clue in the question, explain why the selected option follows from that clue, and state why a tempting alternative is weaker. SELF-MARKING GUIDE — Check that your response (1) selects the defensible answer, (2) uses a relevant principle or evidence to justify it, and (3) applies the principle accurately to the situation. The quiz records the selected option; use these three checks for written practice and tutor feedback, not as an automated three-mark score.",
  }));
}

export function buildAcademyPathwayCourses(subjects: AcademyCourse[]): AcademyCourse[] {
  return subjects.filter((subject) => subject.published).flatMap((subject) =>
    STAGES.map((stage, stageIndex) => {
      const id = subject.id + "-" + stage.label.toLowerCase();
      const prerequisiteCourseId = stageIndex === 0
        ? undefined
        : subject.id + "-" + STAGES[stageIndex - 1].label.toLowerCase();
      return {
        id,
        title: subject.title + " — " + stage.learnerLabel + " Learning Programme",
        category: subject.category,
        description: stage.learnerLabel + "-level learning pathway in " + subject.title + ", designed for " + stage.focus + ". Expected outcome: " + stage.outcome + ". Capstone: " + stage.project + ". Learners complete six subject-linked study units, a level-appropriate project and a subject-specific assessment. Corevia Academy issues a certificate of completion for this learning programme only; it is not an accredited university award, professional licence or authority to use a protected academic title. PhD-level content is a doctoral research-preparation pathway and does not confer a PhD degree.",
        level: stage.learnerLabel,
        priceKsh: stage.priceKsh,
        published: true,
        lessons: buildLessons(subject, stage, stageIndex),
        questions: buildQuestions(subject, stage, stageIndex),
        pathwayId: subject.id,
        programmeLevel: stage.learnerLabel,
        programmeOrder: stageIndex + 1,
        prerequisiteCourseId,
        isProgrammeStage: true,
      } as AcademyCourse;
    }),
  );
}
