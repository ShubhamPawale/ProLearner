import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { enrollUserInAllSubjects } from "../src/lib/enrollments";
import { buildQuizQuestionsForCourse } from "../src/lib/quiz-bank";

const prisma = new PrismaClient();

/** Each course: slug, title, blurb, and two short public YouTube lessons for the demo curriculum. */
const SUBJECT_SEEDS: {
  slug: string;
  title: string;
  description: string;
  videos: { title: string; youtubeId: string }[];
}[] = [
  {
    slug: "python",
    title: "Python",
    description:
      "Syntax, data structures, and practical scripting — from first script to small projects.",
    videos: [
      { title: "Python in 100 seconds", youtubeId: "x7X9w_GIm1s" },
      { title: "Learn Python — full course for beginners", youtubeId: "rfscVS0vtbw" },
    ],
  },
  {
    slug: "html",
    title: "HTML",
    description:
      "Structure of the web: semantic markup, forms, accessibility, and document flow.",
    videos: [
      { title: "HTML in 100 seconds", youtubeId: "UB1O30fpR-U" },
      { title: "HTML crash course", youtubeId: "pQN-pnXPaLg" },
    ],
  },
  {
    slug: "css",
    title: "CSS",
    description:
      "Layout, typography, responsive design, and modern styling on the web.",
    videos: [
      { title: "CSS in 100 seconds", youtubeId: "OEV8gMkCHXQ" },
      { title: "CSS tutorial — zero to hero", youtubeId: "1Rs2ND1ryYc" },
    ],
  },
  {
    slug: "react",
    title: "React",
    description:
      "Components, hooks, state, and building interactive UIs with the React model.",
    videos: [
      { title: "React in 100 seconds", youtubeId: "Tn6-3LmEgII" },
      { title: "Learn React with a single project", youtubeId: "SqcY0GlETPk" },
    ],
  },
  {
    slug: "javascript",
    title: "JavaScript",
    description:
      "The language of the browser: types, async, modules, and the event loop.",
    videos: [
      { title: "JavaScript in 100 seconds", youtubeId: "W6NZfCO5SIk" },
      { title: "What is JavaScript?", youtubeId: "upDLs1sn7c4" },
    ],
  },
  {
    slug: "c",
    title: "C",
    description:
      "Memory, pointers, compilation, and low-level programming foundations.",
    videos: [
      { title: "C programming for beginners", youtubeId: "KJgsSFRnU0M" },
      { title: "Intro to C", youtubeId: "3lQEunpmtRA" },
    ],
  },
  {
    slug: "cplusplus",
    title: "C++",
    description:
      "Classes, templates, the STL, and modern C++ idioms for systems and apps.",
    videos: [
      { title: "C++ for beginners", youtubeId: "vLnPwxZdW4A" },
      { title: "Learn C++ with me", youtubeId: "MNeLU4dbzgI" },
    ],
  },
  {
    slug: "java",
    title: "Java",
    description:
      "OOP on the JVM: classes, collections, concurrency, and ecosystem tooling.",
    videos: [
      { title: "Java tutorial for beginners", youtubeId: "xTkKsSVvDIo" },
      { title: "Learn Java in 14 minutes", youtubeId: "RRfwcqeAlpY" },
    ],
  },
  {
    slug: "artificial-intelligence",
    title: "Artificial Intelligence",
    description:
      "Search, reasoning, agents, and how intelligent systems are built and evaluated.",
    videos: [
      { title: "What is AI?", youtubeId: "JQuCY8UgBbI" },
      { title: "But what is a neural network?", youtubeId: "aircAruvnKk" },
    ],
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    description:
      "Models, training, evaluation, and core algorithms from regression to neural nets.",
    videos: [
      { title: "Machine learning explained", youtubeId: "Gv9_4YUBQuI" },
      { title: "Machine learning for everybody", youtubeId: "i_LwzRVP7bg" },
    ],
  },
  {
    slug: "data-science",
    title: "Data Science",
    description:
      "Data wrangling, visualization, statistics, and turning questions into insight.",
    videos: [
      { title: "What is data science?", youtubeId: "RBSUwFGa6Fk" },
      { title: "Data science in simple terms", youtubeId: "ua-CiDQUaiU" },
    ],
  },
  {
    slug: "cyber-security",
    title: "Cyber Security",
    description:
      "Threat models, secure design, cryptography basics, and defensive practices.",
    videos: [
      { title: "Cybersecurity course for beginners", youtubeId: "inWWhRC5gK4" },
      { title: "How the internet works", youtubeId: "7_LPdttKXPc" },
    ],
  },
  {
    slug: "devops",
    title: "DevOps",
    description:
      "CI/CD, containers, observability, and shipping reliable software in teams.",
    videos: [
      { title: "Docker in 100 seconds", youtubeId: "17Wo09gI19M" },
      { title: "What is DevOps?", youtubeId: "zRJrdpurTCU" },
    ],
  },
];

async function clearData() {
  const steps = [
    () => prisma.refreshToken.deleteMany(),
    () => prisma.videoProgress.deleteMany(),
    () => prisma.quizAttempt.deleteMany(),
    () => prisma.quizQuestion.deleteMany(),
    () => prisma.enrollment.deleteMany(),
    () => prisma.video.deleteMany(),
    () => prisma.section.deleteMany(),
    () => prisma.subject.deleteMany(),
    () => prisma.user.deleteMany(),
  ];
  for (const run of steps) {
    try {
      await run();
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2021"
      ) {
        console.error(
          "\n[!] Database is missing tables for this schema. Apply migrations first:\n" +
            "    npm run db:deploy\n" +
            "  Or reset a local dev database (drops data):\n" +
            "    npm run db:reset\n",
        );
        process.exit(1);
      }
      throw e;
    }
  }
}

async function main() {
  await clearData();

  const password = await bcrypt.hash("password123", 12);
  const user = await prisma.user.create({
    data: {
      email: "learner@example.com",
      password,
      name: "Demo Learner",
    },
  });

  for (let i = 0; i < SUBJECT_SEEDS.length; i++) {
    const s = SUBJECT_SEEDS[i];
    const quizItems = buildQuizQuestionsForCourse(s.title);
    await prisma.subject.create({
      data: {
        title: s.title,
        slug: s.slug,
        description: s.description,
        order: i,
        sections: {
          create: [
            {
              title: "Getting started",
              order: 0,
              videos: {
                create: s.videos.map((v, order) => ({
                  title: v.title,
                  youtubeId: v.youtubeId,
                  order,
                })),
              },
            },
          ],
        },
        quizQuestions: {
          create: quizItems.map((q, order) => ({
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            order,
          })),
        },
      },
    });
  }

  await enrollUserInAllSubjects(user.id);
  console.log(
    `Seeded ${SUBJECT_SEEDS.length} subjects + demo user learner@example.com`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
