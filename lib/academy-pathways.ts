import type { AcademyCourse } from "@/lib/academy-catalog";
import { isComputerDigitalProgrammeCourse } from "@/lib/academy-programme-catalog";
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

    const content = subject.id === "business-essentials" && tailoredUnit
      ? [
          "LEARNING OUTCOME — " + stage.verb + " " + tailoredUnit.title + " at " + stage.learnerLabel + " level. " + tailoredUnit.outcome,
          "SUBJECT STUDY — " + tailoredUnit.study,
          "BUSINESS CONTEXT — Apply this unit to a real or clearly labelled fictional small business. Identify the customer, the business activity, the records or decisions involved, and the evidence needed before acting.",
          "SUBJECT WORKED EXAMPLE — " + tailoredUnit.workedExample,
          "GUIDED PRACTICE — " + tailoredUnit.practical,
          "EVIDENCE TO SUBMIT — " + tailoredUnit.evidence,
          "STAGE EXPECTATION — " + stage.focus + ". Expected outcome: " + stage.outcome + ". Research approach: " + stage.research + ".",
          "PRACTICAL PROJECT — " + stage.project + ". Submit the objective, method, completed work, supporting evidence, limitations and reflection through the Academy assessment workspace. Clearly label simulated information.",
          "ASSESSMENT STANDARD — The authorised reviewer assesses subject accuracy, application, evidence quality, ethical practice and communication. The pass threshold is 75/100. A knowledge-test pass alone does not complete the course; required academic approval and verified references remain mandatory.",
          "ACADEMIC INTEGRITY — Submit original work, cite borrowed ideas and sources, disclose permitted assistance, and never invent customer interviews, sales, financial records, references or research findings."
        ]
      : [
          "LEARNING OUTCOME — At " + stage.learnerLabel + " level, " + stage.verb + " " + topic + " in " + subject.title + ". You must demonstrate " + stage.depth + ".",
          ...(subject.id === "business-essentials" ? [] : ["SUBJECT FOUNDATION — " + subject.description + " This unit builds directly on the subject's existing lesson material: " + relatedSource]),
          ...(getSubjectStageExtension(subject.id, index, stageIndex) ? ["STAGE-SPECIFIC SUBJECT APPLICATION — " + getSubjectStageExtension(subject.id, index, stageIndex)] : []),
          ...(tailoredUnit ? [
            "DETAILED SUBJECT STUDY — " + tailoredUnit.study,
            "SUBJECT WORKED EXAMPLE — " + tailoredUnit.workedExample,
            "SUBJECT PRACTICAL TASK — " + tailoredUnit.practical,
            "SUBJECT EVIDENCE STANDARD — " + tailoredUnit.evidence,
            "MEASURABLE SUBJECT OUTCOME — " + tailoredUnit.outcome,
          ] : []),
          "CORE STUDY MATERIAL — Revisit and master this course topic: " + topic + ". Explain its central terms, principles, assumptions and relationship to the wider discipline. Use the original course material as the starting point, then extend it with authoritative books, standards, peer-reviewed research or professional guidance appropriate to this level.",
          ...(subject.id === "business-essentials" ? [] : ["CONCEPTUAL DEVELOPMENT — Connect the topic to this related course material: " + supportingSource + ". Identify where the ideas reinforce one another, where they differ and what conditions affect their application. Do not treat a definition as sufficient evidence of understanding."]),
          ...(subject.id === "business-essentials" ? [] : ["SUBJECT KNOWLEDGE READING — Study these additional items from the original " + subject.title + " course: " + additionalSource.join(" | ") + ". For each item, write a clear explanation in your own words, define unfamiliar terms, give a relevant example and explain how it connects to this unit. If an item is unfamiliar, pause and research it before moving on."]),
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
        ];    return {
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


  const electricalTechnicalStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"electrical-c1",prompt:"Before inspecting a training circuit, what should a learner do first?",options:["Identify the supply and follow the approved isolation procedure under supervision.","Touch conductors briefly to check whether they are live.","Remove protective covers while the supply remains connected.","Assume a labelled switch has isolated every source."],answerIndex:0,explanation:"Electrical work begins with hazard assessment and verified isolation; learners must follow local rules and supervision."},
      {id:"electrical-c2",prompt:"On a basic circuit diagram, what does a cell symbol represent?",options:["A protective fuse.","A source of electrical potential.","A variable resistor.","An earth connection."],answerIndex:1,explanation:"The cell symbol identifies a source; symbols must be interpreted using the diagram legend."}
    ],
    [
      {id:"electrical-d1",prompt:"A multimeter is set to measure resistance. Which condition is required before connecting its probes to a component?",options:["The circuit is energised at its normal voltage.","The component is carrying its maximum load.","The circuit is isolated and the component is made safe for resistance testing.","The meter leads are placed across the supply."],answerIndex:2,explanation:"Resistance measurements on an energised circuit can damage equipment and create danger; verify safe isolation first."},
      {id:"electrical-d2",prompt:"A cable is selected for a fixed installation. Which combination should be checked against the applicable wiring rules?",options:["Colour preference and purchase price only.","Cable length alone.","The brand printed on the sheath only.","Current-carrying capacity, installation method, ambient conditions and protective-device coordination."],answerIndex:3,explanation:"Cable selection depends on electrical loading and installation conditions, not a single rating in isolation."}
    ],
    [
      {id:"electrical-g1",prompt:"A measured current is close to the protective device rating and varies with ambient temperature. What is the strongest analysis?",options:["Assess the measurement uncertainty, load profile, derating factors and applicable design limits before concluding compliance.","Treat one reading as proof that the installation is safe.","Increase the protective-device rating without checking the cable.","Discard readings that do not match the expected value."],answerIndex:0,explanation:"A defensible assessment considers operating conditions, measurement quality and the coordinated design."},
      {id:"electrical-g2",prompt:"A circuit repeatedly trips after a new load is connected. Which investigation is most appropriate?",options:["Bypass the protective device to maintain service.","Record the load and trip conditions, inspect the circuit safely and test plausible fault causes using an approved procedure.","Replace the device with a larger one immediately.","Assume the protective device is defective."],answerIndex:1,explanation:"Repeated tripping is evidence requiring controlled diagnosis; protection must not be bypassed."}
    ],
    [
      {id:"electrical-m1",prompt:"Two protection strategies meet the initial disconnection requirement but differ in selectivity and maintenance burden. What should a design review compare?",options:["Only the purchase price.","Which option has the newest product label.","Fault scenarios, coordination, reliability, maintainability, lifecycle cost and documented standards.","Which option needs the least documentation."],answerIndex:2,explanation:"Advanced selection weighs system performance and lifecycle consequences against the applicable requirements."},
      {id:"electrical-m2",prompt:"A test report omits instrument calibration status and environmental conditions. What is the main limitation?",options:["The report is automatically invalid in every respect.","The missing details affect only formatting.","The readings can be assumed exact.","The traceability and interpretation of the measurements are weakened and the limitations must be resolved or disclosed."],answerIndex:3,explanation:"Measurement evidence needs traceable equipment and relevant conditions to support reliable interpretation."}
    ],
    [
      {id:"electrical-p1",prompt:"A proposed study compares two methods of detecting insulation degradation. Which protocol best supports reproducibility?",options:["Predefine the sample criteria, test conditions, calibrated instruments, repeat measurements, safety controls and analysis plan.","Change test conditions whenever a result is unexpected.","Publish only successful trials.","Use unidentified equipment and omit raw observations."],answerIndex:0,explanation:"A reproducible protocol controls and documents the conditions that could influence results."},
      {id:"electrical-p2",prompt:"Pilot measurements conflict with the study hypothesis. What should the researcher do?",options:["Remove the conflicting observations without explanation.","Check data quality and protocol deviations, investigate alternative explanations and report the findings transparently.","Alter the recorded values to fit the hypothesis.","Claim the hypothesis is confirmed."],answerIndex:1,explanation:"Unexpected evidence should be investigated and reported honestly, with limitations and deviations disclosed."}
    ]
  ];

  const cloudStorageStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"cloud-c1",prompt:"A learner needs personal working files available on two authorised devices. Which arrangement best fits this need?",options:["Store the files in a clearly organised personal OneDrive folder and confirm sync status.","Place them in a public SharePoint site.","Email copies to unknown recipients.","Use another person's account."],answerIndex:0,explanation:"A personal OneDrive workspace supports the user's files across authorised devices; sync status should still be checked."},
      {id:"cloud-c2",prompt:"A team wants shared procedures that remain available to its members. Where should the controlled team documents normally live?",options:["One employee's local Downloads folder.","An appropriately permissioned SharePoint document library.","A public anonymous link.","A personal mailbox attachment chain."],answerIndex:1,explanation:"A SharePoint library provides a shared team location with managed access and document controls."}
    ],
    [
      {id:"cloud-d1",prompt:"A contractor needs to review a document but must not change it. What permission is most appropriate?",options:["Site collection administrator.","Full control.","Read or view access scoped to the required file or library.","Owner access to the entire tenant."],answerIndex:2,explanation:"Grant the narrowest permission that enables the task, and remove it when the engagement ends."},
      {id:"cloud-d2",prompt:"Two colleagues overwrite each other's edits in a shared document. Which feature should they use and verify?",options:["Download unrelated copies and rename them randomly.","Disable version history.","Share a common password.","Co-authoring with version history and clear document ownership practices."],answerIndex:3,explanation:"Co-authoring and version history help coordinate edits and recover earlier versions when necessary."}
    ],
    [
      {id:"cloud-g1",prompt:"A user receives access to a folder through several nested SharePoint groups. How should an administrator determine effective access?",options:["Inspect direct permissions, group membership, inheritance and sharing links using approved access-review tools.","Assume the most restrictive-looking group always wins.","Delete every group without impact analysis.","Rely only on the folder's display name."],answerIndex:0,explanation:"Effective access depends on the combined permission paths, inheritance and sharing mechanisms."},
      {id:"cloud-g2",prompt:"An organisation discovers an anonymous link to a confidential library. What is the sound response?",options:["Leave it active until the next annual review.","Revoke or restrict the link, assess access history and exposure, notify responsible owners and document remediation.","Copy the link into a wider staff channel.","Delete audit records."],answerIndex:1,explanation:"Contain exposure, establish what was accessed where possible, and follow the incident and notification process."}
    ],
    [
      {id:"cloud-m1",prompt:"A SharePoint retention design is being reviewed across departments. Which approach is most robust?",options:["Apply one indefinite retention rule to every item.","Allow each user to decide retention without guidance.","Map information classes, legal and operational requirements, owners, disposition rules and exception controls.","Delete old content solely to reduce storage costs."],answerIndex:2,explanation:"Retention should reflect information value and applicable obligations, with ownership and controlled disposition."},
      {id:"cloud-m2",prompt:"A cloud collaboration policy improves security but makes routine work impractical. What should the governance review examine?",options:["Remove all access controls.","Measure only the number of policy pages.","Assume staff resistance is misconduct.","Analyse user tasks, permission friction, risk evidence and usability, then test proportionate control changes."],answerIndex:3,explanation:"Effective governance balances risk reduction with workable user journeys and measured outcomes."}
    ],
    [
      {id:"cloud-p1",prompt:"A doctoral study evaluates whether least-privilege sharing reduces unintended disclosure. Which design is strongest?",options:["Define disclosure outcomes, establish comparable groups or periods, document access-control changes and account for confounders and privacy ethics.","Count the number of folders created.","Interview only administrators who support the policy.","Publish identifiable access logs."],answerIndex:0,explanation:"A defensible study operationalises outcomes, documents the intervention and protects the people represented in the data."},
      {id:"cloud-p2",prompt:"A researcher finds that access incidents declined after a policy change, but reporting procedures also changed. What is the key inference issue?",options:["The policy must have caused the decline.","The change in reporting may explain some of the apparent reduction; triangulate independent indicators and disclose uncertainty.","Ignore the reporting change.","Treat every unreported incident as proof of prevention."],answerIndex:1,explanation:"Changes in detection and reporting can distort trend comparisons and must be considered in causal interpretation."}
    ]
  ];

  const pdfWorkflowStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"pdf-c1",prompt:"A Word document is exported to PDF. What should the author check before sending it?",options:["Open the exported PDF and inspect page breaks, fonts, links and readability.","Assume export preserves every layout perfectly.","Delete the editable source immediately.","Rename the file without opening it."],answerIndex:0,explanation:"The exported file is the deliverable; inspect it rather than assuming the conversion is flawless."},
      {id:"pdf-c2",prompt:"Which PDF form control is appropriate for a user to enter a date?",options:["A decorative image of a calendar.","A clearly labelled date field with an appropriate format or validation instruction.","A blank page.","A hidden text annotation."],answerIndex:1,explanation:"A labelled field communicates the expected input and helps users complete the form accurately."}
    ],
    [
      {id:"pdf-d1",prompt:"A fillable form is difficult to use with a keyboard. What should be improved first?",options:["Add more decorative backgrounds.","Flatten every field into an image.","Provide meaningful field labels, logical tab order and keyboard-operable controls.","Remove instructions."],answerIndex:2,explanation:"Accessible forms require meaningful labels and a usable focus sequence, not merely visual appearance."},
      {id:"pdf-d2",prompt:"A scanned contract is processed with OCR. What quality check is essential before relying on the extracted text?",options:["Assume every character is correct.","Delete the page images.","Check only the file size.","Compare critical names, dates, amounts and clauses against the original scan."],answerIndex:3,explanation:"OCR can misread characters; verify high-impact information against the source image."}
    ],
    [
      {id:"pdf-g1",prompt:"A PDF contains confidential information in a black rectangle placed over text. What should be checked before release?",options:["Confirm that a proper redaction process removed the underlying text and metadata, then test copy, search and extraction.","Assume the rectangle permanently deletes the text.","Change the rectangle colour.","Print a screenshot and publish it."],answerIndex:0,explanation:"Visual covering is not redaction; verify that sensitive content is actually removed from the released file."},
      {id:"pdf-g2",prompt:"A long form is revised after approval. Which control best prevents confusion between drafts and released copies?",options:["Reuse the same filename and overwrite shared copies without notice.","Use controlled version identifiers, approval records and a clear release location.","Remove the revision history.","Ask users to guess which copy is current."],answerIndex:1,explanation:"Version and release controls make the approved document identifiable and traceable."}
    ],
    [
      {id:"pdf-m1",prompt:"An automated document workflow sometimes routes incomplete forms for approval. What is the best control improvement?",options:["Remove all validation to speed processing.","Approve every submission automatically.","Add field and business-rule validation, exception queues, accountable approvers and audit records.","Hide incomplete submissions."],answerIndex:2,explanation:"Reliable automation validates inputs and provides controlled handling for exceptions and approvals."},
      {id:"pdf-m2",prompt:"A released PDF form contains an incorrect payment instruction. What should the owner do?",options:["Quietly edit the local copy only.","Leave the error until the next scheduled redesign.","Delete evidence of the release.","Withdraw or clearly supersede the incorrect version, issue an approved correction and record affected distribution."],answerIndex:3,explanation:"A controlled correction prevents continued use of an unsafe or inaccurate released document."}
    ],
    [
      {id:"pdf-p1",prompt:"A study compares two PDF form designs for completion accuracy. Which evaluation plan is most defensible?",options:["Predefine task success and error measures, recruit an appropriate sample, control task conditions and obtain ethical approval where required.","Choose the design preferred by the researcher without testing.","Record only completion time and ignore errors.","Publish participant responses with identifying details."],answerIndex:0,explanation:"A valid comparison needs defined outcomes, a defensible sample, controlled procedures and participant safeguards."},
      {id:"pdf-p2",prompt:"A pilot suggests screen-reader users complete a form more slowly, but the sample is small. How should the finding be reported?",options:["Claim that all screen-reader users are slower.","Report the sample and uncertainty, examine task barriers and propose a larger appropriately designed evaluation.","Suppress the result.","Attribute the difference to user ability without evidence."],answerIndex:1,explanation:"Small pilot results are useful signals, not universal conclusions; report uncertainty and avoid unsupported explanations."}
    ]
  ];

  const graphicDesignStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"design-c1",prompt:"A one-page office notice will be read from a distance. Which design choice most improves readability?",options:["Use a clear heading, strong contrast and comfortably sized type.","Use several decorative fonts in every paragraph.","Place essential details in a low-contrast background.","Fill every space with images."],answerIndex:0,explanation:"Hierarchy, contrast and legible type help readers locate essential information quickly."},
      {id:"design-c2",prompt:"A designer wants to use an image found through a web search. What should be checked first?",options:["Whether the image has many likes.","The licence or permission terms and any required attribution.","Whether the image can be downloaded.","Whether another designer used it."],answerIndex:1,explanation:"Search visibility does not grant reuse rights; verify the licence and attribution requirements."}
    ],
    [
      {id:"design-d1",prompt:"A flyer will be printed commercially. Which setup detail helps prevent unwanted white edges or clipped content?",options:["Place text directly on the trim line.","Use a low-resolution screenshot.","Set the required bleed and keep essential content inside the safe margin.","Export only a social-media preview."],answerIndex:2,explanation:"Bleed and safe margins account for trimming variation and protect essential content."},
      {id:"design-d2",prompt:"A team needs repeated reports to follow the same visual identity. What is the most maintainable approach?",options:["Redesign every report from scratch.","Allow arbitrary logo stretching.","Use unrelated colours each time.","Create an approved template with reusable styles, logo rules and accessible layout guidance."],answerIndex:3,explanation:"A controlled template supports consistency while allowing content to change."}
    ],
    [
      {id:"design-g1",prompt:"Two poster concepts contain the same information but different layouts. Which evaluation method best supports choosing one?",options:["Test whether intended readers can find and understand key information, using defined tasks and recording limitations.","Choose the designer's favourite.","Compare only the number of shapes.","Select the version with the most colours."],answerIndex:0,explanation:"Audience task testing evaluates communication effectiveness rather than personal preference alone."},
      {id:"design-g2",prompt:"A campaign graphic looks balanced on a desktop but labels become unreadable on a phone. What should be done?",options:["Keep the desktop design unchanged.","Adapt the layout for the target aspect ratio and test legibility at realistic mobile size.","Shrink all elements proportionally without review.","Remove the labels."],answerIndex:1,explanation:"Responsive adaptation requires checking hierarchy and legibility in the actual output context."}
    ],
    [
      {id:"design-m1",prompt:"A brand campaign uses several formats and contributors. Which quality system best protects consistency and accessibility?",options:["Let each contributor invent new logo treatments.","Approve only the first draft.","Define brand tokens, accessible contrast and type rules, asset rights, review checkpoints and format-specific tests.","Use one image file at every size."],answerIndex:2,explanation:"A shared design system and review process make multi-format work consistent without ignoring context."},
      {id:"design-m2",prompt:"A campaign reports high engagement but few completed enquiries. What should the evaluation examine?",options:["Only the number of impressions.","Whether the logo is large enough.","Whether more decorative effects can be added.","Audience fit, message clarity, call-to-action friction and conversion data across the campaign journey."],answerIndex:3,explanation:"Engagement is not the same as the intended outcome; evaluate the full user journey and relevant measures."}
    ],
    [
      {id:"design-p1",prompt:"A researcher studies whether visual hierarchy improves comprehension of public-service notices. Which design is strongest?",options:["Predefine comprehension tasks, compare controlled variants with an appropriate sample and document accessibility and ethical safeguards.","Show one design to one colleague and generalise to all readers.","Change the task between groups without recording it.","Measure preference only and call it comprehension."],answerIndex:0,explanation:"A defensible study distinguishes preference from comprehension and controls the comparison."},
      {id:"design-p2",prompt:"A study finds different results across language groups. What should the researcher investigate before interpreting the difference?",options:["Assume one group has lower ability.","Translation quality, cultural context, literacy demands, sample composition and measurement equivalence.","Remove the group with unexpected results.","Report only the pooled average."],answerIndex:1,explanation:"Group differences may reflect the instrument or context; investigate comparability before making claims."}
    ]
  ];

  const accountingSoftwareStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"accounting-c1",prompt:"A supplier invoice arrives by email. What should a bookkeeper verify before entering it?",options:["Supplier identity, invoice date and number, goods or services, amount and evidence of approval.","Only the email subject line.","That the supplier requests immediate payment.","That the invoice uses a colourful template."],answerIndex:0,explanation:"Source authenticity, transaction details and approval help prevent duplicate or fraudulent entries."},
      {id:"accounting-c2",prompt:"A customer pays an outstanding invoice through a bank transfer. What should the bookkeeper do?",options:["Create a second sales invoice.","Record the receipt and allocate it to the correct customer invoice.","Delete the original invoice.","Record the receipt as owner's capital."],answerIndex:1,explanation:"Allocating the receipt reduces the correct receivable and preserves the transaction trail."}
    ],
    [
      {id:"accounting-d1",prompt:"A bank-feed transaction appears in the accounting package but has no matching source document. What is the proper next step?",options:["Mark it as a tax expense automatically.","Delete it from the bank feed.","Investigate the transaction with the bank record and responsible owner before classifying it.","Post it to sales revenue to clear the queue."],answerIndex:2,explanation:"Bank-feed data still require identification and supported classification before posting."},
      {id:"accounting-d2",prompt:"A supplier issues a credit note for returned goods. How should it normally be handled?",options:["Create another purchase for the same goods.","Ignore it until year end.","Increase the supplier payable.","Link the credit note to the original supplier transaction and adjust the payable and relevant account."],answerIndex:3,explanation:"Linking the credit note to the original transaction preserves the reason and accounting effect of the adjustment."}
    ],
    [
      {id:"accounting-g1",prompt:"A monthly expense total is materially higher than the prior month. Which analysis is most useful?",options:["Compare transaction-level changes, coding, timing and supporting documents, then explain material variances.","Change the prior month to match.","Assume the increase is a software error.","Remove the largest transaction without investigation."],answerIndex:0,explanation:"Variance analysis should trace the movement to evidence and distinguish genuine changes from errors."},
      {id:"accounting-g2",prompt:"An accounting system permits the same employee to create a supplier and approve payment. What is the control concern?",options:["The system will always reject the payment.","Segregation of duties may be inadequate; introduce independent review or compensating controls.","The supplier record will be more accurate.","The ledger no longer needs reconciliation."],answerIndex:1,explanation:"Independent controls reduce the risk of unauthorised or fraudulent supplier payments."}
    ],
    [
      {id:"accounting-m1",prompt:"A company is configuring accounting software for multiple branches. Which design decision is most important before migration?",options:["Allow every branch to invent account codes.","Import all historical records without mapping.","Define a controlled chart of accounts, tax configuration, roles, opening balances and reconciliation acceptance tests.","Disable audit trails to simplify migration."],answerIndex:2,explanation:"A governed configuration and reconciled migration protect comparability and the integrity of opening records."},
      {id:"accounting-m2",prompt:"A period-end reconciliation has unresolved differences but management wants the period closed. What should the controller require?",options:["Post a balancing figure without support.","Delete unmatched entries.","Change the bank statement balance.","Document the exceptions, assess materiality and risk, obtain authorised decisions and retain a clear audit trail before closure."],answerIndex:3,explanation:"Unresolved differences require transparent assessment and authorised handling, not concealed adjustments."}
    ],
    [
      {id:"accounting-p1",prompt:"A study compares two digital bookkeeping control models. Which outcome set best supports a rigorous evaluation?",options:["Error rates, reconciliation time, exception resolution, audit-trail completeness and user workload, with context and limitations recorded.","Software subscription price only.","Number of menu items in the application.","Positive comments from the implementation vendor."],answerIndex:0,explanation:"A balanced evaluation measures control effectiveness and operational impact rather than product features alone."},
      {id:"accounting-p2",prompt:"A researcher analyses anonymised small-business ledger data. What safeguards remain necessary?",options:["None, because names were removed.","Confirm lawful access and purpose, assess re-identification risk, minimise fields, secure data and define retention and reporting controls.","Publish raw transaction descriptions.","Keep every extract indefinitely."],answerIndex:1,explanation:"Removing names does not eliminate re-identification or confidentiality risks; data governance remains essential."}
    ]
  ];

  const cadBasicsStageQuestions: AcademyCourse["questions"][] = [
    [
      {id:"cad-c1",prompt:"A technical drawing must represent a part at a scale of 1:2. What does this mean?",options:["The drawing length is half the corresponding real-world length.","The drawing length is twice the real-world length.","One drawing unit always equals one metre.","The part has half its actual thickness."],answerIndex:0,explanation:"A 1:2 scale represents the object at half size; dimensions must still communicate the intended real measurements."},
      {id:"cad-c2",prompt:"Why should dimensions be added to a CAD drawing rather than relying on visual appearance?",options:["Dimensions make the file smaller.","They communicate measurable sizes and locations for manufacture or inspection.","They replace all geometry.","They guarantee the model has no errors."],answerIndex:1,explanation:"Dimensions provide explicit design information that cannot be inferred reliably from screen appearance."}
    ],
    [
      {id:"cad-d1",prompt:"A sketch changes shape unexpectedly when one line is moved. What CAD concept helps control the intended geometry?",options:["Random colour assignment.","A larger title block.","Geometric constraints and dimensions that define relationships.","Exporting the sketch as a bitmap."],answerIndex:2,explanation:"Constraints encode geometric relationships so edits preserve design intent."},
      {id:"cad-d2",prompt:"A repeated fastener appears in many places in an assembly drawing. What is the benefit of using a reusable block or component?",options:["It prevents all future design errors.","It removes the need for dimensions.","It makes revision history unnecessary.","It supports consistent reuse and makes coordinated updates easier."],answerIndex:3,explanation:"Reusable components reduce duplication and support consistent changes across a design."}
    ],
    [
      {id:"cad-g1",prompt:"A manufactured part fails inspection even though the CAD model looks correct. What should the engineer compare?",options:["The drawing dimensions and tolerances, units, datum scheme, revision and inspection method against the approved requirements.","Only the screen colour.","The file name alone.","The number of layers."],answerIndex:0,explanation:"Verification must connect the released definition and tolerances to the actual inspection method and requirements."},
      {id:"cad-g2",prompt:"A 2D drawing was updated but the associated 3D model was not. What is the main risk?",options:["The file will automatically reconcile itself.","The drawing and model may represent different revisions; establish the authoritative source and update and verify linked deliverables.","The model becomes more accurate.","Only the print scale is affected."],answerIndex:1,explanation:"Uncontrolled divergence between model and drawing can lead to incorrect manufacture or review."}
    ],
    [
      {id:"cad-m1",prompt:"Two enclosure designs meet dimensional requirements but differ in assembly time and service access. What should a design review compare?",options:["Only the rendered appearance.","Only the number of CAD layers.","Assembly sequence, tolerances, access for maintenance, manufacturing constraints, cost and safety implications.","Which model was created first."],answerIndex:2,explanation:"Design selection should evaluate the full lifecycle and practical constraints, not appearance alone."},
      {id:"cad-m2",prompt:"Several engineers edit the same CAD project. Which revision-control practice is most reliable?",options:["Use filenames such as final-final-new.","Overwrite the shared file without recording changes.","Send untracked copies by personal email.","Use controlled check-in, revision identifiers, change descriptions and review of dependent drawings."],answerIndex:3,explanation:"Traceable revisions make design changes reviewable and help keep related deliverables aligned."}
    ],
    [
      {id:"cad-p1",prompt:"A doctoral project proposes a new method for checking CAD model conformity. What evidence is needed to support a contribution?",options:["A defined validation problem, comparison with established methods, repeatable test cases, error measures and transparent limitations.","A new tool name only.","A single successful screenshot.","A claim that the method is universally accurate."],answerIndex:0,explanation:"A research contribution requires a defined gap and repeatable evidence against credible comparison methods."},
      {id:"cad-p2",prompt:"A simulation predicts a component will withstand a load, but the model omits material variation and boundary-condition uncertainty. What should the researcher conclude?",options:["The prediction proves the component is safe.","The omitted assumptions limit the conclusion; test sensitivity and validate against appropriate physical or reference evidence.","The uncertainties can be ignored because software produced the result.","The result should be reported without the model settings."],answerIndex:1,explanation:"Simulation conclusions are conditional on assumptions; uncertainty and validation must be addressed and disclosed."}
    ]
  ];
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
      stageQuestion("sci-c1", "Which action is safest when observing a small insect?", ["Observe it without touching and return it to its habitat.","Put it in your mouth.","Pull off its legs.","Spray it with chemicals."], 0, "Observe living things gently and avoid harming them."),
      stageQuestion("sci-c2", "Which action is safest when observing a small insect?", ["Observe it without touching and return it to its habitat.","Put it in your mouth.","Pull off its legs.","Spray it with chemicals."], 0, "Observe living things gently and avoid harming them."),
      stageQuestion("sci-c3", "Which action is safest when observing a small insect?", ["Observe it without touching and return it to its habitat.","Put it in your mouth.","Pull off its legs.","Spray it with chemicals."], 0, "Observe living things gently and avoid harming them.")
    ],
    [
      stageQuestion("sci-d1", "A learner plants two identical seedlings but gives one less water. What should stay the same for a fair comparison?", ["The amount of sunlight, soil and pot size.","The amount of water.","The plant being measured.","The question being tested."], 0, "A fair test changes one factor and keeps other relevant conditions consistent."),
      stageQuestion("sci-d2", "A learner plants two identical seedlings but gives one less water. What should stay the same for a fair comparison?", ["The amount of sunlight, soil and pot size.","The amount of water.","The plant being measured.","The question being tested."], 0, "A fair test changes one factor and keeps other relevant conditions consistent."),
      stageQuestion("sci-d3", "A learner plants two identical seedlings but gives one less water. What should stay the same for a fair comparison?", ["The amount of sunlight, soil and pot size.","The amount of water.","The plant being measured.","The question being tested."], 0, "A fair test changes one factor and keeps other relevant conditions consistent.")
    ],
    [
      stageQuestion("sci-g1", "Why does a shadow change length during the day?", ["The Sun appears in different positions in the sky.","The object changes its mass.","The ground becomes transparent.","Light stops travelling."], 0, "The changing angle of sunlight changes the shadow."),
      stageQuestion("sci-g2", "Why does a shadow change length during the day?", ["The Sun appears in different positions in the sky.","The object changes its mass.","The ground becomes transparent.","Light stops travelling."], 0, "The changing angle of sunlight changes the shadow."),
      stageQuestion("sci-g3", "Why does a shadow change length during the day?", ["The Sun appears in different positions in the sky.","The object changes its mass.","The ground becomes transparent.","Light stops travelling."], 0, "The changing angle of sunlight changes the shadow.")
    ],
    [
      stageQuestion("sci-m1", "A stream near farms becomes cloudy after heavy rain. Which investigation is most useful?", ["Compare water clarity upstream and downstream and record rainfall and land use.","Assume the water is safe because it flows.","Taste the water to identify pollutants.","Report a cause without collecting evidence."], 0, "Systematic observations help investigate possible runoff without unsafe contact."),
      stageQuestion("sci-m2", "A stream near farms becomes cloudy after heavy rain. Which investigation is most useful?", ["Compare water clarity upstream and downstream and record rainfall and land use.","Assume the water is safe because it flows.","Taste the water to identify pollutants.","Report a cause without collecting evidence."], 0, "Systematic observations help investigate possible runoff without unsafe contact."),
      stageQuestion("sci-m3", "A stream near farms becomes cloudy after heavy rain. Which investigation is most useful?", ["Compare water clarity upstream and downstream and record rainfall and land use.","Assume the water is safe because it flows.","Taste the water to identify pollutants.","Report a cause without collecting evidence."], 0, "Systematic observations help investigate possible runoff without unsafe contact.")
    ],
    [
      stageQuestion("sci-p1", "A class claims a local tree species is declining. What evidence best supports the claim?", ["Repeated counts using the same method and locations over time.","One photograph of a single tree.","A rumour from one person.","A count from a different habitat each year."], 0, "Comparable repeated observations are stronger evidence of a population trend."),
      stageQuestion("sci-p2", "A class claims a local tree species is declining. What evidence best supports the claim?", ["Repeated counts using the same method and locations over time.","One photograph of a single tree.","A rumour from one person.","A count from a different habitat each year."], 0, "Comparable repeated observations are stronger evidence of a population trend."),
      stageQuestion("sci-p3", "A class claims a local tree species is declining. What evidence best supports the claim?", ["Repeated counts using the same method and locations over time.","One photograph of a single tree.","A rumour from one person.","A count from a different habitat each year."], 0, "Comparable repeated observations are stronger evidence of a population trend.")
    ]
  ];

  const SOCIAL_STUDIES_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("soc-c1", "Which action helps a community make a fair shared decision?", ["Listen to different views and agree on a clear process.","Let one person decide without discussion.","Ignore people affected by the decision.","Spread unverified claims."], 0, "Inclusive discussion and transparent procedures support fair decisions."),
      stageQuestion("soc-c2", "Which action helps a community make a fair shared decision?", ["Listen to different views and agree on a clear process.","Let one person decide without discussion.","Ignore people affected by the decision.","Spread unverified claims."], 0, "Inclusive discussion and transparent procedures support fair decisions."),
      stageQuestion("soc-c3", "Which action helps a community make a fair shared decision?", ["Listen to different views and agree on a clear process.","Let one person decide without discussion.","Ignore people affected by the decision.","Spread unverified claims."], 0, "Inclusive discussion and transparent procedures support fair decisions.")
    ],
    [
      stageQuestion("soc-d1", "A map scale says 1 cm represents 2 km. What does 3 cm represent?", ["6 km.","2 km.","3 km.","5 km."], 0, "Multiply the map distance by the scale: 3 × 2 km = 6 km."),
      stageQuestion("soc-d2", "A map scale says 1 cm represents 2 km. What does 3 cm represent?", ["6 km.","2 km.","3 km.","5 km."], 0, "Multiply the map distance by the scale: 3 × 2 km = 6 km."),
      stageQuestion("soc-d3", "A map scale says 1 cm represents 2 km. What does 3 cm represent?", ["6 km.","2 km.","3 km.","5 km."], 0, "Multiply the map distance by the scale: 3 × 2 km = 6 km.")
    ],
    [
      stageQuestion("soc-g1", "A learner compares two communities' access to water. What should be considered?", ["Distance, reliability, cost, quality and differences within each community.","Only the number of rivers on a map.","Only one household's experience.","Assume access is identical everywhere."], 0, "Access involves several measurable dimensions and can vary within communities."),
      stageQuestion("soc-g2", "A learner compares two communities' access to water. What should be considered?", ["Distance, reliability, cost, quality and differences within each community.","Only the number of rivers on a map.","Only one household's experience.","Assume access is identical everywhere."], 0, "Access involves several measurable dimensions and can vary within communities."),
      stageQuestion("soc-g3", "A learner compares two communities' access to water. What should be considered?", ["Distance, reliability, cost, quality and differences within each community.","Only the number of rivers on a map.","Only one household's experience.","Assume access is identical everywhere."], 0, "Access involves several measurable dimensions and can vary within communities.")
    ],
    [
      stageQuestion("soc-m1", "A local history account conflicts with an official record. What is the best approach?", ["Compare provenance, dates, purpose and independent sources, while noting uncertainty.","Automatically accept the newest account.","Delete the account that differs.","Choose whichever story is more dramatic."], 0, "Source criticism considers origin, context and corroboration."),
      stageQuestion("soc-m2", "A local history account conflicts with an official record. What is the best approach?", ["Compare provenance, dates, purpose and independent sources, while noting uncertainty.","Automatically accept the newest account.","Delete the account that differs.","Choose whichever story is more dramatic."], 0, "Source criticism considers origin, context and corroboration."),
      stageQuestion("soc-m3", "A local history account conflicts with an official record. What is the best approach?", ["Compare provenance, dates, purpose and independent sources, while noting uncertainty.","Automatically accept the newest account.","Delete the account that differs.","Choose whichever story is more dramatic."], 0, "Source criticism considers origin, context and corroboration.")
    ],
    [
      stageQuestion("soc-p1", "A community project may displace some residents. What should responsible planning include?", ["Consult affected groups, assess impacts and consider fair mitigation before decisions.","Announce the plan after construction begins.","Count only benefits to project owners.","Avoid documenting objections."], 0, "Participation and impact assessment help protect affected people and improve decisions."),
      stageQuestion("soc-p2", "A community project may displace some residents. What should responsible planning include?", ["Consult affected groups, assess impacts and consider fair mitigation before decisions.","Announce the plan after construction begins.","Count only benefits to project owners.","Avoid documenting objections."], 0, "Participation and impact assessment help protect affected people and improve decisions."),
      stageQuestion("soc-p3", "A community project may displace some residents. What should responsible planning include?", ["Consult affected groups, assess impacts and consider fair mitigation before decisions.","Announce the plan after construction begins.","Count only benefits to project owners.","Avoid documenting objections."], 0, "Participation and impact assessment help protect affected people and improve decisions.")
    ]
  ];

  const AGRICULTURE_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("agr-c1", "What is a good first step before planting a crop?", ["Check the crop's needs, season and local soil and water conditions.","Plant any seed in any season.","Apply the strongest chemical available.","Ignore the field condition."], 0, "Crop choice should fit local growing conditions and resources."),
      stageQuestion("agr-c2", "What is a good first step before planting a crop?", ["Check the crop's needs, season and local soil and water conditions.","Plant any seed in any season.","Apply the strongest chemical available.","Ignore the field condition."], 0, "Crop choice should fit local growing conditions and resources."),
      stageQuestion("agr-c3", "What is a good first step before planting a crop?", ["Check the crop's needs, season and local soil and water conditions.","Plant any seed in any season.","Apply the strongest chemical available.","Ignore the field condition."], 0, "Crop choice should fit local growing conditions and resources.")
    ],
    [
      stageQuestion("agr-d1", "Why should a farmer use compost that is properly matured?", ["It can improve soil organic matter while reducing risks from unfinished material.","It guarantees no pests will occur.","It replaces every crop nutrient in all soils.","It makes watering unnecessary."], 0, "Mature compost can support soil structure; nutrient needs still require assessment."),
      stageQuestion("agr-d2", "Why should a farmer use compost that is properly matured?", ["It can improve soil organic matter while reducing risks from unfinished material.","It guarantees no pests will occur.","It replaces every crop nutrient in all soils.","It makes watering unnecessary."], 0, "Mature compost can support soil structure; nutrient needs still require assessment."),
      stageQuestion("agr-d3", "Why should a farmer use compost that is properly matured?", ["It can improve soil organic matter while reducing risks from unfinished material.","It guarantees no pests will occur.","It replaces every crop nutrient in all soils.","It makes watering unnecessary."], 0, "Mature compost can support soil structure; nutrient needs still require assessment.")
    ],
    [
      stageQuestion("agr-g1", "A farmer wants to compare two seed varieties. What is the fairest small trial?", ["Use comparable plots, similar management and record germination and yield.","Give one variety better soil and more water.","Change several factors and record only the best result.","Select the variety based on seed packet colour."], 0, "Comparable conditions make varietal comparisons more informative."),
      stageQuestion("agr-g2", "A farmer wants to compare two seed varieties. What is the fairest small trial?", ["Use comparable plots, similar management and record germination and yield.","Give one variety better soil and more water.","Change several factors and record only the best result.","Select the variety based on seed packet colour."], 0, "Comparable conditions make varietal comparisons more informative."),
      stageQuestion("agr-g3", "A farmer wants to compare two seed varieties. What is the fairest small trial?", ["Use comparable plots, similar management and record germination and yield.","Give one variety better soil and more water.","Change several factors and record only the best result.","Select the variety based on seed packet colour."], 0, "Comparable conditions make varietal comparisons more informative.")
    ],
    [
      stageQuestion("agr-m1", "A crop shows yellowing leaves in patches. What should be done before applying fertiliser?", ["Inspect symptoms, soil moisture, pests and soil-test information where available.","Apply several fertilisers at once.","Assume every yellow leaf means nitrogen deficiency.","Spray pesticide without identifying a pest."], 0, "Diagnosis should precede treatment; several factors can cause yellowing."),
      stageQuestion("agr-m2", "A crop shows yellowing leaves in patches. What should be done before applying fertiliser?", ["Inspect symptoms, soil moisture, pests and soil-test information where available.","Apply several fertilisers at once.","Assume every yellow leaf means nitrogen deficiency.","Spray pesticide without identifying a pest."], 0, "Diagnosis should precede treatment; several factors can cause yellowing."),
      stageQuestion("agr-m3", "A crop shows yellowing leaves in patches. What should be done before applying fertiliser?", ["Inspect symptoms, soil moisture, pests and soil-test information where available.","Apply several fertilisers at once.","Assume every yellow leaf means nitrogen deficiency.","Spray pesticide without identifying a pest."], 0, "Diagnosis should precede treatment; several factors can cause yellowing.")
    ],
    [
      stageQuestion("agr-p1", "A farm enterprise reports profit but struggles to pay suppliers on time. What should be reviewed?", ["Cash-flow timing, receivables, inventory and payment obligations.","Only the annual sales total.","The colour of the farm logo.","Ignore cash records because profit is positive."], 0, "Profit and cash availability differ; cash-flow planning tracks timing."),
      stageQuestion("agr-p2", "A farm enterprise reports profit but struggles to pay suppliers on time. What should be reviewed?", ["Cash-flow timing, receivables, inventory and payment obligations.","Only the annual sales total.","The colour of the farm logo.","Ignore cash records because profit is positive."], 0, "Profit and cash availability differ; cash-flow planning tracks timing."),
      stageQuestion("agr-p3", "A farm enterprise reports profit but struggles to pay suppliers on time. What should be reviewed?", ["Cash-flow timing, receivables, inventory and payment obligations.","Only the annual sales total.","The colour of the farm logo.","Ignore cash records because profit is positive."], 0, "Profit and cash availability differ; cash-flow planning tracks timing.")
    ]
  ];


  const ENTREPRENEURSHIP_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("ent-c1", "A neighbour says they would buy a new snack product. What is the strongest next validation step?", ["Buy equipment immediately.", "Ask several likely customers about their current choices and test a small sample offer.", "Treat the neighbour's comment as proof of demand.", "Set a high price before checking costs."], 1, "A small, ethical test with likely customers provides stronger evidence than one supportive comment."),
      stageQuestion("ent-c2", "Which statement is the clearest value proposition?", ["We want to become famous.", "We sell many different things.", "For busy workers, we provide pre-ordered lunches for collection near their workplace.", "Our business will be the biggest."], 2, "A useful value proposition identifies a customer group, offer and relevant benefit."),
      stageQuestion("ent-c3", "A product sells for KES 500 and its direct unit cost is KES 320. What is the contribution before overheads?", ["KES 180", "KES 320", "KES 500", "KES 820"], 0, "KES 500 minus KES 320 equals KES 180; overheads still need to be covered.")
    ],
    [
      stageQuestion("ent-d1", "A pilot receives many compliments but few paid orders. What should the owner do?", ["Scale production based on compliments.", "Ignore the sales evidence.", "Change several parts of the offer without recording them.", "Investigate customer objections and test one clearly defined change with a measurable outcome."], 3, "A controlled pilot identifies why interest is not converting and tests an evidence-based adjustment."),
      stageQuestion("ent-d2", "Fixed monthly costs are KES 30,000 and contribution is KES 150 per unit. Approximately how many units cover fixed costs?", ["100", "200", "300", "450"], 1, "Break-even volume is fixed costs divided by contribution per unit: 30,000 ÷ 150 = 200 units."),
      stageQuestion("ent-d3", "A business plan has goals but no owners or dates. What is the most useful correction?", ["Add measurable milestones, accountable owners, deadlines and review points.", "Add a longer mission statement only.", "Remove the cost estimates.", "Assume the goals will happen automatically."], 0, "A milestone plan makes progress measurable and responsibilities explicit.")
    ],
    [
      stageQuestion("ent-g1", "Two customer segments show similar interest, but one has higher delivery costs and lower repeat purchase. Which analysis is most useful?", ["Choose the larger segment without further analysis.", "Compare segment-level contribution, acquisition cost, retention and service requirements.", "Use social-media followers as the only measure.", "Ignore delivery costs as operational details."], 1, "Segment economics should combine demand with the cost to acquire, serve and retain customers."),
      stageQuestion("ent-g2", "A forecast assumes every enquiry becomes a sale. What is the key analytical weakness?", ["It includes too many scenarios.", "It uses a written assumption.", "It confuses enquiries with conversions and overstates expected revenue.", "It includes customer research."], 2, "A defensible forecast uses evidence-based conversion assumptions and makes uncertainty visible."),
      stageQuestion("ent-g3", "A competitor lowers prices below your estimated unit cost. What should the business do first?", ["Copy the price immediately.", "Assume the competitor is profitable.", "Stop tracking costs.", "Reassess customer value, cost structure and strategic options before changing price."], 3, "Price decisions require an understanding of costs, differentiation and customer value, not imitation.")
    ],
    [
      stageQuestion("ent-m1", "A business is considering expansion into three counties. Which decision process is strongest?", ["Stage the expansion using demand evidence, operational capacity, cash scenarios, risk owners and stop/go criteria.", "Open all locations at once to maximise visibility.", "Use national population as the only demand measure.", "Assume current processes will scale unchanged."], 0, "A staged expansion tests assumptions and protects resources through explicit decision gates."),
      stageQuestion("ent-m2", "A growing enterprise depends on one supplier for a critical input. What should its risk plan prioritise?", ["Ignore the dependency while the supplier performs.", "Assess concentration risk, qualify alternatives and define continuity triggers.", "Increase advertising spend.", "Remove supplier performance records."], 1, "Supplier concentration is an operational risk requiring alternatives and continuity planning."),
      stageQuestion("ent-m3", "A management team reports revenue growth but declining cash reserves. What should the board examine?", ["Only the sales target.", "The number of new followers.", "Working-capital cycle, margins, receivables, inventory, capital expenditure and forecast scenarios.", "Only the launch calendar."], 2, "Growth can consume cash; management needs an integrated view of profitability and cash timing.")
    ],
    [
      stageQuestion("ent-p1", "A doctoral study asks whether a mentoring programme causes higher survival among micro-enterprises. What is the first design priority?", ["Select only businesses that survived.", "Define the outcome, target population, comparison strategy and plausible confounders before data collection.", "Use mentor testimonials as the sole evidence.", "Change the outcome after reviewing results."], 1, "A credible causal study defines outcomes and comparison logic in advance and addresses selection and confounding."),
      stageQuestion("ent-p2", "Participants disclose commercially sensitive business records. What safeguards are essential?", ["Publish identifiable records to support transparency.", "Collect every available document indefinitely.", "Use consent, data minimisation, secure access, retention limits and disclosure controls.", "Share raw records with all interviewees."], 2, "Commercially sensitive data require a justified collection scope and strong confidentiality controls."),
      stageQuestion("ent-p3", "A pilot finds an association between business training and revenue growth. What conclusion is justified?", ["Training definitely caused the growth.", "The association proves the programme works for every enterprise.", "No further analysis is needed.", "The association is preliminary; evaluate baseline differences, selection, measurement and alternative explanations."], 3, "An observed association does not establish causation without a defensible design and careful interpretation.")
    ]
  ];

  const ECOMMERCE_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("ecom-c1", "Which detail should a seller include in a product listing?", ["Accurate condition, price, availability and delivery terms.", "A claim that the item is perfect regardless of condition.", "A copied image without permission.", "A price that excludes mandatory charges without explanation."], 0, "A truthful listing gives buyers the material information needed to make an informed choice."),
      stageQuestion("ecom-c2", "A buyer sends a payment screenshot. What should the seller do before dispatch?", ["Dispatch immediately based on the image.", "Verify the transaction in the official payment account or provider record and match it to the order.", "Ask the buyer to send a PIN.", "Mark every order as paid at the end of the day."], 1, "A screenshot can be altered; payment must be verified through the official channel."),
      stageQuestion("ecom-c3", "A customer orders a medium blue shirt. Which check helps prevent a fulfilment error?", ["Pack the first blue shirt available.", "Use the customer's profile photo.", "Match the order record to the correct SKU, size, colour and delivery details.", "Change the order after dispatch."], 2, "Order picking should be checked against the recorded item variants and recipient details.")
    ],
    [
      stageQuestion("ecom-d1", "A store often accepts orders for items that are out of stock. Which control is most appropriate?", ["Hide stock counts from staff.", "Wait for complaints before acting.", "Cancel orders without notifying buyers.", "Maintain a reconciled stock record, define reservation rules and test stock updates across sales channels."], 3, "Reliable inventory controls reduce overselling and support accurate customer communication."),
      stageQuestion("ecom-d2", "A delivery is delayed beyond the stated estimate. What is the best customer-service response?", ["Notify the buyer promptly, explain the known status and offer the available options under the stated terms.", "Wait until the buyer complains.", "Mark the order delivered.", "Delete the dispatch record."], 0, "Timely, accurate updates preserve trust and create a traceable service record."),
      stageQuestion("ecom-d3", "Which measure best tracks how many product-page visitors complete a purchase?", ["Average parcel weight.", "Conversion rate.", "Number of supplier invoices.", "Warehouse rent."], 1, "Conversion rate measures completed desired actions relative to the defined visitor group.")
    ],
    [
      stageQuestion("ecom-g1", "Traffic increases but completed orders remain flat. Which analysis should come first?", ["Increase traffic without inspecting the store.", "Assume customers are not interested.", "Examine funnel steps, page errors, pricing, delivery charges, trust signals and checkout abandonment.", "Remove order tracking."], 2, "A funnel analysis identifies where interested visitors fail to complete the transaction."),
      stageQuestion("ecom-g2", "A product has a 20% gross margin before delivery, platform fees and returns. What is the key concern?", ["Gross margin alone may overstate contribution; include fulfilment, payment, acquisition and return costs.", "The product is automatically profitable.", "Returns do not affect unit economics.", "Platform fees are not business costs."], 0, "Unit economics must include the costs required to acquire and fulfil each order."),
      stageQuestion("ecom-g3", "A marketplace changes its seller fee structure. What should the seller do?", ["Keep the old price without review.", "Recalculate contribution and customer-facing total price, then assess contract and disclosure obligations.", "Hide the fee change from customers.", "Delete historical sales data."], 1, "Fee changes affect margin and pricing; sellers should reassess costs and maintain transparent terms.")
    ],
    [
      stageQuestion("ecom-m1", "An online retailer plans to integrate marketplace, website and warehouse stock. Which architecture decision is most important?", ["Let each channel maintain unrelated stock counts.", "Use manual edits without audit history.", "Define a reliable source of truth, synchronisation rules, exception handling and reconciliation controls.", "Prioritise visual design over order integrity."], 2, "Multi-channel fulfilment depends on consistent inventory authority and controlled exception handling."),
      stageQuestion("ecom-m2", "A fraud-control rule blocks many legitimate buyers. How should it be improved?", ["Increase the block rate regardless of impact.", "Remove all payment checks.", "Hide the false-positive rate.", "Evaluate fraud loss and false positives by segment, tune proportionate controls and provide a safe review path."], 3, "Fraud prevention must balance loss reduction with legitimate customer access and transparent review."),
      stageQuestion("ecom-m3", "A retailer wants to reuse customer purchase data for a new marketing purpose. What governance review is required?", ["Assess lawful basis, notice, purpose compatibility, minimisation, security and opt-out requirements before use.", "Assume purchase means unlimited consent.", "Export the data to all partners.", "Keep no record of the decision."], 0, "Customer data use must be justified, transparent and consistent with applicable privacy obligations.")
    ],
    [
      stageQuestion("ecom-p1", "A doctoral study tests whether free delivery increases repeat purchases. Which design is strongest?", ["Compare unrelated stores without adjusting for differences.", "Define repeat purchase and observation period, use a defensible comparison or randomised design where feasible, and report limitations.", "Count clicks as repeat purchases.", "Exclude customers who do not return."], 1, "A valid evaluation needs a clear outcome, appropriate comparison and transparent treatment of bias."),
      stageQuestion("ecom-p2", "Order logs include names, addresses and purchase histories. What is the appropriate research approach?", ["Publish raw logs for reproducibility.", "Collect additional identifiers by default.", "Minimise and pseudonymise data, restrict access, establish ethical and lawful grounds and define retention.", "Share full records with the entire research team."], 2, "Research reproducibility does not justify exposing identifiable customer data."),
      stageQuestion("ecom-p3", "Two studies report different effects of online reviews on conversion. What should a researcher compare?", ["Only the journal names.", "Which result is larger.", "The colour and layout of the charts.", "Product category, review quality, platform context, audience, methods and outcome definitions."], 3, "Differences in context and measurement may explain why findings are not directly comparable.")
    ]
  ];

  const LEADERSHIP_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("lead-c1", "Which message gives a colleague the clearest instruction?", ["Please finish the stock report by 3 p.m. Thursday and send it to the team folder.", "Do that thing soon.", "You know what I mean.", "Handle it when possible."], 0, "A clear instruction identifies the task, deadline and destination."),
      stageQuestion("lead-c2", "What is active listening?", ["Preparing your reply while the other person speaks.", "Listening, asking clarifying questions and summarising to check understanding.", "Interrupting to correct every detail.", "Agreeing with everything without question."], 1, "Active listening checks meaning rather than assuming the speaker has been understood."),
      stageQuestion("lead-c3", "Which feedback is most constructive?", ["You are always careless.", "Everyone thinks you are difficult.", "The report missed two required figures; please verify the checklist before resubmitting.", "You should simply do better."], 2, "Specific feedback describes observable work and gives a practical next step.")
    ],
    [
      stageQuestion("lead-d1", "A manager delegates a task but gives no authority or deadline. What should be clarified?", ["Only the manager's job title.", "The employee's personal interests.", "Nothing; delegation means full transfer of accountability.", "Expected result, decision authority, resources, deadline and check-in points."], 3, "Effective delegation aligns responsibility with authority, resources and agreed review."),
      stageQuestion("lead-d2", "Two team members disagree about how to meet a deadline. What should the leader do first?", ["Clarify the deliverables, constraints and estimates, then facilitate an evidence-based agreement.", "Assign blame publicly.", "Ignore both views.", "Choose the loudest person's plan."], 0, "A fair resolution makes the work and constraints visible before deciding."),
      stageQuestion("lead-d3", "A team repeatedly misses a weekly target. Which response is most useful?", ["Lower the target without investigation.", "Review the measure, workload, dependencies and barriers with the team, then agree an owned improvement.", "Hide missed results.", "Replace the team without diagnosis."], 1, "Performance improvement starts with understanding causes and agreeing measurable actions.")
    ],
    [
      stageQuestion("lead-g1", "A change initiative receives resistance from frontline staff. Which analysis is most complete?", ["Label all resistance as negativity.", "Communicate the decision once and stop listening.", "Map stakeholder concerns, incentives, workflow impact, capability and channels for meaningful feedback.", "Exclude frontline staff from planning."], 2, "Change analysis should examine practical impacts and stakeholder perspectives, not assume resistance is irrational."),
      stageQuestion("lead-g2", "A leader says the team is psychologically safe because nobody challenges decisions. What is the weakness in this conclusion?", ["Silence may reflect fear or low voice; seek evidence that people can raise concerns without retaliation.", "Silence proves agreement.", "Psychological safety means no disagreement.", "The leader's opinion is sufficient evidence."], 0, "A lack of visible disagreement is not proof of safety; examine whether dissent is genuinely possible."),
      stageQuestion("lead-g3", "Which evidence best supports a claim that a leadership intervention improved team performance?", ["A single positive comment.", "Predefined outcome measures, baseline context, multiple evidence sources and a review of alternative explanations.", "The leader's confidence.", "A photograph of the team."], 1, "Evaluation should use defined measures and triangulated evidence rather than anecdote alone.")
    ],
    [
      stageQuestion("lead-m1", "An organisation has inconsistent leadership decisions across departments. What governance response is strongest?", ["Require identical decisions in every context.", "Add more approval signatures without clarifying roles.", "Publish values but leave accountability undefined.", "Define decision rights, escalation routes, evidence expectations, accountability and periodic review while allowing justified local discretion."], 3, "Good governance clarifies authority and accountability without removing context-sensitive judgement."),
      stageQuestion("lead-m2", "A restructuring improves short-term output but increases staff turnover and errors. What should executives do?", ["Evaluate the full impact across service quality, workload, retention, risk and longer-term outcomes before declaring success.", "Report output only.", "Suppress staff feedback.", "Assume turnover is unrelated."], 0, "A balanced evaluation considers intended and unintended consequences across time."),
      stageQuestion("lead-m3", "A senior leader has a personal interest in a supplier decision. What is the appropriate control?", ["Allow the leader to approve it privately.", "Disclose the interest, recuse where appropriate and use an independent documented decision process.", "Remove the procurement record.", "Ask the supplier to decide."], 1, "Disclosure, recusal and independent review protect decision integrity.")
    ],
    [
      stageQuestion("lead-p1", "A doctoral study evaluates whether a leadership-development intervention improves team voice. What is the first methodological requirement?", ["Assume the intervention works.", "Interview only the programme sponsor.", "Define team voice, select valid measures and justify sampling, comparison and timing before collecting data.", "Change the outcome after reviewing responses."], 2, "A rigorous study operationalises the construct and predefines a defensible evaluation method."),
      stageQuestion("lead-p2", "Interviews may reveal workplace misconduct and identifiable staff experiences. What must the research protocol address?", ["Publish names to demonstrate credibility.", "Promise absolute confidentiality regardless of legal limits.", "Store recordings on a public drive.", "Informed consent, confidentiality limits, secure handling, participant risk and appropriate escalation procedures."], 3, "Sensitive workplace research needs clear consent, privacy protections and an honest account of confidentiality limits."),
      stageQuestion("lead-p3", "A researcher finds that leadership training correlates with higher engagement, but participants volunteered. What is the main limitation?", ["Self-selection may explain some differences, so causal claims require a stronger comparison or sensitivity analysis.", "Correlation automatically proves causation.", "Volunteers represent every employee.", "Engagement cannot be measured."], 0, "Volunteer selection can confound results and must be addressed before making causal claims.")
    ]
  ];


  const PROJECT_MANAGEMENT_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("pm-c1", "A community team is organising a one-day skills workshop. What should the project lead define first?", ["The objective, intended participants, deliverables and success criteria.", "The colour of the event banner.", "A list of unrelated future projects.", "A final expense total before any scope is agreed."], 0, "A clear objective, scope and measurable result establish what the project must deliver."),
      stageQuestion("pm-c2", "A task has to be completed before the venue can be prepared. How should the plan show this?", ["Treat both tasks as unrelated.", "Record the dependency and sequence the tasks accordingly.", "Remove the earlier task from the schedule.", "Give both tasks the same owner without checking capacity."], 1, "Dependencies determine the order in which work can safely proceed."),
      stageQuestion("pm-c3", "A project team member is unsure who approves a deliverable. What should the project lead provide?", ["A larger budget.", "An informal verbal rumour.", "A clear responsibility and approval assignment.", "A later deadline without explanation."], 2, "Defined roles and approval authority reduce confusion and rework.")
    ],
    [
      stageQuestion("pm-d1", "A supplier says a key delivery will arrive late. What is the most useful first response?", ["Ignore the update until the due date.", "Change the project objective without consultation.", "Hide the delay from the sponsor.", "Assess schedule impact, dependencies and options, then update the risk and action plan."], 3, "The project lead should assess consequences and coordinate a documented response."),
      stageQuestion("pm-d2", "A stakeholder requests an additional feature after scope approval. What control should be used?", ["Record a change request and assess impact on scope, time, cost, quality and risk before approval.", "Add it immediately and keep the original deadline.", "Ask a developer to decide privately.", "Delete the original scope baseline."], 0, "Formal change control makes trade-offs visible and prevents uncontrolled scope growth."),
      stageQuestion("pm-d3", "Which evidence best supports reporting that a milestone is complete?", ["A team member says it is probably done.", "The agreed deliverable has been checked against acceptance criteria and recorded.", "The calendar date has passed.", "The project has spent its full budget."], 1, "Milestone completion should be based on verified deliverables, not elapsed time or spend.")
    ],
    [
      stageQuestion("pm-g1", "A project is on schedule but quality defects are increasing. Which analysis is most appropriate?", ["Declare success because the dates are being met.", "Remove quality checks to protect the schedule.", "Analyse defect trends, causes, rework and acceptance criteria, then evaluate corrective options.", "Report only the schedule indicator."], 2, "Project performance must be assessed across scope, schedule, cost and quality, not one metric."),
      stageQuestion("pm-g2", "A project has several uncertain risks with different likelihoods and impacts. How should they be prioritised?", ["Address them in alphabetical order.", "Treat every risk as equally severe.", "Ignore risks without a confirmed event.", "Use a consistent likelihood-impact assessment, assign owners and review exposure and response plans."], 3, "A transparent risk assessment supports proportionate action and clear ownership."),
      stageQuestion("pm-g3", "A project has a favourable cost variance but unfinished work is being deferred. What should the manager examine?", ["Whether earned progress, remaining scope, forecast cost and schedule still support the reported position.", "Only the cash remaining in the bank.", "Whether the status colour looks positive.", "Whether the team can stop recording work."], 0, "Cost figures need to be interpreted alongside earned progress, outstanding scope and forecast performance.")
    ],
    [
      stageQuestion("pm-m1", "An organisation repeatedly launches projects that compete for the same specialists. What portfolio-level response is strongest?", ["Allow each project to reserve unlimited resources.", "Prioritise initiatives against strategic value, capacity, dependencies and risk, with governance for trade-offs.", "Rank projects by sponsor seniority alone.", "Remove resource forecasting."], 1, "Portfolio governance aligns investment and scarce capacity with organisational priorities."),
      stageQuestion("pm-m2", "A transformation programme delivers outputs but benefits are not materialising. What should the programme board require?", ["Close benefits tracking at delivery.", "Assume outputs automatically create benefits.", "Revisit benefit ownership, baseline measures, adoption assumptions and post-delivery accountability.", "Measure only the number of activities completed."], 2, "Benefits need explicit owners, measures and adoption plans beyond the delivery of outputs."),
      stageQuestion("pm-m3", "A project governance framework is slowing urgent decisions. What is the best redesign principle?", ["Remove all controls.", "Require executive approval for every minor task.", "Keep decision rights undocumented.", "Use proportionate thresholds, delegated authority, escalation triggers and auditable exceptions."], 3, "Good governance balances control and responsiveness through clear, risk-based decision rights.")
    ],
    [
      stageQuestion("pm-p1", "A doctoral researcher studies whether adaptive project governance improves outcomes. What is the strongest starting point?", ["Define governance and outcome constructs, formulate a testable question and justify a design and comparison strategy.", "Assume adaptive governance is always superior.", "Select only successful projects after seeing the results.", "Use project completion dates as the sole measure of success."], 0, "A defensible study operationalises its concepts and specifies a suitable method before analysing results."),
      stageQuestion("pm-p2", "Project records include commercially sensitive budgets and staff performance information. What should the research protocol do?", ["Publish raw records for transparency.", "Minimise and protect data, define lawful access, consent where required, retention and disclosure safeguards.", "Copy all records to a personal account.", "Promise anonymity without checking whether individuals can be re-identified."], 1, "Sensitive project data require justified access, confidentiality safeguards and honest limits on anonymity."),
      stageQuestion("pm-p3", "A study finds that projects using a particular framework finish faster. What is the key caution?", ["The framework caused faster delivery in every context.", "The result needs no replication.", "Selection effects, project complexity, team capability and measurement differences may explain the association.", "The finding proves all other frameworks are ineffective."], 2, "Observational associations require careful treatment of confounding and limits to generalisation.")
    ]
  ];

  const DATA_ANALYSIS_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("data-c1", "A learner receives a spreadsheet of monthly sales. What should be checked before calculating totals?", ["Whether the data has clear headings, consistent units, valid dates and missing or duplicate records.", "Whether the chart has attractive colours.", "Whether every value is converted to text.", "Whether the original file is deleted."], 0, "Basic data inspection helps prevent misleading calculations from inconsistent or incomplete records."),
      stageQuestion("data-c2", "Which spreadsheet formula is appropriate for adding values in cells B2 through B10?", ["=COUNT(B2:B10)", "=SUM(B2:B10)", "=AVERAGE(B2:B10)", "=MAX(B2:B10)"], 1, "SUM adds the numeric values in the specified range."),
      stageQuestion("data-c3", "A chart has no title or labelled axes. What is the main problem?", ["It automatically changes the underlying data.", "It proves the data is inaccurate.", "Readers may not understand what the values and categories represent.", "It prevents the workbook from being saved."], 2, "Titles and axis labels provide context needed to interpret a visualisation.")
    ],
    [
      stageQuestion("data-d1", "A monthly report contains the same invoice twice. What should the analyst do?", ["Delete one row without checking.", "Keep both because the total is higher.", "Change the invoice number.", "Trace the records to source evidence, confirm the duplicate and document the correction."], 3, "Data cleaning should be traceable and supported by source checks."),
      stageQuestion("data-d2", "A spreadsheet formula gives different results when copied down a column. What should be checked?", ["Relative and absolute cell references and the intended formula logic.", "The computer wallpaper.", "The worksheet tab colour.", "The file's display zoom only."], 0, "Reference behaviour affects copied formulas; verify cell references and test representative rows."),
      stageQuestion("data-d3", "A manager asks for average sales by region. Which step is essential before grouping?", ["Assume every region label is consistent.", "Standardise category labels and check that each record belongs to the correct region.", "Remove all low sales values.", "Sort the data by font colour."], 1, "Consistent categories are necessary for meaningful group summaries.")
    ],
    [
      stageQuestion("data-g1", "A dataset has a few extremely high values that pull the mean upward. What should the analyst report?", ["Only the mean and no context.", "Delete the high values automatically.", "Inspect the values and compare mean with median and distribution, explaining any justified treatment.", "Replace every high value with zero."], 2, "Distribution-aware analysis avoids hiding valid extremes or allowing them to distort interpretation."),
      stageQuestion("data-g2", "A dashboard shows that advertising spend and sales rise together. What can be concluded?", ["Advertising definitely caused all additional sales.", "The relationship applies to every customer.", "No other variables matter.", "There is an association; causal claims need a suitable design and consideration of confounders."], 3, "Correlation alone does not establish causation."),
      stageQuestion("data-g3", "A dataset has many missing values in one important field. What is the soundest approach?", ["Assess the pattern and likely cause of missingness, quantify its effect and justify any handling method.", "Replace every missing value with zero without review.", "Hide the affected rows.", "Report the analysis as complete without mentioning missingness."], 0, "Missing-data handling should be justified because it can introduce bias or change conclusions.")
    ],
    [
      stageQuestion("data-m1", "An organisation combines customer data from several systems. Which design should be prioritised?", ["Allow each system to redefine customer identifiers independently.", "Establish data definitions, lineage, access controls, quality rules and governed integration.", "Copy all data into public spreadsheets.", "Remove metadata to simplify the warehouse."], 1, "Governed integration improves consistency, traceability, security and reuse."),
      stageQuestion("data-m2", "A predictive model performs well on training data but poorly on new records. What is the likely issue to investigate?", ["The chart font is too small.", "The training score proves deployment readiness.", "Overfitting, data leakage, distribution shift and validation design.", "The model needs more decorative dashboard elements."], 2, "Generalisation failure requires checking model complexity and the validity of evaluation data."),
      stageQuestion("data-m3", "Executives want one performance metric for a complex service. What is the best recommendation?", ["Choose the easiest number to collect.", "Optimise the metric even if service quality declines.", "Avoid documenting trade-offs.", "Use a balanced measurement framework with clear definitions, guardrails and limitations."], 3, "A balanced framework reduces the risk that a single metric distorts behaviour or hides harms.")
    ],
    [
      stageQuestion("data-p1", "A doctoral study proposes a new method for analysing public-service data. What makes the contribution defensible?", ["A clear research gap, reproducible method, justified data and comparison, transparent evaluation and limitations.", "A claim of novelty without a literature review.", "A large dataset regardless of relevance.", "A favourable result selected after testing many alternatives."], 0, "A research contribution must be situated in prior work and evaluated transparently."),
      stageQuestion("data-p2", "A dataset contains sensitive personal information. Which approach best supports responsible analysis?", ["Publish identifiable rows so others can check the work.", "Use data minimisation, appropriate lawful and ethical approvals, de-identification where suitable, access controls and retention limits.", "Collect additional identifiers just in case.", "Assume removing names guarantees anonymity."], 1, "Privacy protection requires layered safeguards; removing direct identifiers alone may not prevent re-identification."),
      stageQuestion("data-p3", "Two analysts obtain different results from the same dataset. What should be compared first?", ["Their job titles.", "The colours used in their charts.", "Data preparation, definitions, exclusions, code, assumptions and statistical methods.", "Which result is more favourable to management."], 2, "Reproducibility depends on comparing the full analytical workflow and assumptions.")
    ]
  ];

  const PROCUREMENT_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("proc-c1", "A school needs to buy learning materials. What should be prepared before requesting supplier prices?", ["A clear description of the need, quantities, specifications and required delivery date.", "A preferred supplier's logo.", "A purchase order with no item details.", "A payment confirmation before selecting the goods."], 0, "Clear requirements allow suppliers to quote on a comparable basis."),
      stageQuestion("proc-c2", "Why should a buyer compare more than the quoted price?", ["Price is the only factor in every purchase.", "Quality, suitability, delivery, warranty and total cost can affect value.", "The cheapest offer is always compliant.", "Supplier reliability is irrelevant."], 1, "Value for money considers the full requirement and lifecycle, not just the headline price."),
      stageQuestion("proc-c3", "A delivery arrives. What is the appropriate receiving check?", ["Sign for everything without inspection.", "Pay again before opening the package.", "Compare the delivered items and quantities with the order and delivery documents, recording discrepancies.", "Discard the delivery note."], 2, "Receiving checks confirm that goods match the authorised order and create evidence of exceptions.")
    ],
    [
      stageQuestion("proc-d1", "Two supplier invoices refer to the same order and amount. What should accounts payable do?", ["Pay both to avoid delay.", "Delete the purchase order.", "Change the supplier name.", "Check invoice identifiers, receipt records and prior payments before approving either invoice."], 3, "Duplicate-payment controls require matching records and verification before payment."),
      stageQuestion("proc-d2", "A supplier cannot meet the agreed delivery date. What should the procurement officer do?", ["Document the issue, assess operational impact and apply the contract's escalation or remedy process.", "Ignore the delay.", "Alter the signed contract without authority.", "Mark the goods as received."], 0, "Supplier performance issues should be recorded and managed under the agreed contract and approval process."),
      stageQuestion("proc-d3", "A purchase request lacks an approved budget code. What is the correct action?", ["Use another department's code without permission.", "Return it for clarification and authorised budget confirmation before commitment.", "Ask the supplier to choose the code.", "Split the request to avoid review."], 1, "Budget authority must be confirmed before the organisation commits funds.")
    ],
    [
      stageQuestion("proc-g1", "A tender evaluation has weighted criteria. What makes the decision defensible?", ["Change weights after seeing the bids.", "Select the supplier with the best presentation only.", "Apply published criteria consistently, retain evidence and document conflicts and reasons.", "Discard evaluation notes after award."], 2, "Consistent criteria and a clear audit trail support fairness and accountability."),
      stageQuestion("proc-g2", "A supplier offers a gift to an evaluator during a live tender. What should happen?", ["Accept it privately.", "Share it with the evaluation panel.", "Ignore the conflict because the supplier is familiar.", "Disclose the offer, follow conflict-of-interest rules and remove or manage the evaluator's involvement as required."], 3, "Gift disclosure and conflict controls protect procurement integrity."),
      stageQuestion("proc-g3", "A buyer wants to compare suppliers on total cost of ownership. Which costs may be relevant?", ["Purchase, delivery, installation, operation, maintenance, downtime and disposal costs where applicable.", "Only the first invoice.", "Only the supplier's advertising budget.", "Only the cost of the purchase request form."], 0, "Lifecycle cost analysis captures costs that arise beyond the initial purchase.")
    ],
    [
      stageQuestion("proc-m1", "An organisation depends on one supplier for a critical service. Which strategy is most appropriate?", ["Assume the supplier will never fail.", "Assess concentration and continuity risk, define contingency options and monitor supplier resilience.", "Remove contract performance measures.", "Stop reviewing service levels."], 1, "Critical supplier management should address continuity, concentration and recovery options."),
      stageQuestion("proc-m2", "A procurement team wants to improve sustainability without weakening value for money. What should it do?", ["Use an undefined sustainability score.", "Exclude all small suppliers automatically.", "Set relevant, measurable and proportionate lifecycle criteria and evaluate them transparently.", "Ignore the actual supply-chain evidence."], 2, "Sustainability criteria should be relevant, measurable and consistently applied."),
      stageQuestion("proc-m3", "A contract has repeated service failures despite penalty clauses. What is the strongest management response?", ["Apply penalties without reviewing root causes.", "Renew automatically.", "Remove the performance record.", "Analyse service data and root causes, enforce appropriate remedies and assess improvement, transition or termination options."], 3, "Contract management combines performance evidence, remedies and a considered decision on future service.")
    ],
    [
      stageQuestion("proc-p1", "A doctoral study examines whether competitive tendering improves public procurement outcomes. What is essential?", ["Define outcomes and context, justify a comparative design and address selection, market structure and policy confounders.", "Assume competition always reduces total cost.", "Use tender price as the only outcome.", "Select only successful procurements."], 0, "A rigorous study must define performance and account for factors that influence both competition and outcomes."),
      stageQuestion("proc-p2", "Procurement research uses confidential supplier bids. What safeguards are needed?", ["Publish bids with supplier identities.", "Obtain appropriate access authority, minimise data, protect confidentiality and define retention and reporting controls.", "Send bids to competing suppliers.", "Assume commercial data have no privacy or confidentiality concerns."], 1, "Commercially sensitive procurement records require controlled access and careful disclosure."),
      stageQuestion("proc-p3", "A study finds that framework agreements are associated with lower prices. What limitation should be examined?", ["Whether the report uses a large font.", "Whether all suppliers have the same logo.", "Differences in purchase volume, item specifications, market conditions and supplier selection may explain the association.", "Whether the result supports the researcher's preferred policy."], 2, "Comparable specifications and context are necessary before interpreting price differences as an effect.")
    ]
  ];


  const FREELANCING_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("free-c1", "A new freelancer wants to offer graphic-design services. What is the best first step?", ["Identify a clear service, target client and realistic sample of work.", "Promise every service to every client.", "Buy expensive equipment before defining the work.", "Copy another freelancer's portfolio."], 0, "A defined service and relevant original sample help a freelancer communicate capability honestly."),
      stageQuestion("free-c2", "A prospective client asks for a price. What should the freelancer clarify first?", ["The client's personal password.", "Scope, deliverables, timeline, revision expectations and required inputs.", "Whether the client will provide a public testimonial.", "The freelancer's unrelated expenses."], 1, "A clear brief supports a fair quote and reduces misunderstandings."),
      stageQuestion("free-c3", "Which portfolio item is most appropriate to publish?", ["A client's confidential file without permission.", "A fabricated project described as paid client work.", "An original sample or authorised work with an accurate description of the freelancer's role.", "A copied design with the original creator's name removed."], 2, "A portfolio must respect permission, attribution and truthful representation.")
    ],
    [
      stageQuestion("free-d1", "A client requests extra work outside the agreed brief. What should the freelancer do?", ["Complete it silently and absorb the cost.", "Ignore the request.", "Send an invoice without explaining the change.", "Document the change, estimate its impact and obtain agreement before proceeding."], 3, "Change control protects both parties by agreeing scope, time and cost before additional work."),
      stageQuestion("free-d2", "A freelancer receives a project deposit. What is the soundest recordkeeping practice?", ["Record the receipt against the agreed project and retain the payment and contract evidence.", "Treat it as profit without considering remaining obligations.", "Delete the proposal after payment.", "Share the client's payment details publicly."], 0, "Traceable records support project accounting, reconciliation and clear client communication."),
      stageQuestion("free-d3", "A client sends a suspicious link and asks the freelancer to sign in with their work-platform password. What should happen?", ["Enter credentials to avoid losing the job.", "Avoid the link and verify the request through the platform's official channel.", "Send the password by email instead.", "Disable account security."], 1, "Independent verification helps prevent phishing and account takeover.")
    ],
    [
      stageQuestion("free-g1", "A freelancer has many enquiries but few paid projects. Which analysis is most useful?", ["Increase prices without examining the process.", "Assume every enquiry is unsuitable.", "Track lead sources, response time, proposal fit, conversion and reasons for lost work.", "Stop recording enquiries."], 2, "A simple sales funnel helps locate where potential clients disengage."),
      stageQuestion("free-g2", "A freelancer depends on one platform for nearly all income. What is the main business risk?", ["The portfolio will become too large.", "Invoices will always be paid early.", "There is no risk if the platform is popular.", "Platform policy, account or demand changes could interrupt most income; diversify channels and maintain direct client relationships appropriately."], 3, "Concentration risk can threaten business continuity when one platform controls access to clients."),
      stageQuestion("free-g3", "A freelancer wants to estimate a sustainable project price. Which calculation is most defensible?", ["Include delivery time, overhead, platform/payment fees, revisions, taxes where applicable and a justified margin.", "Use only the competitor's lowest advertised price.", "Ignore unpaid administration time.", "Set a price based solely on the client's budget."], 0, "A sustainable price reflects the full cost and effort of delivering the service.")
    ],
    [
      stageQuestion("free-m1", "A small agency is deciding whether to hire contractors or employees for recurring work. What should guide the decision?", ["Choose whichever arrangement avoids written agreements.", "Assess workload continuity, control, legal classification, capability, cost, confidentiality and operational risk.", "Assume every contractor relationship has the same legal status.", "Make the decision only on the first month's cost."], 1, "Workforce design requires a balanced assessment of legal, operational and financial factors."),
      stageQuestion("free-m2", "An agency wants to improve delivery quality across multiple clients. Which system is most valuable?", ["Rely on memory and informal messages.", "Allow each team member to define completion differently.", "Use documented briefs, milestones, quality criteria, review ownership and client acceptance records.", "Remove project retrospectives."], 2, "Consistent delivery controls improve accountability and repeatability without removing client-specific requirements."),
      stageQuestion("free-m3", "A contractor proposes using a client's work as a public case study. What should the agency check?", ["Whether the work looks impressive.", "Whether the contractor has already posted it.", "Whether competitors have published similar work.", "Contractual rights, client permission, confidentiality, personal data and accurate attribution."], 3, "Publication requires rights and permission checks, even when the work is complete.")
    ],
    [
      stageQuestion("free-p1", "A doctoral study investigates income stability among platform-based freelancers. What is the strongest design starting point?", ["Define income stability and the target population, justify sampling and time period, and address platform and sector differences.", "Interview only the highest earners.", "Treat one month's income as a complete measure of stability.", "Assume platform work is identical across countries."], 0, "A rigorous study defines its constructs and sampling frame while accounting for contextual differences."),
      stageQuestion("free-p2", "Freelancer interviews may reveal client identities and commercially sensitive rates. What safeguards should be specified?", ["Publish raw transcripts with names.", "Obtain informed consent, minimise identifiers, secure records and explain confidentiality limits and retention.", "Collect client contracts without permission.", "Promise absolute anonymity without assessing re-identification risk."], 1, "Research ethics require proportionate collection, secure handling and honest confidentiality commitments."),
      stageQuestion("free-p3", "A survey finds that freelancers using one platform report higher earnings. What is the key interpretive caution?", ["The platform caused higher earnings for every user.", "The result proves other platforms are inferior.", "Self-selection, experience, occupation and hours worked may explain the observed difference.", "No further evidence is needed."], 2, "Observational comparisons may be affected by selection and confounding factors.")
    ]
  ];

  const AI_RESPONSIBLE_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("air-c1", "What is a responsible way to use an AI assistant for a school assignment?", ["Use it to explain a concept, then check the explanation and follow the teacher's rules for disclosure.", "Submit every generated sentence as verified fact.", "Ask it to invent references.", "Share private login details so it can work faster."], 0, "AI can support learning, but outputs need checking and use must follow applicable academic rules."),
      stageQuestion("air-c2", "An AI tool gives a confident answer with no source. What should the learner do?", ["Assume confidence means accuracy.", "Verify important claims against reliable sources before relying on them.", "Repeat the answer as a fact.", "Create a source that appears to support it."], 1, "Fluent output can still be wrong; independent verification is essential."),
      stageQuestion("air-c3", "Which information should generally not be pasted into an unapproved public AI tool?", ["A fictional example.", "A public definition.", "Private customer records, passwords or sensitive personal information.", "A general study question."], 2, "Sensitive information should not be disclosed to tools without appropriate approval and safeguards.")
    ],
    [
      stageQuestion("air-d1", "A business uses AI to draft customer replies. What control should be in place?", ["Send every draft automatically without review.", "Allow the tool to decide refunds without policy checks.", "Remove the complaint record.", "Review outputs for accuracy, tone, privacy and policy compliance before sending where risk warrants."], 3, "Human review and clear escalation are important when AI-generated messages affect customers."),
      stageQuestion("air-d2", "An AI model produces inconsistent results for similar requests. What is the best operational response?", ["Test representative cases, document limitations and introduce monitoring and fallback procedures.", "Hide the inconsistent results.", "Assume users caused every error.", "Increase automation without testing."], 0, "Testing and monitoring help identify failure patterns and protect users from unreliable outputs."),
      stageQuestion("air-d3", "A team wants to use AI-generated images in a marketing campaign. What should it check?", ["Only whether the image is attractive.", "Rights and licensing, disclosure expectations, factual claims, brand suitability and potential harm.", "Whether the image can be downloaded.", "Whether the tool promises unlimited generation."], 1, "Responsible publication considers rights, accuracy, transparency and audience impact.")
    ],
    [
      stageQuestion("air-g1", "An AI system performs less accurately for one user group. What should the organisation do?", ["Ignore the difference if the overall average is high.", "Remove the affected group's records from evaluation.", "Investigate data and design causes, measure subgroup performance and mitigate documented harms.", "Claim the system is fair because it is automated."], 2, "Fairness assessment requires disaggregated evidence and action on unequal performance."),
      stageQuestion("air-g2", "A manager wants to use an AI score as the sole basis for rejecting job applicants. What is the central concern?", ["The score is always objective.", "Human review is unnecessary when a model is complex.", "Applicants cannot be affected by automated decisions.", "The score may be invalid, biased or unexplainable; assess legality, relevance, validation, oversight and appeal safeguards."], 3, "High-impact decisions need robust validation, accountability and appropriate human oversight."),
      stageQuestion("air-g3", "An AI-generated report includes fabricated citations. What is the correct response?", ["Remove the false references, verify claims against original sources and correct the report before use.", "Keep them because the report reads well.", "Replace them with plausible journal titles.", "Assume the citations will be valid later."], 0, "References must be checked against real publications and the claims they actually support.")
    ],
    [
      stageQuestion("air-m1", "An organisation is planning AI adoption across several departments. What governance structure is most appropriate?", ["Let each department procure tools without review.", "Define accountable owners, use-case risk tiers, data controls, evaluation, incident handling and periodic review.", "Treat every use case as low risk.", "Measure success only by the number of prompts submitted."], 1, "Enterprise AI governance aligns accountability, risk controls and measurable outcomes."),
      stageQuestion("air-m2", "A model vendor updates its system and performance changes. What should the organisation require?", ["Assume the update is harmless.", "Delete the old evaluation results.", "Re-test relevant use cases, compare performance and risks, document the change and approve deployment through governance.", "Disable user feedback."], 2, "Model changes can alter behaviour and should be evaluated before continued reliance."),
      stageQuestion("air-m3", "An AI workflow handles personal data for a new purpose. What review is needed?", ["Assume the original consent covers every future use.", "Send data to all available model providers.", "Keep no record of the decision.", "Assess purpose, lawful basis, transparency, minimisation, provider terms, security and retention before processing."], 3, "New data uses require a purpose and privacy review rather than assumed permission.")
    ],
    [
      stageQuestion("air-p1", "A doctoral researcher proposes a benchmark for responsible AI in a local-language setting. What makes it methodologically strong?", ["Define the construct and population, justify representative data and metrics, document baselines and limitations, and make evaluation reproducible.", "Translate a benchmark and assume validity is unchanged.", "Select only examples where the model succeeds.", "Claim novelty without reviewing existing measures."], 0, "A credible benchmark requires construct validity, context-aware sampling and transparent reproducible evaluation."),
      stageQuestion("air-p2", "Research participants interact with an AI system that may produce distressing or misleading outputs. What must the protocol include?", ["No disclosure because the system is experimental.", "Informed consent, risk mitigation, monitoring, withdrawal options and a clear response plan for adverse events.", "Publicly identify participants.", "Allow the system to collect unrelated personal information."], 1, "Human-subject research must anticipate risks and protect participant autonomy and welfare."),
      stageQuestion("air-p3", "A paper reports improved AI accuracy after a new method but tests only one dataset. What limitation should be stated?", ["The method is proven for every domain.", "One dataset removes all bias.", "External validity and robustness across populations, settings and distribution shifts remain uncertain.", "No replication is required."], 2, "Results on one dataset may not generalise to other contexts or populations.")
    ]
  ];

  const RESEARCH_METHODS_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
    [
      stageQuestion("res-c1", "Which is the clearest research question?", ["How does weekly study time relate to quiz performance among learners in one course?", "Why is education important?", "Everything about technology.", "Is the world changing?"], 0, "A focused question identifies a relationship, population and context that can be investigated."),
      stageQuestion("res-c2", "Which source is usually strongest for checking the original wording of a new government policy?", ["An anonymous social post.", "The official published policy from the responsible agency.", "A copied paragraph with no date.", "A marketing summary."], 1, "Primary official documents are the best starting point for the exact policy text."),
      stageQuestion("res-c3", "What should a learner do when a source supports only part of a claim?", ["Use it to support the whole claim anyway.", "Remove the limitation from the notes.", "Narrow the claim to what the evidence supports and seek additional sources for the rest.", "Invent a second citation."], 2, "Claims should be proportionate to the evidence actually available.")
    ],
    [
      stageQuestion("res-d1", "A questionnaire asks two questions in one sentence. What is the main design problem?", ["It makes the questionnaire shorter.", "It guarantees better responses.", "It removes response bias.", "Respondents may answer one part but not the other; separate the concepts."], 3, "Double-barrelled questions make responses difficult to interpret."),
      stageQuestion("res-d2", "A researcher interviews only their close friends about a service. What limitation should be recognised?", ["The sample may be biased and unrepresentative of the intended population.", "The sample automatically represents all users.", "Friendship removes social desirability bias.", "The findings prove causation."], 0, "Convenience sampling can limit representativeness and introduce selection bias."),
      stageQuestion("res-d3", "Why should a researcher pilot a questionnaire?", ["To guarantee every answer will support the hypothesis.", "To identify unclear wording, timing and practical problems before full data collection.", "To remove the need for consent.", "To choose results before collecting data."], 1, "A pilot helps improve instrument clarity and feasibility before the main study.")
    ],
    [
      stageQuestion("res-g1", "Two studies reach different conclusions about the same intervention. What should a critical review compare?", ["Only their conclusions.", "Which author is more famous.", "Their populations, methods, measures, context, sample size and limitations.", "Which study has the longer title."], 2, "Differences in design and context may explain apparently conflicting findings."),
      stageQuestion("res-g2", "A study reports a statistically significant result with a very small effect. What should the researcher explain?", ["Statistical significance automatically means practical importance.", "The result must be important in every setting.", "Effect size is irrelevant.", "Interpret effect size, uncertainty, context and practical consequences alongside the significance test."], 3, "Statistical evidence and practical importance are related but distinct."),
      stageQuestion("res-g3", "A researcher discovers an unexpected result after analysing many outcomes. What is the best reporting practice?", ["Disclose exploratory analyses, distinguish them from pre-specified tests and avoid overstating certainty.", "Report only the favourable outcome.", "Rewrite the original hypothesis as if it were planned.", "Hide the number of tests performed."], 0, "Transparent reporting helps readers assess selective analysis and false-positive risk.")
    ],
    [
      stageQuestion("res-m1", "A mixed-methods study produces survey and interview findings that disagree. What should the researcher do?", ["Discard the inconvenient dataset.", "Investigate how the methods, samples and constructs differ, then integrate and explain the divergence.", "Average the two conclusions.", "Report only the method with more participants."], 1, "Divergent evidence can reveal context and should be analysed rather than suppressed."),
      stageQuestion("res-m2", "A research team plans to share a dataset containing indirect identifiers. What should be considered?", ["Removing names guarantees anonymity.", "Open publication is always required.", "Re-identification risk, consent, lawful basis, access controls, data minimisation and safe sharing arrangements.", "Metadata can be deleted without affecting reproducibility."], 2, "Indirect identifiers can still expose participants and require careful governance."),
      stageQuestion("res-m3", "A literature review contains many sources but no synthesis. What is missing?", ["More citations alone.", "A longer reference list.", "A list of author biographies.", "Critical comparison of themes, methods, evidence quality, disagreements and gaps."], 3, "A strong review synthesises and evaluates scholarship rather than simply listing sources.")
    ],
    [
      stageQuestion("res-p1", "A doctoral proposal claims to fill a research gap. What evidence is needed?", ["A systematic and critical account of relevant prior scholarship showing what remains unresolved and why it matters.", "A statement that nobody has studied the topic.", "A list of search terms without screening decisions.", "A promise that the result will be original."], 0, "A defensible gap is established through a transparent, critical engagement with existing research."),
      stageQuestion("res-p2", "A study involves participants who may feel pressured by their employer to take part. What safeguard is essential?", ["Ask the employer to collect consent.", "Protect voluntariness, independent consent, confidentiality and freedom to withdraw without penalty.", "Tell staff participation is compulsory.", "Share individual responses with managers."], 1, "Power relationships can undermine voluntary consent and must be addressed explicitly."),
      stageQuestion("res-p3", "A researcher wants to make a causal claim from observational data. What is required?", ["A strong correlation alone.", "A large sample regardless of design.", "A defensible causal identification strategy, clear assumptions, robustness checks and careful limitations.", "A conclusion written before analysis."], 2, "Causal inference requires a design and assumptions that address alternative explanations.")
    ]
  ];

  
