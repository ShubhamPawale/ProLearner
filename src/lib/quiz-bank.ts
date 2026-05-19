/** One multiple-choice item for seeding (15 per course). */
export type QuizQuestionSeed = {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
};

const GENERIC_STEMS = [
  "Which statement best describes a core idea in {title}?",
  "What is typically the first step when starting with {title}?",
  "Which tool or environment is most associated with {title}?",
  "Which practice helps you learn {title} more effectively?",
  "What is a common mistake beginners make in {title}?",
  "Which concept in {title} is considered foundational?",
  "Why is {title} widely used in the industry?",
  "Which resource type is best for practicing {title}?",
  "What does hands-on practice improve when studying {title}?",
  "Which term is essential vocabulary in {title}?",
  "How do professionals usually validate skills in {title}?",
  "Which approach supports long-term retention in {title}?",
  "What role does problem-solving play in {title}?",
  "Which outcome shows progress in {title}?",
  "What should you do after completing basics in {title}?",
];

function optionSets(title: string): [string, string, string, string][] {
  return [
    [
      `Applying ${title} to real projects`,
      "Memorizing without practice",
      "Skipping documentation",
      "Avoiding structured learning",
    ],
    [
      "Read docs and build small exercises",
      "Only watch videos passively",
      "Copy code without understanding",
      "Ignore errors in the console",
    ],
    [
      "IDEs, editors, and official docs",
      "Only social media threads",
      "Random unverified blogs only",
      "No tools at all",
    ],
    [
      "Daily practice and spaced review",
      "Cramming once before exams",
      "Never revisiting hard topics",
      "Learning in isolation only",
    ],
    [
      "Rushing without understanding basics",
      "Breaking problems into steps",
      "Testing incrementally",
      "Asking for help when stuck",
    ],
    [
      "Core syntax and mental models",
      "Advanced optimization only",
      "Unrelated frameworks first",
      "Deployment before coding",
    ],
    [
      "Versatility and strong ecosystem",
      "It is never used in jobs",
      "It replaces all other skills",
      "It requires no maintenance",
    ],
    [
      "Official tutorials and projects",
      "Only multiple-choice guessing",
      "Avoiding all exercises",
      "Ignoring community examples",
    ],
    [
      "Confidence and debugging skill",
      "Only short-term recall",
      "Avoiding new challenges",
      "Less interest in the topic",
    ],
    [
      `A key term defined in ${title} curricula`,
      "A term from unrelated fields only",
      "Slang with no technical meaning",
      "An obsolete concept never used",
    ],
    [
      "Projects, quizzes, and portfolios",
      "Only reading headlines",
      "Never shipping anything",
      "Hiding all work from peers",
    ],
    [
      "Regular review and applied projects",
      "One session per year only",
      "Deleting notes after each week",
      "Never practicing again",
    ],
    [
      "Breaking tasks into testable steps",
      "Ignoring requirements",
      "Skipping validation",
      "Avoiding all planning",
    ],
    [
      "Building working examples independently",
      "Forgetting previous lessons",
      "Never finishing exercises",
      "Avoiding all assessments",
    ],
    [
      "Build a small capstone project",
      "Stop learning entirely",
      "Ignore feedback from quizzes",
      "Skip all further practice",
    ],
  ];
}

/** Builds exactly 15 MCQs tailored to a course title. */
export function buildQuizQuestionsForCourse(title: string): QuizQuestionSeed[] {
  const sets = optionSets(title);
  return GENERIC_STEMS.map((stem, i) => ({
    question: stem.replace(/\{title\}/g, title),
    options: sets[i]!,
    correctIndex: 0,
  }));
}