const STUDY_SKILLS_STAGE_QUESTIONS: AcademyCourse["questions"][] = [
[
stageQuestion("study-c1","Which habit best supports reliable learning?",["Use short planned sessions and regular review.","Read once without checking understanding.","Wait until the night before an assessment.","Copy notes without thinking."],0,"Spaced practice and active recall support retention."),
stageQuestion("study-c2","A learner does not understand a lesson. What is useful?",["Give up.","Identify the unclear point and ask a focused question.","Memorise unrelated notes.","Assume the material is impossible."],1,"A specific question helps close a learning gap."),
stageQuestion("study-c3","What should a realistic weekly study plan include?",["Only the exam date.","Every hour without breaks.","Clear tasks, time estimates, review and rest.","Tasks with no deadlines."],2,"A balanced plan makes progress visible and allows rest.")
],
[
stageQuestion("study-d1","Which technique helps check what a learner remembers?",["Highlight every sentence.","Reread without a goal.","Avoid practice questions.","Close notes, retrieve key ideas, then check gaps."],3,"Active retrieval reveals what is remembered and what needs study."),
stageQuestion("study-d2","Two assignments are due soon. How should a learner prioritise?",["Compare deadlines, importance and effort, then schedule milestones.","Choose only the easiest.","Ignore both.","Work on the latest notification."],0,"A priority plan reduces deadline risk."),
stageQuestion("study-d3","What is the best use of feedback on a draft?",["Treat it as personal criticism.","Identify issues, revise and check the changes.","Delete the draft.","Change only the font."],1,"Feedback is useful when converted into specific revisions.")
],
[
stageQuestion("study-g1","How should a learner compare two study methods fairly?",["Use unrelated topics and measures.","Choose a favourite method.","Define comparable tasks and measures, record conditions and note limitations.","Claim one method works for everyone after one session."],2,"Fair comparisons require clear measures and attention to confounding factors."),
stageQuestion("study-g2","A group project has uneven contributions. What is strongest?",["Clarify roles, deliverables, milestones and a respectful way to raise blockers.","Let one person do everything.","Remove deadlines.","Grade using assumptions."],0,"Explicit responsibilities and progress checks improve accountability."),
stageQuestion("study-g3","Which evidence best shows mastery of a skill?",["A highlighted page.","Hours spent alone.","A claim that it is easy.","Completing a new task independently to stated criteria."],3,"Transfer to a new task is strong evidence of learning.")
],
[
stageQuestion("study-m1","A programme has high completion but weak practical performance. What should be examined?",["Only enrolment numbers.","Alignment of outcomes, teaching, assessment validity and feedback.","The course title.","Whether learners can skip practice."],1,"Evaluation should examine alignment and evidence of competence."),
stageQuestion("study-m2","How should an institution support different learner access needs?",["Use one fixed format.","Remove learning outcomes.","Offer accessible materials and reasonable alternatives while preserving standards.","Assume learners will arrange everything."],2,"Accessibility supports participation while preserving intended outcomes."),
stageQuestion("study-m3","What is a defensible way to evaluate a study-skills intervention?",["Predefine outcomes, use suitable comparison evidence, protect participants and report limitations.","Select only positive testimonials.","Change measures after seeing results.","Publish personal learner records."],0,"Predefined measures and transparent limitations strengthen evaluation.")
],
[
stageQuestion("study-p1","A study claims a strategy causes higher achievement. What is essential?",["A persuasive title.","Many social-media likes.","Assume correlation proves cause.","A design addressing alternative explanations, measurement and ethics."],3,"Causal claims require designs that address confounding and alternatives."),
stageQuestion("study-p2","What makes a doctoral-level learning intervention proposal researchable?",["A broad ambition without a population.","A clear problem, literature-grounded questions, methods, ethics and feasible evaluation.","Guaranteed results.","A list of preferred conclusions."],1,"A proposal connects a justified problem to feasible methods and ethical evaluation."),
stageQuestion("study-p3","How should researchers report mixed intervention results?",["Report only the strongest outcome.","Hide unexpected findings.","Present prespecified outcomes, uncertainty and limits; distinguish evidence from interpretation.","Claim universal effectiveness."],2,"Transparent reporting avoids selective conclusions.")
]
];


const productivityStageBank = (
  prefix: string,
  stages: [string, string[], number, string][][],
): AcademyCourse["questions"][] =>
  stages.map((items, stageIndex) =>
    items.map(([prompt, options, answerIndex, explanation], questionIndex) =>
      stageQuestion(prefix + "-" + (stageIndex + 1) + "-" + (questionIndex + 1), prompt, options, answerIndex, explanation),
    ),
  );

const ONENOTE_STAGE_QUESTIONS = productivityStageBank("onenote", [
  [
    ["What is the best starting structure for class notes in OneNote?", ["Create a notebook, add relevant sections, then organise pages by topic.", "Put every note on one unlabelled page.", "Create a separate notebook for every sentence.", "Use page colour as the only organisation."], 0, "Notebooks, sections and pages provide a practical hierarchy."],
    ["How can a learner quickly mark an action item in notes?", ["Delete the sentence.", "Apply a meaningful tag such as To Do and review tagged items.", "Change the notebook name.", "Move the page to the recycle bin."], 1, "Tags make important items easier to identify and retrieve."],
    ["What should be checked before sharing a notebook?", ["Only the cover colour.", "Whether every page has a picture.", "The recipient, permission level and sensitivity of its contents.", "Whether the notebook has the longest title."], 2, "Sharing should follow least-privilege access and information sensitivity."]
  ],
  [
    ["A project notebook is becoming difficult to navigate. What is the best improvement?", ["Add more unrelated sections.", "Rename every page 'Notes'.", "Delete older work without review.", "Use consistent section groups, descriptive page titles and a simple naming convention."], 3, "Consistent information architecture improves navigation and retrieval."],
    ["A learner needs to find all notes tagged for follow-up. Which approach is suitable?", ["Use the tag summary/search and review matching tagged content.", "Read every page from the beginning.", "Create a new notebook.", "Sort pages only by background colour."], 0, "Tag search supports focused retrieval across notes."],
    ["Two collaborators need different access to a notebook. What should the owner do?", ["Give both people full control by default.", "Assign permissions appropriate to each person's role and verify access.", "Publish the notebook publicly.", "Share the owner's account password."], 1, "Role-appropriate permissions reduce unnecessary exposure."]
  ],
  [
    ["A research team wants traceable meeting decisions in OneNote. What structure is strongest?", ["Unstructured notes with no dates.", "One shared page overwritten after every meeting.", "Dated meeting pages with attendees, decisions, owners and due dates.", "Private notes stored only on one member's device."], 2, "Dated decision records preserve accountability and context."],
    ["A notebook contains duplicate and outdated pages. What should an administrator do first?", ["Delete all pages immediately.", "Ignore the duplicates.", "Move everything into one section.", "Define retention rules, identify authoritative copies and archive or remove content carefully."], 3, "A controlled clean-up protects records and reduces ambiguity."],
    ["How should a team evaluate whether its OneNote structure works?", ["Test representative retrieval tasks, gather user feedback and revise the taxonomy.", "Count page colours.", "Measure only notebook size.", "Assume the structure is effective because it was created."], 0, "Usability should be assessed against real retrieval needs."]
  ],
  [
    ["An organisation is designing notebook governance across departments. What is essential?", ["Allow unrestricted public links.", "Set ownership, naming, access review, retention and recovery procedures.", "Let each team share passwords.", "Remove all metadata."], 1, "Governance requires clear accountability and lifecycle controls."],
    ["Sensitive research notes are shared with an external reviewer. What is the safest practice?", ["Share the entire organisational notebook.", "Use a public link with no expiry.", "Share only the necessary material with controlled access and an agreed review period.", "Send credentials in the notebook."], 2, "Data minimisation and time-bounded access reduce disclosure risk."],
    ["A department reports that users cannot consistently locate project records. What should be analysed?", ["Only the notebook theme.", "The number of emojis used.", "Whether users prefer paper.", "Search terms, metadata, naming patterns, permissions and information architecture."], 3, "Retrieval failures can arise from structure, metadata or access design."]
  ],
  [
    ["A doctoral study proposes that structured digital notebooks improve team knowledge retention. What design is most defensible?", ["Define constructs, compare suitable groups or periods, collect validated measures and address confounders.", "Ask one colleague whether they like notebooks.", "Assume page counts measure learning.", "Publish selected positive comments only."], 0, "A credible study operationalises outcomes and addresses alternative explanations."],
    ["What is required when research notes contain identifiable participant information?", ["Share them with all collaborators.", "Use approved lawful and ethical safeguards, access controls, minimisation and retention limits.", "Store them in a public notebook.", "Remove consent records."], 1, "Participant information requires ethical, privacy and security safeguards."],
    ["How should a doctoral researcher report a notebook-based intervention with mixed results?", ["Report only improvements.", "Change the outcome measures after analysis.", "Present methods, outcomes, uncertainty, limitations and adverse findings transparently.", "Claim the intervention works for every context."], 2, "Transparent reporting distinguishes evidence from interpretation."]
  ]
]);

const GOOGLE_WORKSPACE_STAGE_QUESTIONS = productivityStageBank("gworkspace", [
  [
    ["Which Google Workspace tool is primarily used to create and edit text documents?", ["Google Sheets.", "Google Docs.", "Google Slides.", "Google Forms."], 1, "Docs is the word-processing tool in Google Workspace."],
    ["Where should a team store shared project files for managed access?", ["A personal downloads folder.", "A public social-media post.", "A shared Google Drive location with appropriate permissions.", "An email attachment sent to everyone."], 2, "Drive supports shared storage and permission management."],
    ["What is a spreadsheet cell reference such as B3?", ["The column B and row 3 intersection.", "A document title.", "A slide number.", "A folder permission."], 0, "A cell is identified by its column and row."]
  ],
  [
    ["A team wants several people to edit a proposal without emailing versions. What should it use?", ["Download separate copies.", "Share the Google Doc with named collaborators and suitable roles.", "Publish the document publicly.", "Share one account password."], 1, "Collaborative editing and role-based sharing reduce version conflicts."],
    ["A formula should total values in cells C2 through C10. Which formula is appropriate?", ["=COUNT(C2:C10)", "=AVERAGE(C2:C10)", "=SUM(C2:C10)", "=MAX(C2:C10)"], 2, "SUM adds the numeric values in the specified range."],
    ["A file contains confidential client information. What sharing setting is safest?", ["Anyone with the link can edit.", "Public on the web.", "Post the link in a public chat.", "Restrict access to named, authorised people and review their roles."], 3, "Restricted sharing follows least-privilege access."]
  ],
  [
    ["A spreadsheet report contains inconsistent dates and duplicate records. What should an analyst do?", ["Validate formats, identify duplicates and document cleaning decisions before analysis.", "Delete rows at random.", "Hide the date column.", "Replace all dates with today's date."], 0, "Reproducible cleaning protects data integrity."],
    ["A document needs review from several departments. Which workflow is strongest?", ["Allow anonymous public edits.", "Use comments, suggested edits, named reviewers and a controlled final approval.", "Create unrelated copies for each reviewer.", "Remove revision history."], 1, "A structured review workflow preserves accountability and change history."],
    ["A team uses Drive folders for regulated records. What should be periodically checked?", ["Only folder colours.", "Whether files have long names.", "Membership, external sharing, ownership, retention and audit requirements.", "Whether every file is a PDF."], 2, "Access and lifecycle reviews help maintain governance."]
  ],
  [
    ["An organisation is standardising Workspace across multiple business units. What is the best first governance step?", ["Enable public sharing everywhere.", "Allow unmanaged personal accounts for all records.", "Migrate everything without classification.", "Define data classification, identity, sharing, retention and administrator responsibilities."], 3, "A governance framework should precede broad deployment."],
    ["A spreadsheet dashboard is used for management decisions. What improves reliability?", ["Document data sources, formulas, refresh timing, validation and limitations.", "Remove formula cells.", "Hide all assumptions.", "Use decorative charts without labels."], 0, "Decision-grade reporting requires traceability and transparent assumptions."],
    ["A user accidentally exposes a sensitive Drive file. What is the appropriate response?", ["Ignore it if no one complains.", "Restrict access promptly, preserve relevant evidence, notify the responsible team and follow incident procedures.", "Delete the whole shared drive.", "Send the public link to more people."], 1, "Containment and established incident response reduce further exposure."]
  ],
  [
    ["A doctoral project evaluates cloud collaboration and productivity. Which approach best supports a defensible conclusion?", ["Use only anecdotal praise.", "Assume more edits mean better outcomes.", "Use a justified design, validated measures, appropriate comparisons and transparent limitations.", "Exclude participants who disagree."], 2, "Research claims need sound measurement and methods."],
    ["What should be addressed before transferring research data into a cloud workspace?", ["Only the account display name.", "Whether the folder has a custom icon.", "Whether collaborators prefer dark mode.", "Data residency and processor terms, consent, access, retention, security and institutional policy."], 3, "Cloud research workflows must meet legal, ethical and institutional requirements."],
    ["How should a researcher handle an unexpected negative result in a Workspace-based study?", ["Report it with context, uncertainty and any protocol deviations.", "Remove it from the dataset without explanation.", "Rewrite the hypothesis after the fact and conceal the change.", "Publish only screenshots that support the claim."], 0, "Transparent reporting protects research integrity."]
  ]
]);

const LIBREOFFICE_STAGE_QUESTIONS = productivityStageBank("libreoffice", [
  [
    ["Which LibreOffice application is designed mainly for word processing?", ["Calc.", "Writer.", "Impress.", "Base."], 1, "Writer is LibreOffice's word processor."],
    ["Which application is used to build spreadsheets?", ["Draw.", "Writer.", "Calc.", "Impress."], 2, "Calc is the spreadsheet application."],
    ["What is a key benefit of using styles in Writer?", ["Consistent formatting and easier document-wide updates.", "Every paragraph becomes an image.", "The document cannot be edited.", "It removes the need for headings."], 0, "Styles support consistency, navigation and maintainability."]
  ],
  [
    ["A Writer document must have consistent chapter headings. What is the best method?", ["Format each heading with unrelated manual settings.", "Apply heading styles and adjust the style definitions.", "Insert screenshots of headings.", "Use spaces to align text."], 1, "Heading styles maintain consistency and support document navigation."],
    ["A Calc sheet must calculate the total of D2 to D8. Which formula is correct?", ["=AVERAGE(D2:D8)", "=COUNT(D2:D8)", "=SUM(D2:D8)", "=MIN(D2:D8)"], 2, "SUM calculates the total across the selected range."],
    ["A presentation is being prepared for a mixed audience. What improves accessibility?", ["Use tiny text and low contrast.", "Put all meaning in colour alone.", "Use decorative transitions on every slide.", "Use readable type, strong contrast, meaningful titles and concise content."], 3, "Accessible presentation design supports comprehension for more viewers."]
  ],
  [
    ["A Calc workbook produces inconsistent totals after rows are added. What should be checked?", ["Formula ranges, relative and absolute references, data types and validation.", "Only the sheet tab colour.", "The computer wallpaper.", "Whether the file name is short."], 0, "Formula references and data quality determine calculation reliability."],
    ["A team exchanges documents with users of other office suites. What is a sensible practice?", ["Assume every format preserves all features perfectly.", "Use appropriate open formats where practical and test exported files in the target application.", "Convert every document to an image.", "Remove all styles before sharing."], 1, "Interoperability should be verified, especially for complex formatting."],
    ["An organisation needs reusable reports. What is the strongest approach?", ["Copy old reports without checking them.", "Use one uncontrolled file for all departments.", "Create governed templates with styles, versioning and clear ownership.", "Allow every user to redefine the official template."], 2, "Controlled templates improve consistency and maintenance."]
  ],
  [
    ["A business is considering LibreOffice for a large deployment. What should its evaluation include?", ["Only the installation size.", "A decision based on one user's preference.", "Assume all macros and workflows are compatible.", "Pilot representative workflows, interoperability, accessibility, support, security and total cost."], 3, "A deployment decision should be based on operational evidence."],
    ["A spreadsheet is used for financial reporting. What control is most important?", ["Documented formulas, protected input areas, validation, reconciliation and review.", "Hide every formula and assumption.", "Allow unrestricted edits to final figures.", "Use colour as the only validation."], 0, "Financial workbooks need traceable calculations and review controls."],
    ["A document contains personal information and is sent outside the organisation. What should happen first?", ["Send the entire folder.", "Review necessity, redact where appropriate, verify recipient and use an approved secure channel.", "Upload it to a public file host.", "Remove the file extension."], 1, "Data minimisation and secure transfer reduce disclosure risk."]
  ],
  [
    ["A doctoral study compares office-suite workflows across organisations. What is the strongest research design?", ["Select only organisations that already prefer one suite.", "Treat software popularity as proof of productivity.", "Define workflow outcomes, sampling, comparable tasks, analysis methods and confounding controls.", "Use unverified online comments as the only evidence."], 2, "A defensible comparison requires operationalised outcomes and suitable methods."],
    ["How should a researcher make a Calc-based analysis reproducible?", ["Keep formulas undocumented.", "Manually overwrite intermediate results.", "Publish only a final chart.", "Preserve source data appropriately, document transformations, formulas, versions and assumptions."], 3, "Reproducibility depends on transparent data and analytical procedures."],
    ["What is the correct response if a research workbook contains an error that changes a published result?", ["Correct the analysis, assess the impact, preserve an audit trail and issue a transparent correction.", "Silently replace the file.", "Ignore the error if it is inconvenient.", "Delete the original data."], 0, "Research integrity requires traceable correction and disclosure."]
  ]
]);


const DESKTOP_PUBLISHING_STAGE_QUESTIONS = productivityStageBank("dtp", [
  [
    ["What is the main purpose of desktop publishing software?", ["To design and arrange text and visual elements for page-based communication.", "To manage network routers.", "To compile source code.", "To calculate payroll automatically."], 0, "Desktop publishing combines text, graphics and page layout."],
    ["Which choice most improves readability in a simple flyer?", ["Use many unrelated fonts.", "Establish clear headings, readable type and consistent spacing.", "Place text over a busy image.", "Use all-capital paragraphs."], 1, "Hierarchy and legibility help readers scan information."],
    ["What should be checked before using an image in a public flyer?", ["Only its file name.", "Whether it is the largest image.", "Permission or licence, relevance and image quality.", "Whether it has a bright border."], 2, "Image use must respect rights and suitability."]
  ],
  [
    ["A flyer has a heading, body copy and call to action. What layout principle is most useful?", ["Make every element the same size.", "Place all elements at random.", "Remove all margins.", "Use alignment, proximity and visual hierarchy to guide the reader."], 3, "A clear hierarchy leads readers through the content."],
    ["A document will be printed professionally. What should be confirmed?", ["Page size, bleed, margins, image resolution and colour requirements with the printer.", "Only the screen brightness.", "The number of installed fonts.", "Whether the file opens on a phone."], 0, "Print specifications prevent trimming and output problems."],
    ["A logo looks pixelated when enlarged. What is the best fix?", ["Apply a blur filter.", "Use a suitable vector original or a sufficiently high-resolution image.", "Stretch the small image further.", "Add a drop shadow."], 1, "Vector artwork scales cleanly; raster images need adequate resolution."]
  ],
  [
    ["A campaign needs a consistent set of posters and social graphics. What is the strongest workflow?", ["Design each asset with unrelated colours and fonts.", "Reuse a low-resolution screenshot.", "Create a design system with reusable grids, typography, colours and export presets.", "Avoid reviewing the final files."], 2, "A design system improves consistency and production efficiency."],
    ["A publication contains charts and photographs. What supports accessible communication?", ["Use colour alone to distinguish every category.", "Remove captions.", "Use decorative text for all body copy.", "Provide meaningful captions, adequate contrast and text alternatives where applicable."], 3, "Accessible descriptions and contrast help more readers understand content."],
    ["A client requests a revision after approval. How should the designer manage it?", ["Record the change, preserve the approved version and issue a clearly versioned proof.", "Overwrite the only source file.", "Make changes without checking the brief.", "Send an unlabelled export."], 0, "Version control and proofing maintain traceability."]
  ],
  [
    ["An organisation wants a repeatable publication process across departments. What should its standard include?", ["Only a preferred colour.", "Templates, brand rules, accessibility checks, approvals, licensing and output specifications.", "A ban on review.", "One shared password for design accounts."], 1, "A production standard covers design, rights and quality controls."],
    ["A print supplier reports colour differences from the approved screen proof. What is the best response?", ["Assume the supplier is always wrong.", "Ignore the difference.", "Check colour profiles, proofing conditions, output settings and agreed tolerances.", "Convert every image to grayscale without approval."], 2, "Colour management and proofing help diagnose output variation."],
    ["A team is evaluating whether its flyers communicate effectively. Which evidence is strongest?", ["Designer preference alone.", "The number of decorative shapes.", "The file size.", "Usability feedback and task-based measures from representative audience members."], 3, "Communication effectiveness should be tested with intended users."]
  ],
  [
    ["A doctoral study compares visual hierarchy approaches in public information materials. What is essential?", ["Define measurable comprehension outcomes, sampling, controlled comparisons and ethical procedures.", "Select only examples that support the preferred design.", "Treat visual preference as proof of comprehension.", "Change the research question after seeing results without disclosure."], 0, "A rigorous study defines outcomes and controls alternative explanations."],
    ["How should a researcher handle copyrighted visual materials in a publication study?", ["Assume all online images are free.", "Use licensed or otherwise lawfully permitted materials and document provenance.", "Remove creator attribution.", "Republish entire commercial works without review."], 1, "Rights and provenance must be addressed in research use."],
    ["What makes a doctoral conclusion about design effectiveness defensible?", ["A single attractive example.", "A claim that one layout suits everyone.", "Transparent methods, uncertainty, context, limitations and reproducible analysis.", "Only positive participant comments."], 2, "Defensible conclusions are bounded by evidence and limitations."]
  ]
]);

const WINDOWS_FILE_MANAGEMENT_STAGE_QUESTIONS = productivityStageBank("winfiles", [
  [
    ["What is a folder used for in Windows?", ["To organise files and other folders.", "To increase monitor resolution.", "To replace system memory.", "To connect a printer wirelessly."], 0, "Folders provide a hierarchy for organising files."],
    ["Which name is most useful for a work document?", ["New Document Final Final.", "2026-12-17_Client-Meeting-Notes.docx.", "Untitled.", "File1."], 1, "Descriptive names with dates make files easier to identify."],
    ["What is the Recycle Bin generally used for?", ["To permanently encrypt every file.", "To install Windows updates.", "To hold deleted items temporarily before restoration or removal.", "To store browser passwords."], 2, "The Recycle Bin can allow deleted files to be restored before final deletion."]
  ],
  [
    ["A learner cannot find a downloaded document. What should they try first?", ["Reinstall Windows.", "Delete the Downloads folder.", "Rename every folder.", "Check Downloads and use File Explorer search with a distinctive file name or type."], 3, "Search and common save locations are efficient first checks."],
    ["Why should file extensions be visible or understood?", ["They help identify file types and the applications likely to open them.", "They make every file smaller.", "They prevent all malware.", "They replace backups."], 0, "Extensions help users recognise formats, though they are not proof of safety."],
    ["A user needs to copy a folder to a USB drive. What is important?", ["Remove the USB without ejecting.", "Confirm the destination, available space and successful copy before safely removing the drive.", "Rename the USB to match the folder.", "Copy only shortcut icons."], 1, "Verifying the copy and safely ejecting reduces data-loss risk."]
  ],
  [
    ["A shared computer has several user accounts. Why use separate accounts?", ["So all users share one private profile.", "To remove the need for updates.", "To separate user files and settings and apply appropriate permissions.", "To make every folder public."], 2, "Separate accounts support privacy and access control."],
    ["A folder contains duplicate project files. What is the safest clean-up method?", ["Delete all copies immediately.", "Keep only the newest-looking file.", "Rename them randomly.", "Compare content, dates and ownership; confirm the authoritative copy before archiving or deleting."], 3, "Verification prevents accidental loss of the correct record."],
    ["A Windows device is running low on storage. What should be done?", ["Review storage usage, remove only approved unnecessary files and use built-in cleanup options carefully.", "Delete system folders at random.", "Disable all security updates.", "Format the drive immediately."], 0, "A measured storage review avoids damaging system files."]
  ],
  [
    ["An organisation is defining file-management standards. What should be included?", ["Only desktop wallpaper.", "Naming, folder ownership, permissions, retention, backup and recovery rules.", "A rule that everyone uses administrator accounts.", "A prohibition on searching."], 1, "Standards make records manageable and secure."],
    ["A staff member receives an unexpected executable attachment. What is safest?", ["Open it to see what it does.", "Forward it to colleagues.", "Do not run it; follow security reporting procedures and verify the sender through a trusted channel.", "Rename it as a document."], 2, "Unexpected executable files can be malicious and should be treated cautiously."],
    ["A department must restore an accidentally deleted shared file. What is the correct approach?", ["Assume it is unrecoverable.", "Install an unknown recovery utility.", "Overwrite the affected drive.", "Use the approved backup or version-history process and verify the restored file."], 3, "Approved recovery processes preserve integrity and traceability."]
  ],
  [
    ["A doctoral project studies how file-management practices affect information retrieval. What is the strongest method?", ["Define retrieval tasks and measures, sample users appropriately and account for experience and task complexity.", "Ask one user which folder colour they prefer.", "Assume more folders always improve retrieval.", "Count file names without testing retrieval."], 0, "A sound study measures the actual retrieval outcome and relevant factors."],
    ["What ethical issue arises when analysing employee file activity?", ["There are no ethical issues if logs exist.", "Inform participants as required, minimise personal data and follow lawful institutional policies.", "Publish individual activity histories openly.", "Collect passwords for validation."], 1, "Monitoring data requires privacy, transparency and proportionality."],
    ["How should a researcher report that a file-management intervention helped some teams but not others?", ["Report only the successful teams.", "Hide differences between groups.", "Present subgroup results, context, uncertainty and limitations without overstating causality.", "Claim universal benefit."], 2, "Balanced reporting reflects variation and avoids overgeneralisation."]
  ]
]);

const SOFTWARE_INSTALLATION_STAGE_QUESTIONS = productivityStageBank("software", [
  [
    ["What is the safest source for installing a common application?", ["An unknown pop-up download site.", "The official vendor or an organisation-approved software catalogue.", "A file-sharing link from an unknown sender.", "A random executable attachment."], 1, "Trusted distribution sources reduce the risk of tampered installers."],
    ["Why should a user check system requirements before installing software?", ["To make the desktop background brighter.", "To avoid reading the licence.", "To confirm the device and operating system can support the application.", "To disable security controls."], 2, "Compatibility checks reduce installation failures."],
    ["What is an application update generally intended to provide?", ["Only a new icon.", "A guarantee that no future risks exist.", "A way to remove all user files.", "Bug fixes, security improvements and sometimes new features."], 3, "Updates commonly address defects and security vulnerabilities."]
  ],
  [
    ["An installer requests administrator permission. What should the user do?", ["Verify the source and need for elevated access before approving.", "Approve every prompt automatically.", "Share the administrator password with the vendor.", "Disable antivirus permanently."], 0, "Elevated privileges should be granted only to trusted, authorised installers."],
    ["An application fails to install. What is a sensible first troubleshooting step?", ["Delete system folders.", "Review the error message, compatibility, available storage and installer integrity.", "Turn off all security tools.", "Download several unrelated installers."], 1, "A systematic diagnosis is safer than random system changes."],
    ["Why should an organisation maintain an inventory of installed applications?", ["To increase the number of icons.", "To avoid software updates.", "To track versions, licences, ownership, support and security exposure.", "To give all users unrestricted installation rights."], 2, "An inventory supports governance and vulnerability management."]
  ],
  [
    ["A software update is needed across a department. What is the strongest rollout approach?", ["Install it on every device without testing.", "Ask users to download from search ads.", "Ignore compatibility.", "Pilot on representative devices, test critical workflows and plan staged deployment and rollback."], 3, "A pilot and rollback plan reduce operational disruption."],
    ["A vendor announces that an application version is no longer supported. What should IT do?", ["Assess exposure and dependencies, plan a supported upgrade or replacement and communicate timelines.", "Ignore the notice indefinitely.", "Disable all backups.", "Share old licence keys publicly."], 0, "End-of-support software requires a managed risk and migration plan."],
    ["A licence allows installation on a limited number of devices. What is required?", ["Install it everywhere and hope.", "Track entitlement and deployment so usage remains within licence terms.", "Remove the licence record.", "Use one account for every employee."], 1, "Licence management prevents non-compliant deployment."]
  ],
  [
    ["An enterprise wants to standardise application deployment. What should its policy define?", ["Only the preferred installer colour.", "Unrestricted local administrator access.", "Approved catalogue, packaging, testing, update rings, monitoring and exception handling.", "A ban on documenting changes."], 2, "A managed deployment policy defines control throughout the software lifecycle."],
    ["A critical application update causes a business workflow failure. What should IT do?", ["Continue deploying to all devices.", "Delete incident records.", "Disable security monitoring.", "Pause rollout, assess impact, use the approved rollback or mitigation and communicate status."], 3, "Controlled response limits disruption and preserves accountability."],
    ["How should an organisation prioritise software vulnerabilities?", ["Consider severity, exploitability, exposure, asset criticality and available mitigations.", "Sort only by vendor name.", "Patch only applications with visible icons.", "Ignore vulnerabilities in widely used applications."], 0, "Risk-based prioritisation directs effort to the most consequential exposures."]
  ],
  [
    ["A doctoral study evaluates whether automated software updates improve organisational security. What is needed?", ["Define security and operational outcomes, compare suitable periods or groups and account for confounders.", "Count update notifications only.", "Assume every update succeeds.", "Select only devices with no incidents."], 0, "A rigorous evaluation measures outcomes rather than activity alone."],
    ["What should be considered when collecting endpoint telemetry for software-management research?", ["Collect all personal files.", "Use transparent, proportionate collection with appropriate consent, access controls and retention.", "Publish device identifiers.", "Collect user passwords."], 1, "Telemetry research must respect privacy and minimise data."],
    ["How should a researcher report an update programme that reduced some risks but increased downtime?", ["Report only the security benefit.", "Conceal downtime.", "Present both outcomes, trade-offs, uncertainty and limitations.", "Claim there were no adverse effects."], 2, "Balanced evaluation reports benefits and costs together."]
  ]
]);


const HARDWARE_STAGE_QUESTIONS = productivityStageBank("hardware", [
  [
    ["Which component executes instructions in a computer?", ["CPU.", "Monitor.", "Keyboard.", "Speaker."], 0, "The central processing unit executes program instructions."],
    ["Which component provides temporary working memory?", ["SSD.", "RAM.", "Power supply.", "Printer."], 1, "RAM holds data and instructions currently in use."],
    ["Which device is primarily used for long-term local storage?", ["CPU cache.", "Register.", "SSD or hard disk.", "Cooling fan."], 2, "Persistent storage retains data when power is off."]
  ],
  [
    ["A computer powers on but displays no image. Which initial check is sensible?", ["Replace the CPU immediately.", "Format the storage drive.", "Remove every component.", "Check monitor power, display cable and selected input before deeper diagnosis."], 3, "Begin with simple external checks before invasive troubleshooting."],
    ["Why does a motherboard matter?", ["It connects components and provides communication pathways.", "It stores all files permanently.", "It replaces the operating system.", "It displays images without a GPU."], 0, "The motherboard provides the platform and interconnects for system components."],
    ["A user wants faster application loading. Which upgrade may help when storage is the bottleneck?", ["A larger monitor.", "An SSD.", "A new keyboard.", "More speakers."], 1, "An SSD can reduce storage access latency compared with a mechanical drive."]
  ],
  [
    ["A workstation shuts down under heavy load. What diagnostic approach is best?", ["Assume the keyboard is faulty.", "Disable all protections.", "Check temperatures, cooling, power delivery and system logs under controlled conditions.", "Replace the motherboard without testing."], 2, "Thermal and power faults should be investigated using evidence."],
    ["A technician is selecting compatible memory. What must be checked?", ["Only the module colour.", "Whether it fits in a pocket.", "The brand of monitor.", "Motherboard-supported memory type, capacity, speed and configuration."], 3, "Compatibility depends on motherboard and processor specifications."],
    ["What is the purpose of firmware such as UEFI?", ["It initialises hardware and helps start the boot process.", "It replaces all user applications.", "It stores every document.", "It increases internet bandwidth."], 0, "Firmware prepares hardware and hands control to the boot process."]
  ],
  [
    ["An organisation is specifying a fleet of workstations. What is the soundest method?", ["Choose parts solely by appearance.", "Define workloads, performance targets, compatibility, reliability, security and lifecycle cost.", "Buy the most expensive parts regardless of use.", "Ignore warranty and support."], 1, "System design should match requirements and total cost of ownership."],
    ["A hardware failure is intermittent. What improves diagnostic confidence?", ["Change several components simultaneously.", "Ignore environmental conditions.", "Record symptoms, reproduce safely, isolate variables and test known-good components.", "Replace all devices in the room."], 2, "Controlled fault isolation avoids unsupported conclusions."],
    ["What should be considered before disposing of a failed storage device?", ["Only its physical size.", "Whether its label is attractive.", "Whether it still fits a computer.", "Data sensitivity, sanitisation requirements and approved disposal procedures."], 3, "Storage media can retain sensitive information after failure."]
  ],
  [
    ["A doctoral study investigates energy-efficient computing hardware. Which design is most defensible?", ["Define comparable workloads and energy metrics, control system configuration and report uncertainty.", "Compare unrelated computers using different workloads.", "Measure only case temperature.", "Select only results that support the hypothesis."], 0, "Comparable workloads and controlled conditions support valid measurement."],
    ["How should a researcher handle hardware benchmark reproducibility?", ["Publish only the highest score.", "Document hardware revisions, firmware, software, workload, environment and measurement method.", "Hide unsuccessful runs.", "Change test settings between devices without disclosure."], 1, "Reproducibility requires a complete record of test conditions."],
    ["A study identifies a safety issue during hardware testing. What is required?", ["Continue testing without changes.", "Conceal the incident.", "Stop unsafe activity, follow risk controls and report the issue through approved procedures.", "Publish participant details."], 2, "Research safety and incident reporting take precedence over data collection."]
  ]
]);

const MAINTENANCE_STAGE_QUESTIONS = productivityStageBank("itmaint", [
  [
    ["What is a safe first step before opening a desktop computer?", ["Disconnect power and follow appropriate electrostatic-discharge precautions.", "Pour water on the case.", "Leave the power cable connected.", "Touch exposed circuit contacts."], 0, "Power isolation and ESD precautions reduce injury and component damage."],
    ["What is preventive maintenance?", ["Repairing only after total failure.", "Planned checks and care intended to reduce faults.", "Deleting user accounts weekly.", "Replacing every component monthly."], 1, "Preventive maintenance aims to reduce failures and extend useful life."],
    ["Why should important files be backed up?", ["To make the computer heavier.", "To remove the need for security.", "To support recovery after loss, damage or accidental deletion.", "To increase screen brightness."], 2, "Backups provide a recovery path when primary data is unavailable."]
  ],
  [
    ["A laptop is overheating and its fan is unusually loud. What should a technician do first?", ["Block the air vents.", "Keep running demanding tests indefinitely.", "Disable thermal protection.", "Check vents, fan operation and safe environmental conditions; clean only using approved procedures."], 3, "Airflow and cooling checks are appropriate early diagnostic steps."],
    ["A user reports intermittent network access. What is a useful first diagnostic action?", ["Check connection status, cables or Wi-Fi signal and compare with another device.", "Reinstall the operating system immediately.", "Replace the display.", "Delete all documents."], 0, "Basic connectivity checks help isolate device, link and service issues."],
    ["Why should a technician document each support action?", ["It makes repairs slower without benefit.", "It creates a traceable record for handover, audit and future diagnosis.", "It replaces user consent.", "It guarantees every fault is fixed."], 1, "Clear records support continuity and accountability."]
  ],
  [
    ["Several computers develop the same fault after an update. What is the best response?", ["Treat every case as unrelated.", "Delete all logs.", "Look for a common change, compare affected systems and follow change/rollback procedures.", "Replace all computers immediately."], 2, "A shared timeline and controlled comparison can reveal a common cause."],
    ["A support team is overwhelmed by incidents. What improves prioritisation?", ["First come first served in every situation.", "Handle only easy tickets.", "Ignore business impact.", "Classify by impact, urgency, affected users and service criticality."], 3, "Impact and urgency provide a rational basis for prioritisation."],
    ["A technician suspects malware on a workstation. What should happen?", ["Follow incident-response procedures, isolate as directed and preserve relevant evidence.", "Copy suspicious files to colleagues.", "Disable all security monitoring.", "Delete logs before reporting."], 0, "Containment and evidence preservation help manage security incidents."]
  ],
  [
    ["An organisation is designing an IT maintenance programme. What should it include?", ["Only a list of spare parts.", "Asset inventory, maintenance schedules, service levels, change control, backups and escalation.", "Unrecorded repairs only.", "Unrestricted administrator access for everyone."], 1, "A mature programme combines asset, service and risk controls."],
    ["A critical system needs maintenance during business hours. What is the best approach?", ["Proceed without informing users.", "Disable backups.", "Assess risk, approve a change, communicate downtime and prepare a tested recovery plan.", "Ignore service dependencies."], 2, "Planned change management reduces avoidable service disruption."],
    ["How should a manager assess service-desk performance?", ["Count tickets closed only, regardless of quality.", "Reward premature closure.", "Ignore repeat incidents.", "Use appropriate measures such as resolution time, recurrence, user outcomes and service-level performance."], 3, "Balanced service metrics measure both efficiency and service quality."]
  ],
  [
    ["A doctoral study evaluates predictive maintenance for computer equipment. What is most important?", ["Define failure outcomes, compare prediction against suitable baselines and account for asset age and workload.", "Count alerts without checking accuracy.", "Assume every alert predicts failure.", "Exclude false alarms from analysis."], 0, "Prediction quality requires outcome validation and relevant baselines."],
    ["What is an ethical consideration when analysing employee support tickets?", ["Publish names and device identifiers.", "Minimise personal data, restrict access and use transparent, approved analysis.", "Collect passwords from tickets.", "Retain all data forever."], 1, "Support records can contain sensitive personal and organisational information."],
    ["A maintenance intervention reduces downtime but raises costs. How should findings be presented?", ["Report only reduced downtime.", "Hide the added costs.", "Present costs, benefits, uncertainty and context for decision-makers.", "Claim the programme is always optimal."], 2, "A balanced evaluation makes trade-offs visible."]
  ]
]);

const DIGITAL_LOGIC_STAGE_QUESTIONS = productivityStageBank("logic", [
  [
    ["In Boolean logic, what is the output of NOT 1?", ["0.", "1.", "2.", "Undefined in every system."], 0, "NOT inverts a binary value."],
    ["Which gate outputs 1 only when both inputs are 1?", ["OR.", "AND.", "NOT.", "XOR."], 1, "AND is true only when both inputs are true."],
    ["What does a truth table show?", ["The physical size of a processor.", "A list of programming languages.", "Outputs for every possible combination of input values.", "The price of logic components."], 2, "Truth tables enumerate input combinations and their outputs."]
  ],
  [
    ["For an OR gate with inputs A=0 and B=1, what is the output?", ["0.", "2.", "Undefined.", "1."], 3, "OR outputs 1 when at least one input is 1."],
    ["Which gate produces 1 when its two inputs differ?", ["XOR.", "AND.", "NOR.", "XNOR."], 0, "XOR is true when the inputs are unequal."],
    ["What is the purpose of a logic diagram?", ["To show a computer's file hierarchy.", "To represent logical operations and signal connections.", "To list software licences.", "To measure battery capacity."], 1, "Logic diagrams communicate circuit structure and behaviour."]
  ],
  [
    ["Which expression is equivalent to NOT(A AND B) by De Morgan's law?", ["NOT A AND NOT B.", "A OR B.", "NOT A OR NOT B.", "A AND NOT B."], 2, "De Morgan's law transforms the complement of a conjunction into a disjunction of complements."],
    ["Why simplify a Boolean expression?", ["To increase the number of gates.", "To make the truth table incomplete.", "To remove all input variables.", "To reduce implementation complexity while preserving function."], 3, "Equivalent simplification can reduce gate count, delay or cost."],
    ["A circuit output is wrong for one input combination. What should be checked first?", ["Compare the implemented logic and wiring against the truth table for that combination.", "Replace every gate at random.", "Change the power supply rating without testing.", "Ignore the mismatch."], 0, "A targeted truth-table comparison helps locate the logic error."]
  ],
  [
    ["An engineer is implementing a combinational control circuit. What should be done before hardware construction?", ["Choose gates by appearance.", "Specify inputs, outputs, truth table, constraints and verify the simplified logic.", "Skip simulation.", "Use undocumented assumptions."], 1, "A complete specification and verification reduce design errors."],
    ["What is a key difference between combinational and sequential logic?", ["Combinational circuits always require memory.", "Sequential circuits never use clocks.", "Sequential outputs can depend on stored state as well as current inputs.", "Combinational circuits cannot have outputs."], 2, "Sequential systems include state, often held in memory elements."],
    ["A logic circuit is safety-critical. What evidence is important before release?", ["A single successful demonstration.", "An attractive schematic only.", "An informal verbal assurance.", "Requirements traceability, simulation, testing, review and documented failure analysis."], 3, "Safety-critical design requires systematic verification and evidence."]
  ],
  [
    ["A doctoral project compares Boolean minimisation techniques. What is a defensible evaluation?", ["Use defined circuit sets and metrics such as gate count, delay and power under consistent constraints.", "Compare unrelated circuits without controls.", "Report only the smallest result.", "Assume fewer terms always means lower power."], 0, "A fair comparison defines consistent workloads and meaningful implementation metrics."],
    ["How should a researcher report a discrepancy between a formal model and physical circuit?", ["Hide the physical result.", "Document assumptions, measurement conditions, likely causes and follow-up validation.", "Change the model without recording it.", "Claim the circuit is correct because simulation passed."], 1, "Differences between model and hardware must be analysed transparently."],
    ["What is essential when publishing reusable digital-logic research?", ["Only a screenshot of the final circuit.", "Omit test vectors.", "Provide sufficient design, test, tool and constraint information for independent evaluation.", "Include private credentials."], 2, "Reproducible technical research requires methods and test evidence."]
  ]
]);


const ARCHITECTURE_STAGE_QUESTIONS = productivityStageBank("arch", [
  [
    ["What is the main role of a CPU register?", ["Hold a small amount of data or control information for immediate processor use.", "Store files permanently.", "Display graphics.", "Provide network connectivity."], 0, "Registers are very fast storage locations used directly by the processor."],
    ["What does an instruction set describe?", ["The computer's screen resolution.", "The operations and instruction formats a processor can execute.", "The size of the power supply.", "The number of installed applications."], 1, "An instruction set architecture defines the processor-visible instructions and behaviour."],
    ["Which component commonly connects the processor to main memory?", ["A printer driver.", "A cooling fan.", "A memory interface or controller.", "A keyboard switch."], 2, "The memory interface manages communication between processor and memory."]
  ],
  [
    ["What is the purpose of the program counter?", ["Store the user's documents.", "Measure CPU temperature.", "Count network packets only.", "Hold the address associated with the next instruction to be fetched."], 3, "The program counter tracks instruction sequencing."],
    ["Why is cache memory used?", ["To keep frequently accessed data closer to the processor and reduce average access time.", "To replace every storage device.", "To provide electrical isolation.", "To increase monitor refresh rate."], 0, "Caches exploit locality to reduce memory access latency."],
    ["What does an interrupt allow a processor to do?", ["Permanently stop executing instructions.", "Respond to an event that requires attention.", "Erase its registers.", "Convert all data to analogue signals."], 1, "Interrupts provide a mechanism for handling events and exceptions."]
  ],
  [
    ["What is a key distinction between an ISA and a microarchitecture?", ["They are always identical.", "An ISA describes the physical chip layout only.", "The ISA defines the programmer-visible contract; microarchitecture is an implementation of it.", "Microarchitecture defines application licensing."], 2, "Different microarchitectures can implement the same ISA."],
    ["Why can pipelining improve processor throughput?", ["It eliminates all hazards.", "It makes each instruction require no energy.", "It removes the need for memory.", "It overlaps stages of multiple instructions."], 3, "Pipelining overlaps instruction processing, although hazards can limit gains."],
    ["A branch misprediction occurs. What is a likely consequence?", ["Speculatively processed work may be discarded and the pipeline redirected.", "The hard disk is automatically formatted.", "The CPU permanently loses its instruction set.", "The monitor disconnects."], 0, "A wrong prediction can require flushing incorrect speculative work."]
  ],
  [
    ["An engineering team compares two processor designs. Which evaluation is most meaningful?", ["Compare clock speed alone.", "Use representative workloads and report performance, power, memory behaviour and test conditions.", "Compare different workloads and omit the differences.", "Choose the design with the largest model number."], 1, "Architecture trade-offs require workload-aware and reproducible measurements."],
    ["Why is memory consistency important in multicore systems?", ["It controls screen brightness.", "It determines the size of the keyboard.", "It defines how memory operations by different cores become observable.", "It prevents all cache misses."], 2, "Memory consistency models specify ordering and visibility of shared-memory operations."],
    ["A processor design fails a timing constraint. What is an appropriate engineering response?", ["Hide the failing path.", "Increase the target frequency without analysis.", "Ignore setup and hold requirements.", "Analyse critical paths, constraints and implementation trade-offs before revising the design."], 3, "Timing closure requires evidence-based analysis of critical paths and constraints."]
  ],
  [
    ["A doctoral study claims a new cache policy improves performance. What is essential?", ["Use representative benchmarks, suitable baselines, controlled configurations and statistical analysis.", "Report only the best run.", "Change workloads between policies.", "Ignore energy and memory overhead."], 0, "A robust claim requires fair comparisons, repeatability and uncertainty analysis."],
    ["How should a researcher report an architectural simulator?", ["Only provide a screenshot.", "Document simulator version, configuration, assumptions, workloads and validation limits.", "Omit the model's limitations.", "Present simulated values as direct silicon measurements."], 1, "Simulation results depend on model assumptions and must be clearly distinguished from measurements."],
    ["A novel processor design raises a security concern. What should the research team do?", ["Publish exploitable details without review.", "Dismiss the issue if benchmarks improve.", "Assess the threat, document mitigations and follow responsible disclosure and review processes.", "Remove all security tests."], 2, "Security analysis and responsible handling are part of sound architecture research."]
  ]
]);

const ELECTRONICS_STAGE_QUESTIONS = productivityStageBank("electronics", [
  [
    ["What is the SI unit of electric current?", ["Ampere.", "Volt.", "Ohm.", "Watt-hour."], 0, "Electric current is measured in amperes."],
    ["What does a resistor do in a basic circuit?", ["Generate software instructions.", "Oppose current flow and create a voltage drop.", "Store files.", "Measure network latency."], 1, "Resistance relates voltage and current according to Ohm's law for an ohmic component."],
    ["What is the usual function of a diode?", ["Amplify every signal.", "Store magnetic data.", "Allow current more readily in one direction than the other.", "Convert all AC to a constant value without a circuit."], 2, "A diode is a polarity-dependent semiconductor device."]
  ],
  [
    ["Using Ohm's law, what current flows through a 10-ohm resistor with 5 volts across it?", ["0.5 A.", "5 A.", "50 A.", "2 A."], 3, "I = V/R = 5/10 = 0.5 ampere."],
    ["What is the main purpose of a capacitor in a simple circuit?", ["Store electrical energy in an electric field.", "Create source code.", "Increase resistance without limit.", "Measure distance."], 0, "A capacitor stores charge and energy in an electric field."],
    ["Why is polarity important when connecting many electrolytic capacitors?", ["They work only with alternating current.", "Incorrect polarity can damage the component or create a safety hazard.", "Polarity changes the component into a resistor.", "It determines the computer's IP address."], 1, "Polarised capacitors must be connected according to their specified polarity."]
  ],
  [
    ["What is the purpose of a pull-up resistor on a digital input?", ["Make the input permanently analog.", "Short the supply to ground.", "Provide a defined logic-high state when no active device pulls the line low.", "Increase processor clock frequency."], 2, "A pull-up prevents a floating input and establishes a default high level."],
    ["What does an oscilloscope display?", ["Only the resistance printed on a component.", "A circuit's source code.", "The physical layout of a PCB.", "A measured signal, commonly voltage, as it varies over time."], 3, "An oscilloscope visualises time-varying electrical signals."],
    ["Why should a learner use a current-limited low-voltage supply in an approved lab?", ["It helps limit fault current and reduces risk during supervised experiments.", "It guarantees no component can fail.", "It removes the need for supervision.", "It allows safe work on household mains."], 0, "Current limiting and low voltage reduce some risks but do not replace lab controls."]
  ],
  [
    ["A sensor circuit gives noisy readings. Which approach is appropriate?", ["Increase supply voltage randomly.", "Check grounding, wiring, interference, filtering and measurement setup systematically.", "Remove all protective components.", "Ignore the sensor datasheet."], 1, "Noise diagnosis should consider the full signal chain and measurement conditions."],
    ["What is the role of an analogue-to-digital converter?", ["Convert digital code into mechanical motion.", "Store data permanently.", "Sample an analogue signal and represent it as digital values.", "Route packets between networks."], 2, "An ADC quantises sampled analogue signals into digital representations."],
    ["Before selecting a transistor for a switching circuit, what should be reviewed?", ["Only its package colour.", "Only the manufacturer's logo.", "The number of pins alone.", "Voltage/current ratings, switching characteristics, thermal limits and drive requirements."], 3, "Component selection must respect electrical and thermal operating limits."]
  ],
  [
    ["A doctoral project evaluates a low-power sensor interface. Which methodology is strongest?", ["Define accuracy, bandwidth and power metrics; calibrate instruments; compare baselines under controlled conditions.", "Measure one sample and generalise to all devices.", "Ignore instrument uncertainty.", "Change test conditions between prototypes."], 0, "A rigorous experiment needs calibrated measurements and controlled comparisons."],
    ["How should uncertainty in electronic measurements be handled?", ["Round every result to an arbitrary whole number.", "Report instrument specifications, calibration, repeatability and uncertainty propagation.", "Hide variation between readings.", "Assume every instrument is exact."], 1, "Measurement uncertainty is necessary for interpreting experimental results."],
    ["A circuit experiment involves potentially hazardous energy. What is the proper research practice?", ["Allow untrained participants to improvise.", "Bypass interlocks to save time.", "Use formal risk assessment, approved facilities, trained supervision and documented controls.", "Treat protective equipment as optional."], 2, "Risk controls and competent supervision are mandatory for hazardous laboratory work."]
  ]
]);

const NETWORKING_STAGE_QUESTIONS = productivityStageBank("network", [
  [
    ["What does a local area network (LAN) connect?", ["Devices within a limited local area such as an office or building.", "Every computer in the world as one private cable.", "Only satellites.", "Only mobile phone towers."], 0, "A LAN connects devices in a geographically limited area."],
    ["What is an IP address used for?", ["Identify a keyboard layout.", "Address an interface for communication on an IP network.", "Measure CPU temperature.", "Encrypt every file automatically."], 1, "IP addressing enables packets to be delivered between network interfaces."],
    ["Which device commonly forwards traffic between different IP networks?", ["A monitor.", "A USB hub.", "A router.", "A microphone."], 2, "Routers forward packets between networks based on routing information."]
  ],
  [
    ["What service commonly translates domain names into IP addresses?", ["DHCP.", "FTP.", "NTP.", "DNS."], 3, "DNS resolves names to records such as IP addresses."],
    ["What is the usual purpose of DHCP on a client network?", ["Automatically provide network configuration such as IP address, gateway and DNS server.", "Encrypt every wireless frame.", "Replace all routers.", "Convert websites into PDFs."], 0, "DHCP leases network configuration to clients."],
    ["What does a subnet mask or prefix length identify?", ["The computer's screen size.", "Which bits represent the network portion of an IP address.", "The Wi-Fi password.", "The cable's physical length."], 1, "Subnetting separates network and host portions of an IP address."]
  ],
  [
    ["A host can reach its default gateway but not an external IP address. What is a useful next diagnostic step?", ["Replace the monitor.", "Change every device's IP address.", "Check gateway routing, upstream connectivity and relevant firewall rules.", "Reinstall office software."], 2, "The evidence suggests local link and gateway reachability; investigate beyond that point."],
    ["What is the main function of a VLAN?", ["Increase monitor resolution.", "Replace IP addressing.", "Guarantee encryption for all traffic.", "Logically segment a switched network into separate broadcast domains."], 3, "VLANs provide logical Layer 2 segmentation."],
    ["Why is WPA2 or WPA3 preferable to an open Wi-Fi network?", ["It provides wireless link security and authentication mechanisms.", "It guarantees immunity from every attack.", "It removes the need for updates.", "It makes all devices anonymous."], 0, "Modern Wi-Fi security helps protect wireless communication but does not eliminate all risks."]
  ],
  [
    ["A company plans a multi-site network. What should be established before selecting equipment?", ["Only the router brand.", "Requirements for users, applications, availability, security, capacity and growth.", "A single flat subnet for every location.", "A design with no monitoring."], 1, "Requirements-driven design supports scalability and service reliability."],
    ["What is the benefit of network segmentation?", ["It eliminates all vulnerabilities.", "It makes every device publicly reachable.", "It can limit broadcast scope and help contain access and security risks.", "It removes the need for access controls."], 2, "Segmentation can reduce lateral movement and constrain traffic when correctly enforced."],
    ["A network change causes intermittent outages. What is the best operational response?", ["Make more changes without records.", "Disable monitoring.", "Blame end users.", "Use change control, compare configuration baselines, review logs and prepare rollback."], 3, "Controlled changes and rollback plans reduce operational risk."]
  ],
  [
    ["A doctoral study evaluates a new routing approach. What supports a credible performance claim?", ["Compare against suitable baselines using repeatable topologies, traffic models and latency, loss and throughput metrics.", "Test only one topology and omit its settings.", "Report only peak throughput.", "Change hardware and traffic patterns between runs."], 0, "Reproducible experiments require controlled conditions and multiple relevant metrics."],
    ["How should a researcher handle network traces that may contain user data?", ["Publish raw traces without review.", "Minimise or anonymise data, obtain appropriate authorisation and restrict access.", "Collect passwords for completeness.", "Keep identifiable traces indefinitely."], 1, "Network telemetry can expose personal and confidential information."],
    ["A proposed network architecture has a single point of failure. What should the design review consider?", ["Ignore it if the diagram is simple.", "Remove all monitoring.", "Assess failure impact and evaluate redundancy, failover behaviour and recovery objectives.", "Assume outages cannot happen."], 2, "Resilience requires explicit failure analysis and tested recovery behaviour."]
  ]
]);


const EMBEDDED_STAGE_QUESTIONS = productivityStageBank("embedded", [
  [
    ["What is a microcontroller?", ["A compact integrated device containing a processor, memory and input/output peripherals.", "A monitor with a network cable.", "A storage-only device.", "A type of printer."], 0, "Microcontrollers integrate processing, memory and peripherals for embedded control."],
    ["What is an actuator used for in an embedded system?", ["To store source code.", "To produce a physical action such as movement or switching.", "To assign IP addresses.", "To display source files."], 1, "Actuators convert control signals into physical action."],
    ["Which device commonly measures a physical quantity for a controller?", ["A speaker.", "A heatsink.", "A sensor.", "A keyboard shortcut."], 2, "Sensors provide measurements such as temperature, light or pressure."]
  ],
  [
    ["Why is a pull-up or pull-down resistor used with a digital input?", ["To increase processor clock speed.", "To replace the input pin.", "To store program memory.", "To establish a defined logic level when the input is otherwise undriven."], 3, "Pull resistors prevent floating input states."],
    ["What does pulse-width modulation (PWM) control?", ["The average power delivered by varying a signal's duty cycle.", "The physical size of a circuit board.", "The IP address of a device.", "The amount of flash memory installed."], 0, "PWM varies the proportion of each period that a signal is active."],
    ["What is firmware?", ["A type of external monitor.", "Software stored on a device that controls its operation.", "A network cable standard.", "A mechanical switch."], 1, "Firmware provides low-level control for embedded hardware."]
  ],
  [
    ["An embedded sensor gives occasional extreme readings. What is a sensible first response?", ["Increase actuator power.", "Ignore all sensor values.", "Check wiring, supply stability, sampling, calibration and filtering.", "Erase the firmware without recording it."], 2, "Systematic checks distinguish sensor, electrical and software causes."],
    ["Why is a watchdog timer useful?", ["It increases display resolution.", "It stores user documents.", "It prevents every possible software defect.", "It can reset or recover a system if expected software activity stops."], 3, "A watchdog can help recover from certain software hangs."],
    ["What should be considered when selecting a microcontroller for a project?", ["Required I/O, memory, performance, power, interfaces, toolchain and operating environment.", "Only the board colour.", "Only the brand name.", "The size of the user's monitor."], 0, "Selection should follow functional and environmental requirements."]
  ],
  [
    ["A battery-powered embedded device must operate for a year. What design approach is appropriate?", ["Keep all peripherals active continuously.", "Measure duty cycle and power use, then optimise sleep modes, sensing and communication.", "Choose the highest clock speed by default.", "Ignore battery ageing."], 1, "Energy budgeting and measurement guide low-power design."],
    ["Why should embedded firmware use explicit fault states and safe defaults?", ["To make debugging impossible.", "To hide failures from operators.", "To reduce unsafe behaviour when inputs or components fail.", "To avoid documenting system behaviour."], 2, "Fail-safe behaviour helps keep a system within safe operating limits."],
    ["What is important before updating firmware on deployed devices?", ["Update every device simultaneously without a recovery path.", "Disable authentication.", "Delete the previous release.", "Verify compatibility, authenticity, rollback strategy and staged deployment."], 3, "Controlled, authenticated updates reduce the risk of bricking or compromise."]
  ],
  [
    ["A doctoral project evaluates a real-time embedded controller. Which evidence is strongest?", ["Measure latency, jitter, resource use and failure behaviour across representative workloads.", "Report only nominal clock frequency.", "Test one input once.", "Omit timing assumptions."], 0, "Real-time claims require measured timing behaviour and workload context."],
    ["How should a researcher validate a simulated embedded control model?", ["Assume simulation guarantees field performance.", "Compare model predictions with calibrated hardware tests and disclose model limits.", "Hide mismatches.", "Change test conditions until results agree."], 1, "Hardware validation tests the assumptions and limits of simulation."],
    ["An embedded prototype could affect physical safety. What is required?", ["Release it directly to the public.", "Rely only on informal user feedback.", "Conduct hazard analysis, independent review and controlled verification before deployment.", "Disable all protective mechanisms."], 2, "Safety-related systems need formal risk controls and verification."]
  ]
]);

const PYTHON_STAGE_QUESTIONS = productivityStageBank("python", [
  [
    ["Which Python statement displays text in the console?", ["print().", "showtext().", "echo_screen().", "displayline()."], 0, "The print function writes output to the standard output stream."],
    ["Which of these is a valid Python variable assignment?", ["5 = score", "score = 5", "int score := five", "let score equals 5"], 1, "Python assigns a value to a name with the equals operator."],
    ["Which data type represents True or False?", ["str.", "list.", "bool.", "dict."], 2, "The bool type represents Boolean truth values."]
  ],
  [
    ["Which structure is used to make a decision based on a condition?", ["import.", "return.", "class.", "if/elif/else."], 3, "Conditional statements select a path based on an expression."],
    ["What does len([4, 7, 9]) return?", ["3.", "2.", "4.", "20."], 0, "The list contains three elements."],
    ["Which loop is commonly used to iterate over each item in a list?", ["switch.", "for.", "repeat-until.", "case."], 1, "A for loop iterates over items in an iterable."]
  ],
  [
    ["What is the purpose of a Python function?", ["To make every variable global.", "To prevent code reuse.", "To package reusable behaviour that can accept inputs and return results.", "To replace all data structures."], 2, "Functions organise reusable operations and clarify program structure."],
    ["What is a dictionary in Python?", ["An ordered sequence of characters only.", "A numeric loop counter.", "A file extension.", "A mapping of keys to values."], 3, "Dictionaries associate keys with values."],
    ["Why should a program handle exceptions?", ["To respond to expected or unexpected runtime errors in a controlled way.", "To guarantee no bug can occur.", "To hide every error permanently.", "To avoid validating input."], 0, "Exception handling allows controlled recovery or clear failure reporting."]
  ],
  [
    ["A team maintains a growing Python application. Which practice improves maintainability?", ["Put all code in one huge function.", "Use modules, clear interfaces, type hints where useful, tests and consistent style.", "Avoid version control.", "Use unexplained global state everywhere."], 1, "Modularity, testing and clear conventions support maintainable software."],
    ["What is a unit test intended to verify?", ["The entire internet connection.", "The visual appearance of a keyboard.", "A small, isolated unit of program behaviour.", "The computer's physical dimensions."], 2, "Unit tests check focused behaviour, often for a function or method."],
    ["A script reads a CSV file containing untrusted input. What should it do?", ["Execute cell contents as code.", "Assume every row is valid.", "Store credentials in the output.", "Validate fields, handle malformed rows and avoid unsafe interpretation."], 3, "Input validation and safe parsing reduce errors and security risks."]
  ],
  [
    ["A doctoral study compares Python data-processing methods. What is a sound experimental design?", ["Use representative datasets, defined metrics, controlled environments and repeated runs.", "Compare different datasets and hardware without disclosure.", "Publish only the fastest run.", "Ignore memory use and correctness."], 0, "Fair performance studies need comparable workloads, accuracy checks and repeatability."],
    ["How should researchers make a Python analysis reproducible?", ["Share private credentials.", "Record code version, dependencies, data provenance, parameters and execution environment.", "Omit preprocessing steps.", "Round results until they match."], 1, "A reproducible workflow documents software, data and analytical choices."],
    ["A Python model produces biased outcomes for a user group. What is the responsible next step?", ["Deploy without review.", "Hide the evaluation results.", "Investigate data and model causes, assess impact and document mitigation and limitations.", "Remove the test group."], 2, "Responsible evaluation investigates disparities and their causes before deployment."]
  ]
]);

const LINUX_STAGE_QUESTIONS = productivityStageBank("linux", [
  [
    ["Which command commonly lists files in the current Linux directory?", ["ls.", "pwd.", "whoami.", "date."], 0, "The ls command lists directory entries."],
    ["What does pwd display?", ["The current user's password.", "The present working directory.", "The process memory limit.", "The network gateway."], 1, "pwd prints the current directory path."],
    ["Which command changes the current directory?", ["grep.", "cat.", "cd.", "chmod."], 2, "cd changes the shell's current working directory."]
  ],
  [
    ["What does the command mkdir projects do?", ["Delete the projects directory.", "Display the directory contents.", "Move to the home directory.", "Create a directory named projects in the current location."], 3, "mkdir creates directories."],
    ["Which command is commonly used to display a text file's contents?", ["cat.", "chmod.", "kill.", "ip."], 0, "cat outputs file contents to standard output."],
    ["What does a leading ./ mean in a relative path?", ["The filesystem root.", "A path relative to the current directory.", "The parent directory.", "The user's home directory."], 1, "./ refers to the current directory."]
  ],
  [
    ["What does chmod change?", ["The system's DNS records.", "The computer's CPU model.", "File or directory permission bits.", "The file's actual contents."], 2, "chmod modifies access permissions."],
    ["Why should sudo be used carefully?", ["It makes all commands reversible.", "It only changes text colour.", "It disables authentication permanently.", "It can run commands with elevated privileges and increase the impact of mistakes."], 3, "Elevated privileges should be limited to necessary, understood operations."],
    ["Which command can help find matching text in files?", ["grep.", "reboot.", "mount.", "passwd."], 0, "grep searches input for lines matching a pattern."]
  ],
  [
    ["A Linux server is running slowly. Which first diagnostic approach is most useful?", ["Delete logs immediately.", "Inspect CPU, memory, disk and process activity with appropriate monitoring tools.", "Restart repeatedly without recording symptoms.", "Disable all services."], 1, "Evidence from system resource and process inspection guides diagnosis."],
    ["Why are file ownership and permissions important on a multi-user server?", ["They increase network speed.", "They replace backups.", "They control which users and groups can access or modify resources.", "They encrypt every file automatically."], 2, "Ownership and permissions support least-privilege access control."],
    ["Before running a shell script obtained from an unknown source, what should be done?", ["Run it as root immediately.", "Pipe it directly into a privileged shell.", "Disable security monitoring.", "Inspect its contents and provenance, test safely and limit privileges."], 3, "Review and sandbox untrusted scripts before execution."]
  ],
  [
    ["A doctoral study analyses Linux service reliability. Which methodology is strongest?", ["Define service-level outcomes, collect controlled telemetry and compare changes against documented baselines.", "Count reboots only.", "Exclude failed experiments.", "Change several variables without recording them."], 0, "Reliable operational research requires defined metrics and traceable experiments."],
    ["How should system logs be handled when they may contain personal information?", ["Publish them publicly by default.", "Restrict access, minimise or redact personal data and follow retention policy.", "Collect authentication secrets for analysis.", "Keep all records indefinitely."], 1, "Logs can contain sensitive information and require privacy controls."],
    ["A researcher proposes a kernel or system configuration change on a production host. What is appropriate?", ["Apply it immediately to every host.", "Disable recovery mechanisms.", "Use a test environment, change approval, backups and a verified rollback plan.", "Ignore compatibility and security impact."], 2, "Controlled change management protects availability and recoverability."]
  ]
]);

const CYBERTECH_STAGE_QUESTIONS = productivityStageBank("cybertech", [
[
["What should a technician establish before hardening a workstation?", ["Its role, owner, data sensitivity and current configuration.", "Its wallpaper preference.", "The user's personal email password.", "The colour of its case."], 0, "Asset context and a configuration baseline guide proportionate hardening."],
["Which password practice best reduces account compromise?", ["Reuse one password everywhere.", "Use unique, long passwords stored in an approved password manager.", "Share credentials with colleagues.", "Write passwords on a public notice."], 1, "Unique credentials limit the impact of password reuse."],
["Why apply security updates?", ["To change desktop themes.", "To remediate known vulnerabilities after validation.", "To remove audit records.", "To bypass access controls."], 1, "Updates reduce exposure to known software vulnerabilities."]
],
[
["A staff member no longer needs administrator access. What is appropriate?", ["Keep the privilege permanently.", "Remove unnecessary rights under the approved access process.", "Share an administrator login.", "Disable account monitoring."], 1, "Least privilege reduces the impact of account misuse."],
["Which backup is strongest against ransomware?", ["A permanently connected writable copy on the same device.", "A tested, isolated or immutable backup with controlled access.", "A shortcut to the original files.", "An unverified connected USB drive."], 1, "Isolation and tested restoration improve recovery resilience."],
["Which records are useful in endpoint log review?", ["Only wallpaper changes.", "Relevant authentication, system and security events with timestamps.", "Only file names.", "No records unless a user complains."], 1, "Relevant logs help identify suspicious activity and build a timeline."]
],
[
["Malware is suspected on a business endpoint. What is the safest initial response?", ["Wipe it immediately without recording evidence.", "Follow incident procedures, isolate as authorised and preserve relevant evidence.", "Forward files to a personal email.", "Disable every security control."], 1, "Controlled containment and evidence preservation support incident response."],
["How should a security baseline be maintained across devices?", ["Make undocumented manual changes.", "Use approved configuration policies and compliance checks.", "Let each user choose all settings.", "Disable monitoring."], 1, "Managed baselines make configurations consistent and auditable."],
["What does multi-factor authentication add?", ["A replacement for backups.", "An independent proof beyond the password.", "Public password sharing.", "A way to remove account ownership."], 1, "MFA reduces dependence on a single compromised factor."]
],
[
["How should a technician prioritise a vulnerability?", ["By description length.", "By severity, exploitability, exposure and business impact.", "By device colour.", "By installation date alone."], 1, "Risk-based prioritisation combines technical and business context."],
["What belongs in an incident record?", ["Assumptions presented as facts.", "Observed indicators, timestamps, actions, approvals and outcomes.", "Personal opinions only.", "Passwords in plain text."], 1, "Accurate records support handover, audit and lessons learned."],
["Why test recovery procedures periodically?", ["To demonstrate backups and restoration meet recovery objectives.", "To delete older records.", "To avoid documenting failures.", "To increase user permissions."], 0, "A backup is valuable only when recovery is demonstrated."]
],
[
["A security change may disrupt a critical service. What is professional practice?", ["Deploy immediately to every system.", "Assess risk, obtain approval, test, schedule and prepare rollback.", "Ignore service owners.", "Disable alerting during the change."], 1, "Governed changes balance security with service availability."],
["Which measure best reflects patch programme effectiveness?", ["Number of desktop icons.", "Coverage and age of unresolved critical vulnerabilities.", "Number of emails sent.", "Monitor brightness."], 1, "Coverage and remediation age reveal exposure and delivery performance."],
["What should follow a significant security incident?", ["Delete the incident record.", "Review the incident, improve controls and track corrective actions.", "Blame the reporter.", "Restore vulnerable settings."], 1, "Lessons learned reduce recurrence and improve response maturity."]
]
]);

const ENGINEERING_DESIGN_STAGE_QUESTIONS = productivityStageBank("engdesign", [
  [
    ["What should a computer engineering design begin with?",["Clear requirements and constraints.","A final enclosure colour.","Unverified component purchases.","A marketing slogan."],0,"Requirements define the problem and acceptance criteria."],
    ["What does a system block diagram communicate?",["Only the product price.","Major functional components and their interfaces.","Every source-code character.","The shipping route."],1,"Block diagrams communicate architecture and relationships."],
    ["Why build a prototype?",["To avoid testing.","To explore feasibility and expose design issues early.","To certify a product automatically.","To replace requirements."],1,"Prototypes reduce uncertainty before full implementation."],
  ],
  [
    ["Which makes a requirement testable?",["A vague phrase such as works well.","A measurable condition and acceptance threshold.","A preferred brand name.","An undocumented assumption."],1,"Measurable criteria enable objective verification."],
    ["What should a test plan specify?",["Only the tester's name.","Objective, setup, procedure, expected result and evidence.","Unrelated features.","The project logo."],1,"A complete plan makes tests repeatable and traceable."],
    ["A prototype fails a test. What should happen?",["Hide the result.","Record the failure, investigate its cause and update the design or test rationale.","Change the expected result after testing.","Ship without review."],1,"Documented failure analysis drives controlled improvement."],
  ],
  [
    ["Why maintain requirements traceability?",["Link requirements to design elements and verification evidence.","Replace the bill of materials.","Store passwords.","Remove test cases."],0,"Traceability demonstrates that requirements are addressed and verified."],
    ["What makes a useful engineering log entry?",["A memory written months later.","Date, configuration, method, observations, measurements and decisions.","Only the word successful.","An unlabelled photograph."],1,"Structured records support reproducibility and accountability."],
    ["How should component tolerances be handled?",["Ignore them.","Check tolerance effects against design limits.","Assume nominal values always occur.","Select values randomly."],1,"Tolerance analysis checks whether variation can violate requirements."],
  ],
  [
    ["A design review identifies a safety-related failure mode. What should happen?",["Close the issue to protect the schedule.","Assess risk, document mitigation and require verification.","Remove test evidence.","Transfer responsibility without records."],1,"Risk management must address safety before release."],
    ["When is regression testing appropriate?",["After changes that may affect previously working functions.","Only before the first prototype.","Never after bug fixes.","Only when interface colours change."],0,"Regression tests detect unintended effects of changes."],
    ["What makes a measurement credible?",["A value without units.","Suitable calibrated equipment, method, conditions and recorded uncertainty where relevant.","A guess from memory.","A screenshot without context."],1,"Measurement quality depends on equipment, method and traceable context."],
  ],
  [
    ["What should a design verification report contain?",["A claim that all requirements passed regardless of results.","Pass/fail status, evidence, deviations and unresolved risks.","Only project cost.","Only the designer's opinion."],1,"Reports must reflect evidence and disclose limitations."],
    ["A late change affects system interfaces. What is essential?",["Assume compatibility.","Assess impact, update controlled documents and repeat affected tests.","Delete revision history.","Skip stakeholder approval."],1,"Interface changes require traceable impact assessment and verification."],
    ["What is the strongest basis for design release?",["A verbal assurance.","Approved requirements, verified tests, resolved critical risks and controlled documentation.","A polished prototype photo.","An arbitrary deadline."],1,"Release decisions should be evidence-based and authorised."],
  ],
]);

const POWERBI_STAGE_QUESTIONS = productivityStageBank("powerbi", [
  [
    ["What is the first step in creating a Power BI report?",["Define the question and intended audience.","Choose the brightest chart.","Import every available file.","Publish without checking data."],0,"Reports should answer a defined question for a known audience."],
    ["What is Power Query primarily used for?",["Transforming and preparing data.","Managing passwords.","Designing circuit boards.","Replacing source systems."],0,"Power Query supports repeatable data preparation."],
    ["Why check column data types during import?",["They determine correct interpretation and calculations.","They change report branding.","They encrypt every table.","They remove the need for validation."],0,"Correct types prevent invalid date, arithmetic and relationship behaviour."],
  ],
  [
    ["What is a relationship in a Power BI data model?",["A link between tables through related fields.","A chart colour setting.","A scheduled email.","A file compression option."],0,"Relationships connect tables for analysis."],
    ["When should duplicate records be investigated?",["When they may distort counts or totals.","Only after publishing.","Never in a fact table.","Only when rows are coloured."],0,"Duplicates can distort analytical results and must be understood."],
    ["What does a slicer allow a report user to do?",["Filter report data interactively.","Edit source database permissions.","Permanently redefine a measure.","Install Power BI."],0,"Slicers provide interactive filtering."],
  ],
  [
    ["What is a DAX measure?",["A calculation evaluated in the current filter context.","A static image.","A source-file backup.","A user login."],0,"Measures calculate results dynamically in report context."],
    ["Why use a star schema where appropriate?",["To organise fact and dimension tables for clearer analysis.","To decorate a dashboard.","To remove all keys.","To store presentation slides."],0,"Star schemas support understandable and efficient analytical models."],
    ["What should be validated after a data transformation?",["Row counts, data types, key totals and sample records.","Only the report title.","The desktop wallpaper.","Nothing if refresh succeeds."],0,"Validation detects data loss and transformation errors."],
  ],
  [
    ["A total changes unexpectedly after a slicer is selected. What should be investigated?",["Filter context, relationships and measure logic.","The monitor cable only.","The report font.","The keyboard layout."],0,"Filter context and model relationships govern measure results."],
    ["What is a responsible way to share a report?",["Use approved workspace permissions and least-privilege access.","Publish confidential data publicly.","Share personal credentials.","Disable governance."],0,"Access controls protect report data."],
    ["Why document refresh status and data limitations?",["To help users judge freshness and interpret results.","To make charts larger.","To avoid source validation.","To hide missing data."],0,"Transparency supports appropriate decisions."],
  ],
  [
    ["How should a dashboard be assessed before release?",["Reconcile measures to trusted source totals and test filters, access and refresh.","Check only that it opens.","Add visuals regardless of purpose.","Assume imported data is accurate."],0,"Release validation checks accuracy, usability and governance."],
    ["A report contains personal information. What is required?",["Apply data minimisation, authorised access and applicable privacy controls.","Share it publicly with a link.","Copy it into public samples.","Remove audit trails."],0,"Privacy and access controls apply throughout the reporting lifecycle."],
    ["What is a sound performance improvement approach?",["Profile slow queries and model behaviour, then test targeted changes.","Delete measures at random.","Increase chart count.","Disable refresh monitoring."],0,"Evidence-led optimisation avoids unnecessary changes and preserves correctness."],
  ],
]);

const assessmentQuestions = subject.id === "computer-engineering-design-testing"
    ? ENGINEERING_DESIGN_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : 
    subject.id === "power-bi-data-visualisation"
    ? POWERBI_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "cybersecurity-for-computer-technicians"
    ? CYBERTECH_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "embedded-systems-microcontrollers"
    ? EMBEDDED_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "python-programming-fundamentals"
      ? PYTHON_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "linux-command-line-essentials"
        ? LINUX_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "computer-architecture-microprocessors"
    ? ARCHITECTURE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "electronics-fundamentals-computer-engineering"
      ? ELECTRONICS_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "computer-networking-engineering"
        ? NETWORKING_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "computer-hardware-fundamentals"
    ? HARDWARE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "computer-maintenance-it-support"
      ? MAINTENANCE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "digital-logic-boolean-design"
        ? DIGITAL_LOGIC_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "desktop-publishing-and-layout"
    ? DESKTOP_PUBLISHING_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "windows-operating-system-file-management"
      ? WINDOWS_FILE_MANAGEMENT_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "software-installation-app-management"
        ? SOFTWARE_INSTALLATION_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "onenote-digital-note-taking"
    ? ONENOTE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
    : subject.id === "google-workspace-productivity"
      ? GOOGLE_WORKSPACE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
      : subject.id === "libreoffice-productivity-suite"
        ? LIBREOFFICE_STAGE_QUESTIONS[stageIndex] ?? sourceQuestions
        : subject.id === "primary-science-environment"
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
        : subject.id === "electrical-technical-skills-awareness"
      ? electricalTechnicalStageQuestions[stageIndex] ?? sourceQuestions
      : subject.id === "cloud-storage-onedrive-sharepoint"
        ? cloudStorageStageQuestions[stageIndex] ?? sourceQuestions
        : subject.id === "pdf-document-workflow"
          ? pdfWorkflowStageQuestions[stageIndex] ?? sourceQuestions
          : subject.id === "graphic-design-for-office-work"
            ? graphicDesignStageQuestions[stageIndex] ?? sourceQuestions
            : subject.id === "computer-aided-design-cad-basics"
              ? cadBasicsStageQuestions[stageIndex] ?? sourceQuestions
              : subject.id === "accounting-software-practice"
                ? accountingSoftwareStageQuestions[stageIndex] ?? sourceQuestions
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
        // This programme is one package; never expose per-stage prices in generated course records.
        priceKsh: isComputerDigitalProgrammeCourse(subject.id) ? 1500 : stage.priceKsh,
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