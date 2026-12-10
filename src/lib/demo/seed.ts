import type {
  AppNotification,
  AuditEntry,
  Conversation,
  DemoState,
  LearningRequest,
  LearningSession,
  Me,
  Person,
  Report,
  Topic,
  WeekStat,
} from "./types";

export const DEMO_VERSION = 3;

const T = (
  slug: string,
  name: string,
  category: string,
  description: string,
  learners: number,
  helpers: number,
): Topic => ({ id: `t-${slug}`, slug, name, category, description, active: true, learners, helpers });

export const SEED_TOPICS: Topic[] = [
  T("python", "Python", "Programming", "From first scripts to clean, idiomatic Python.", 412, 138),
  T("javascript", "JavaScript", "Programming", "The language of the web: syntax, async and the DOM.", 356, 121),
  T("react", "React", "Programming", "Components, hooks and state management in practice.", 288, 94),
  T("java", "Java", "Programming", "Object-oriented programming and the JVM ecosystem.", 201, 73),
  T("cpp", "C++", "Programming", "Pointers, the STL and performance-minded code.", 176, 58),
  T("dsa", "Data Structures & Algorithms", "Programming", "Problem solving for interviews and contests.", 498, 112),
  T("sql", "SQL & Databases", "Programming", "Queries, joins, indexes and schema design.", 233, 81),
  T("cloud", "Cloud Computing", "Programming", "Deploying and running apps on the cloud.", 144, 39),
  T("machine-learning", "Machine Learning", "Data & AI", "Models, features and evaluation without the hype.", 367, 88),
  T("data-visualization", "Data Visualization", "Data & AI", "Charts that tell the truth and read well.", 121, 42),
  T("statistics", "Statistics", "Data & AI", "Probability, inference and thinking with data.", 189, 57),
  T("ui-design", "UI Design", "Design", "Layout, typography, colour and interface patterns.", 214, 76),
  T("figma", "Figma", "Design", "Auto layout, components and design systems.", 168, 64),
  T("spanish", "Spanish", "Languages", "Conversation practice from A1 to C1.", 264, 71),
  T("french", "French", "Languages", "Grammar, pronunciation and everyday conversation.", 187, 52),
  T("german", "German", "Languages", "Cases, word order and confident speaking.", 142, 38),
  T("japanese", "Japanese", "Languages", "Kana, kanji and natural conversation.", 198, 33),
  T("english-writing", "English Writing", "Languages", "Clear essays, emails and reports.", 311, 97),
  T("hindi", "Hindi", "Languages", "Devanagari, grammar and daily conversation.", 96, 61),
  T("public-speaking", "Public Speaking", "Communication", "Structure talks and speak with confidence.", 276, 66),
  T("interview-prep", "Interview Preparation", "Communication", "Mock interviews and structured answers.", 342, 84),
  T("calculus", "Calculus", "Academics", "Limits, derivatives and integrals, intuitively.", 158, 49),
  T("physics", "Physics", "Academics", "Mechanics, electricity and problem solving.", 149, 45),
  T("economics", "Economics", "Academics", "Micro, macro and how markets behave.", 117, 36),
  T("guitar", "Guitar", "Music", "Chords, rhythm and your first songs.", 133, 29),
  T("music-theory", "Music Theory", "Music", "Scales, harmony and ear training.", 91, 24),
];

export const TOPIC_CATEGORIES = ["Programming", "Data & AI", "Design", "Languages", "Communication", "Academics", "Music"];

type P = Omit<Person, "status" | "joinedAt"> & { joinedDaysAgo: number };

const PEOPLE: P[] = [
  {
    id: "u-priya", username: "priya.codes", name: "Priya Nair", pronouns: "she/her",
    headline: "Data scientist who loves teaching Python",
    bio: "I work on forecasting models at a fintech in Bengaluru. I started coding late, so I know exactly where beginners get stuck. Happy to pair on notebooks, pandas and clean code.",
    location: "Bengaluru, India", timezone: "Asia/Kolkata", languages: ["English", "Malayalam", "Hindi"],
    teaches: [{ topicId: "t-python", level: "advanced" }, { topicId: "t-machine-learning", level: "advanced" }, { topicId: "t-sql", level: "intermediate" }],
    learns: [{ topicId: "t-ui-design", level: "beginner" }, { topicId: "t-public-speaking", level: "intermediate" }],
    methods: ["chat", "voice", "video"], rating: 4.9, ratingCount: 64, sessionsHelped: 87, online: true, availability: "available", responseMins: 5, joinedDaysAgo: 410, hue: 0,
  },
  {
    id: "u-rahul", username: "rahul.dsa", name: "Rahul Verma", pronouns: "he/him",
    headline: "Final-year CSE student, DSA enthusiast",
    bio: "Solved 900+ problems on LeetCode and Codeforces. I like breaking hard problems into small patterns you can reuse in interviews.",
    location: "Pune, India", timezone: "Asia/Kolkata", languages: ["English", "Hindi", "Marathi"],
    teaches: [{ topicId: "t-dsa", level: "advanced" }, { topicId: "t-java", level: "advanced" }, { topicId: "t-cpp", level: "intermediate" }],
    learns: [{ topicId: "t-machine-learning", level: "beginner" }],
    methods: ["chat", "video"], rating: 4.7, ratingCount: 31, sessionsHelped: 42, online: true, availability: "available", responseMins: 12, joinedDaysAgo: 220, hue: 1,
  },
  {
    id: "u-sofia", username: "sofia.habla", name: "Sofía Martínez", pronouns: "she/her",
    headline: "Native Spanish speaker · language exchange",
    bio: "Teacher from Madrid. I run relaxed conversation sessions: we talk about films, food and travel, and I note the mistakes worth fixing. In exchange I'm polishing my English writing.",
    location: "Madrid, Spain", timezone: "Europe/Madrid", languages: ["Spanish", "English", "French"],
    teaches: [{ topicId: "t-spanish", level: "advanced" }, { topicId: "t-french", level: "intermediate" }],
    learns: [{ topicId: "t-english-writing", level: "intermediate" }, { topicId: "t-python", level: "beginner" }],
    methods: ["chat", "voice", "video"], rating: 5.0, ratingCount: 48, sessionsHelped: 59, online: true, availability: "available", responseMins: 8, joinedDaysAgo: 300, hue: 2,
  },
  {
    id: "u-arjun", username: "arjun.speaks", name: "Arjun Mehta", pronouns: "he/him",
    headline: "Toastmasters club president",
    bio: "I help people stop over-preparing and start connecting. We record short talks, review them together and work on one habit at a time.",
    location: "Mumbai, India", timezone: "Asia/Kolkata", languages: ["English", "Hindi", "Gujarati"],
    teaches: [{ topicId: "t-public-speaking", level: "advanced" }, { topicId: "t-interview-prep", level: "advanced" }],
    learns: [{ topicId: "t-figma", level: "beginner" }],
    methods: ["voice", "video"], rating: 4.8, ratingCount: 39, sessionsHelped: 51, online: false, availability: "busy", responseMins: 30, joinedDaysAgo: 380, hue: 3,
  },
  {
    id: "u-meera", username: "meera.physics", name: "Meera Krishnan", pronouns: "she/her",
    headline: "Physics tutor and JEE mentor",
    bio: "Seven years of tutoring mechanics and calculus. I focus on intuition first, formulas second.",
    location: "Chennai, India", timezone: "Asia/Kolkata", languages: ["English", "Tamil"],
    teaches: [{ topicId: "t-physics", level: "advanced" }, { topicId: "t-calculus", level: "advanced" }],
    learns: [{ topicId: "t-spanish", level: "beginner" }],
    methods: ["chat", "video"], rating: 4.9, ratingCount: 72, sessionsHelped: 110, online: true, availability: "available", responseMins: 10, joinedDaysAgo: 520, hue: 4,
  },
  {
    id: "u-daniel", username: "dan.builds", name: "Daniel Okafor", pronouns: "he/him",
    headline: "Full-stack developer at an early-stage startup",
    bio: "I ship React and Node apps for a living. Bring a bug or a half-finished side project and we'll work through it together.",
    location: "Lagos, Nigeria", timezone: "Africa/Lagos", languages: ["English"],
    teaches: [{ topicId: "t-react", level: "advanced" }, { topicId: "t-javascript", level: "advanced" }, { topicId: "t-sql", level: "intermediate" }],
    learns: [{ topicId: "t-machine-learning", level: "beginner" }],
    methods: ["chat", "voice", "video"], rating: 4.6, ratingCount: 22, sessionsHelped: 28, online: false, availability: "away", responseMins: 45, joinedDaysAgo: 160, hue: 5,
  },
  {
    id: "u-kavya", username: "kavya.design", name: "Kavya Reddy", pronouns: "she/her",
    headline: "Product designer and accessibility advocate",
    bio: "Designing fintech products by day. I review portfolios and teach practical UI: spacing, hierarchy and accessible colour.",
    location: "Hyderabad, India", timezone: "Asia/Kolkata", languages: ["English", "Telugu", "Hindi"],
    teaches: [{ topicId: "t-ui-design", level: "advanced" }, { topicId: "t-figma", level: "advanced" }],
    learns: [{ topicId: "t-react", level: "beginner" }],
    methods: ["chat", "video"], rating: 4.9, ratingCount: 44, sessionsHelped: 53, online: true, availability: "busy", responseMins: 20, joinedDaysAgo: 260, hue: 6,
  },
  {
    id: "u-hiroshi", username: "hiro.nihongo", name: "Hiroshi Tanaka", pronouns: "he/him",
    headline: "Japanese teacher and weekend guitarist",
    bio: "I teach Japanese through anime clips and song lyrics. Also happy to jam on basic guitar chords.",
    location: "Osaka, Japan", timezone: "Asia/Tokyo", languages: ["Japanese", "English"],
    teaches: [{ topicId: "t-japanese", level: "advanced" }, { topicId: "t-guitar", level: "intermediate" }],
    learns: [{ topicId: "t-english-writing", level: "beginner" }],
    methods: ["chat", "voice"], rating: 4.8, ratingCount: 27, sessionsHelped: 34, online: false, availability: "away", responseMins: 60, joinedDaysAgo: 190, hue: 7,
  },
  {
    id: "u-fatima", username: "fatima.stats", name: "Fatima Zahra", pronouns: "she/her",
    headline: "Statistics PhD candidate",
    bio: "Researching Bayesian methods. I love turning scary formulas into pictures you can reason about.",
    location: "Casablanca, Morocco", timezone: "Africa/Casablanca", languages: ["Arabic", "French", "English"],
    teaches: [{ topicId: "t-statistics", level: "advanced" }, { topicId: "t-data-visualization", level: "advanced" }],
    learns: [{ topicId: "t-spanish", level: "intermediate" }],
    methods: ["chat", "video"], rating: 4.9, ratingCount: 19, sessionsHelped: 23, online: true, availability: "available", responseMins: 15, joinedDaysAgo: 140, hue: 8,
  },
  {
    id: "u-ishaan", username: "ishaan.cp", name: "Ishaan Gupta", pronouns: "he/him",
    headline: "Competitive programmer · Codeforces Expert",
    bio: "I mentor juniors in my college coding club. Recursion and dynamic programming are my favourite things to explain.",
    location: "New Delhi, India", timezone: "Asia/Kolkata", languages: ["English", "Hindi", "Punjabi"],
    teaches: [{ topicId: "t-dsa", level: "advanced" }, { topicId: "t-cpp", level: "advanced" }, { topicId: "t-python", level: "intermediate" }],
    learns: [{ topicId: "t-public-speaking", level: "beginner" }],
    methods: ["chat", "voice", "video"], rating: 4.7, ratingCount: 26, sessionsHelped: 33, online: true, availability: "available", responseMins: 7, joinedDaysAgo: 120, hue: 9,
  },
  {
    id: "u-emma", username: "emma.deutsch", name: "Emma Schulz", pronouns: "she/her",
    headline: "German tutor and linguistics graduate",
    bio: "Grammar doesn't have to hurt. I explain the why behind German cases with lots of examples.",
    location: "Berlin, Germany", timezone: "Europe/Berlin", languages: ["German", "English"],
    teaches: [{ topicId: "t-german", level: "advanced" }, { topicId: "t-english-writing", level: "advanced" }],
    learns: [{ topicId: "t-hindi", level: "beginner" }],
    methods: ["voice", "video"], rating: 4.8, ratingCount: 35, sessionsHelped: 40, online: false, availability: "away", responseMins: 90, joinedDaysAgo: 330, hue: 10,
  },
  {
    id: "u-neha", username: "neha.ml", name: "Neha Joshi", pronouns: "she/her",
    headline: "ML engineer · Kaggle Expert",
    bio: "I build recommendation systems. Let's demystify gradient descent, overfitting and how to read a confusion matrix.",
    location: "Bengaluru, India", timezone: "Asia/Kolkata", languages: ["English", "Hindi", "Marathi"],
    teaches: [{ topicId: "t-machine-learning", level: "advanced" }, { topicId: "t-python", level: "advanced" }, { topicId: "t-statistics", level: "intermediate" }],
    learns: [{ topicId: "t-guitar", level: "beginner" }],
    methods: ["chat", "video"], rating: 4.9, ratingCount: 41, sessionsHelped: 49, online: true, availability: "available", responseMins: 9, joinedDaysAgo: 280, hue: 11,
  },
  {
    id: "u-lucas", username: "lucas.music", name: "Lucas Silva", pronouns: "he/him",
    headline: "Music producer · piano and theory",
    bio: "I produce electronic music and teach harmony through songs you already know.",
    location: "São Paulo, Brazil", timezone: "America/Sao_Paulo", languages: ["Portuguese", "Spanish", "English"],
    teaches: [{ topicId: "t-music-theory", level: "advanced" }, { topicId: "t-guitar", level: "intermediate" }],
    learns: [{ topicId: "t-english-writing", level: "beginner" }],
    methods: ["chat", "voice", "video"], rating: 4.6, ratingCount: 14, sessionsHelped: 17, online: false, availability: "away", responseMins: 120, joinedDaysAgo: 90, hue: 0,
  },
  {
    id: "u-aditi", username: "aditi.debates", name: "Aditi Rao", pronouns: "she/her",
    headline: "Economics student and debate captain",
    bio: "I can help you structure arguments, rebut on the spot and make economics feel like common sense.",
    location: "Kolkata, India", timezone: "Asia/Kolkata", languages: ["English", "Bengali", "Hindi"],
    teaches: [{ topicId: "t-economics", level: "advanced" }, { topicId: "t-public-speaking", level: "intermediate" }],
    learns: [{ topicId: "t-statistics", level: "beginner" }],
    methods: ["chat", "voice"], rating: 4.7, ratingCount: 18, sessionsHelped: 21, online: true, availability: "available", responseMins: 14, joinedDaysAgo: 75, hue: 2,
  },
  {
    id: "u-omar", username: "omar.cloud", name: "Omar Haddad", pronouns: "he/him",
    headline: "Cloud engineer · AWS certified",
    bio: "I help students deploy their first project and understand what actually happens on a server.",
    location: "Dubai, UAE", timezone: "Asia/Dubai", languages: ["Arabic", "English"],
    teaches: [{ topicId: "t-cloud", level: "advanced" }, { topicId: "t-sql", level: "intermediate" }],
    learns: [{ topicId: "t-japanese", level: "beginner" }],
    methods: ["chat", "video"], rating: 4.5, ratingCount: 12, sessionsHelped: 15, online: false, availability: "busy", responseMins: 40, joinedDaysAgo: 60, hue: 4,
  },
  {
    id: "u-zara", username: "zara.writes", name: "Zara Khan", pronouns: "she/her",
    headline: "Content writer and editor",
    bio: "I edit long-form articles for a living. Bring a draft and leave with a sharper one.",
    location: "Lucknow, India", timezone: "Asia/Kolkata", languages: ["English", "Hindi", "Urdu"],
    teaches: [{ topicId: "t-english-writing", level: "advanced" }, { topicId: "t-hindi", level: "advanced" }],
    learns: [{ topicId: "t-data-visualization", level: "beginner" }],
    methods: ["chat", "voice", "video"], rating: 4.8, ratingCount: 29, sessionsHelped: 36, online: true, availability: "available", responseMins: 11, joinedDaysAgo: 210, hue: 6,
  },
];

const ME: Omit<Me, "joinedAt"> = {
  id: "me",
  username: "ananya",
  name: "Ananya Iyer",
  pronouns: "she/her",
  headline: "Design student learning to code",
  bio: "Third-year design student. I'm learning Python and machine learning to build smarter interfaces, and I'm happy to help with UI design, Figma and English writing.",
  location: "Bengaluru, India",
  timezone: "Asia/Kolkata",
  languages: ["English", "Hindi", "Tamil"],
  teaches: [
    { topicId: "t-ui-design", level: "advanced" },
    { topicId: "t-figma", level: "advanced" },
    { topicId: "t-english-writing", level: "intermediate" },
  ],
  learns: [
    { topicId: "t-python", level: "intermediate" },
    { topicId: "t-machine-learning", level: "beginner" },
    { topicId: "t-public-speaking", level: "beginner" },
    { topicId: "t-spanish", level: "beginner" },
  ],
  methods: ["chat", "voice", "video"],
  availability: "available",
  role: "admin",
  hue: 9,
};

/** Build a fresh demo dataset with every timestamp relative to `now`. */
export function createSeed(now: number = Date.now()): DemoState {
  const min = 60_000;
  const hour = 60 * min;
  const day = 24 * hour;
  const iso = (t: number) => new Date(t).toISOString();
  const ago = (ms: number) => iso(now - ms);
  /** A future time rounded up to the next half hour. */
  const at = (ms: number) => {
    const t = now + ms;
    return iso(Math.ceil(t / (30 * min)) * 30 * min);
  };
  /** A calendar time `days` from today at hh:mm local time. */
  const on = (days: number, hh: number, mm = 0) => {
    const d = new Date(now + days * day);
    d.setHours(hh, mm, 0, 0);
    return iso(d.getTime());
  };

  const people: Person[] = PEOPLE.map(({ joinedDaysAgo, ...p }) => ({ ...p, status: "active", joinedAt: ago(joinedDaysAgo * day) }));
  const me: Me = { ...ME, joinedAt: ago(240 * day) };

  const conversations: Conversation[] = [
    {
      id: "c-priya",
      partnerId: "u-priya",
      unread: 2,
      pinned: true,
      messages: [
        { id: "m1", from: "u-priya", body: "Hi Ananya! Thanks for the request. I saw you want to get better at pandas.", at: ago(3 * day + 2 * hour), kind: "text" },
        { id: "m2", from: "me", body: "Yes! I can write basic Python but data cleaning takes me forever.", at: ago(3 * day + 2 * hour - 4 * min), status: "seen" },
        { id: "m3", from: "u-priya", body: "Totally normal. Bring a messy CSV next time and we'll clean it together.", at: ago(3 * day + 2 * hour - 6 * min) },
        { id: "m4", from: "system", body: "Video call · 48 min", at: ago(3 * day), kind: "call" },
        { id: "m5", from: "me", body: "That session was so useful. groupby finally makes sense 🙌", at: ago(3 * day - 20 * min), status: "seen" },
        { id: "m6", from: "u-priya", body: "Glad it clicked! For today, can you try merging the two sheets from the course dataset?", at: ago(52 * min) },
        { id: "m7", from: "u-priya", body: "If you get a KeyError, check the column names for trailing spaces. See you at our session 🙂", at: ago(50 * min) },
      ],
    },
    {
      id: "c-sofia",
      partnerId: "u-sofia",
      unread: 0,
      messages: [
        { id: "m1", from: "u-sofia", body: "¡Hola Ananya! ¿Qué tal tu semana?", at: ago(day + 5 * hour) },
        { id: "m2", from: "me", body: "¡Muy bien! Estoy un poco cansada por los exámenes 😅", at: ago(day + 4 * hour), status: "seen" },
        { id: "m3", from: "u-sofia", body: "¡Perfecto! Small fix: \"estoy un poco cansada por los exámenes\" is great, just remember the accent on exámenes.", at: ago(day + 4 * hour - 10 * min) },
        { id: "m4", from: "me", body: "Gracias! Also I left comments on your cover letter draft.", at: ago(day + 3 * hour), status: "seen" },
        { id: "m5", from: "u-sofia", body: "You're the best. Tomorrow at 6 for our voice session?", at: ago(day + 2 * hour) },
        { id: "m6", from: "me", body: "Sí, ¡hasta mañana!", at: ago(day + 2 * hour - 3 * min), status: "seen" },
      ],
    },
    {
      id: "c-arjun",
      partnerId: "u-arjun",
      unread: 0,
      messages: [
        { id: "m1", from: "u-arjun", body: "Great job on your 2-minute talk today. Your opening hook was strong.", at: ago(6 * day) },
        { id: "m2", from: "me", body: "Thank you! I still rush the ending though.", at: ago(6 * day - 15 * min), status: "seen" },
        { id: "m3", from: "u-arjun", body: "Try pausing for two seconds before your final line. It feels long but sounds confident.", at: ago(6 * day - 20 * min) },
        { id: "m4", from: "u-arjun", body: "Also, could you help me with Figma auto layout sometime this week?", at: ago(2 * day) },
        { id: "m5", from: "me", body: "Of course! I sent you a session for Friday.", at: ago(2 * day - 30 * min), status: "seen" },
      ],
    },
    {
      id: "c-neha",
      partnerId: "u-neha",
      unread: 1,
      messages: [
        { id: "m1", from: "me", body: "Hi Neha, I'm starting the ML course and feel lost with gradient descent.", at: ago(20 * day), status: "seen" },
        { id: "m2", from: "u-neha", body: "Happy to help! Think of it as walking downhill in fog, one small step at a time.", at: ago(20 * day - 30 * min) },
        { id: "m3", from: "system", body: "Video call · 55 min", at: ago(19 * day), kind: "call" },
        { id: "m4", from: "u-neha", body: "Here's a tiny notebook to play with learning rates. Let me know when you've tried it!", at: ago(5 * hour) },
      ],
    },
    {
      id: "c-daniel",
      partnerId: "u-daniel",
      unread: 0,
      messages: [
        { id: "m1", from: "u-daniel", body: "Hey! Saw your portfolio, the dashboard mockups are really clean.", at: ago(11 * day) },
        { id: "m2", from: "me", body: "Thanks Daniel! I'd love to learn how to build one in React someday.", at: ago(11 * day - 2 * hour), status: "seen" },
        { id: "m3", from: "u-daniel", body: "Anytime. Send me a request when you're ready.", at: ago(10 * day) },
      ],
    },
  ];

  const sessions: LearningSession[] = [
    {
      id: "s-python-live", partnerId: "u-priya", topicId: "t-python", role: "learning", method: "video",
      scheduledAt: at(2 * hour), durationMins: 60, status: "scheduled",
      notes: "Bring the course dataset (two CSV sheets).\nQuestions: when to use merge vs join?",
      agenda: ["Recap groupby", "Merging two datasets", "Handling missing values"],
    },
    {
      id: "s-spanish", partnerId: "u-sofia", topicId: "t-spanish", role: "learning", method: "voice",
      scheduledAt: on(1, 18), durationMins: 45, status: "scheduled", notes: "",
      agenda: ["Talk about weekend plans", "Past tense: pretérito vs imperfecto"],
    },
    {
      id: "s-figma", partnerId: "u-arjun", topicId: "t-figma", role: "helping", method: "video",
      scheduledAt: on(3, 17, 30), durationMins: 60, status: "scheduled", notes: "Arjun wants to redesign his club's event poster.",
      agenda: ["Frames and auto layout", "Components and variants", "Exporting assets"],
    },
    {
      id: "s-ml", partnerId: "u-neha", topicId: "t-machine-learning", role: "learning", method: "video",
      scheduledAt: on(5, 19), durationMins: 60, status: "scheduled", notes: "",
      agenda: ["Train/test split", "Overfitting with a live example"],
    },
    {
      id: "s-done-1", partnerId: "u-priya", topicId: "t-python", role: "learning", method: "video",
      scheduledAt: ago(3 * day + 50 * min), durationMins: 60, status: "completed",
      startedAt: ago(3 * day + 48 * min), endedAt: ago(3 * day), notes: "groupby + agg, pivot tables. Homework: merge two sheets.",
      agenda: ["pandas basics", "groupby"],
      feedbackGiven: { rating: 5, tags: ["Clear explanations", "Patient"], comment: "Priya explained groupby better than any tutorial.", at: ago(3 * day - 10 * min) },
      feedbackReceived: { rating: 5, tags: ["Well prepared", "Asked great questions"], comment: "Ananya came with a real dataset. Great energy!", at: ago(3 * day - 5 * min) },
    },
    {
      id: "s-done-2", partnerId: "u-arjun", topicId: "t-public-speaking", role: "learning", method: "video",
      scheduledAt: ago(6 * day + 40 * min), durationMins: 45, status: "completed",
      startedAt: ago(6 * day + 40 * min), endedAt: ago(6 * day), notes: "Pause before the final line. Practise the opening in front of a mirror.",
      agenda: ["2-minute talk", "Feedback round"],
      feedbackGiven: { rating: 5, tags: ["Actionable feedback"], comment: "Super practical tips.", at: ago(6 * day - 10 * min) },
      feedbackReceived: { rating: 4, tags: ["Improving fast"], comment: "Strong opening, keep working on pacing.", at: ago(6 * day - 5 * min) },
    },
    {
      id: "s-done-3", partnerId: "u-sofia", topicId: "t-english-writing", role: "helping", method: "chat",
      scheduledAt: ago(9 * day), durationMins: 40, status: "completed",
      startedAt: ago(9 * day), endedAt: ago(9 * day - 40 * min), notes: "Reviewed cover letter structure.",
      agenda: ["Cover letter review"],
      feedbackReceived: { rating: 5, tags: ["Kind", "Detailed"], comment: "My cover letter is so much better now!", at: ago(9 * day - 50 * min) },
    },
    {
      id: "s-done-4", partnerId: "u-sofia", topicId: "t-spanish", role: "learning", method: "voice",
      scheduledAt: ago(12 * day), durationMins: 45, status: "completed",
      startedAt: ago(12 * day), endedAt: ago(12 * day - 45 * min), notes: "Ser vs estar.",
      agenda: ["Ser vs estar"],
      feedbackGiven: { rating: 5, tags: ["Fun", "Patient"], comment: "", at: ago(12 * day - 50 * min) },
    },
    {
      id: "s-done-5", partnerId: "u-priya", topicId: "t-ui-design", role: "helping", method: "video",
      scheduledAt: ago(15 * day), durationMins: 50, status: "completed",
      startedAt: ago(15 * day), endedAt: ago(15 * day - 50 * min), notes: "Spacing scale and type hierarchy for her dashboard.",
      agenda: ["Dashboard critique"],
      feedbackReceived: { rating: 5, tags: ["Clear explanations"], comment: "Learned so much about spacing!", at: ago(15 * day - 55 * min) },
    },
    {
      id: "s-done-6", partnerId: "u-neha", topicId: "t-machine-learning", role: "learning", method: "video",
      scheduledAt: ago(19 * day), durationMins: 55, status: "completed",
      startedAt: ago(19 * day), endedAt: ago(19 * day - 55 * min), notes: "Gradient descent intuition.",
      agenda: ["Gradient descent"],
    },
    {
      id: "s-cancelled", partnerId: "u-daniel", topicId: "t-python", role: "learning", method: "chat",
      scheduledAt: ago(8 * day), durationMins: 30, status: "cancelled", notes: "", agenda: [],
    },
  ];

  const requests: LearningRequest[] = [
    {
      id: "r-in-1", direction: "incoming", partnerId: "u-lucas", topicId: "t-english-writing", level: "beginner", method: "chat",
      message: "Hi! I'm writing the English description for my first album. Could you help me make it sound natural?",
      proposedAt: on(2, 20), durationMins: 45, status: "pending", createdAt: ago(40 * min),
    },
    {
      id: "r-in-2", direction: "incoming", partnerId: "u-priya", topicId: "t-ui-design", level: "beginner", method: "video",
      message: "Could we do a follow-up on dashboard layouts? I redesigned it based on your tips.",
      proposedAt: on(4, 18), durationMins: 60, status: "pending", createdAt: ago(3 * hour),
    },
    {
      id: "r-in-3", direction: "incoming", partnerId: "u-hiroshi", topicId: "t-english-writing", level: "beginner", method: "voice",
      message: "I'd love feedback on my blog post about Osaka street food.",
      proposedAt: on(6, 9, 30), durationMins: 30, status: "pending", createdAt: ago(day + 3 * hour),
    },
    {
      id: "r-out-1", direction: "outgoing", partnerId: "u-ishaan", topicId: "t-python", level: "intermediate", method: "video",
      message: "Could you help me understand recursion with a few practice problems?",
      proposedAt: on(2, 16), durationMins: 45, status: "pending", createdAt: ago(5 * hour),
    },
    {
      id: "r-hist-1", direction: "outgoing", partnerId: "u-priya", topicId: "t-python", level: "intermediate", method: "video",
      message: "I'd like to learn data cleaning with pandas.", proposedAt: ago(3 * day + 50 * min), durationMins: 60,
      status: "accepted", createdAt: ago(5 * day), sessionId: "s-done-1",
    },
    {
      id: "r-hist-2", direction: "incoming", partnerId: "u-arjun", topicId: "t-figma", level: "beginner", method: "video",
      message: "Could you teach me Figma basics for event posters?", proposedAt: on(3, 17, 30), durationMins: 60,
      status: "accepted", createdAt: ago(2 * day), sessionId: "s-figma",
    },
    {
      id: "r-hist-3", direction: "outgoing", partnerId: "u-daniel", topicId: "t-python", level: "intermediate", method: "chat",
      message: "Quick help with a Flask error?", proposedAt: ago(8 * day), durationMins: 30, status: "declined", createdAt: ago(9 * day),
    },
    {
      id: "r-hist-4", direction: "incoming", partnerId: "u-omar", topicId: "t-ui-design", level: "beginner", method: "chat",
      message: "Could you review my landing page?", proposedAt: ago(14 * day), durationMins: 30, status: "expired", createdAt: ago(16 * day),
    },
  ];

  const notifications: AppNotification[] = [
    { id: "n1", type: "message", title: "New message from Priya Nair", body: "If you get a KeyError, check the column names…", link: "/messages/c-priya", at: ago(50 * min), read: false },
    { id: "n2", type: "request_received", title: "Lucas Silva sent you a request", body: "English Writing · Chat", link: "/requests", at: ago(40 * min), read: false },
    { id: "n3", type: "session_reminder", title: "Python session in 2 hours", body: "With Priya Nair · Video", link: "/sessions/s-python-live", at: ago(10 * min), read: false },
    { id: "n4", type: "request_received", title: "Priya Nair sent you a request", body: "UI Design · Video", link: "/requests", at: ago(3 * hour), read: true },
    { id: "n5", type: "message", title: "New message from Neha Joshi", body: "Here's a tiny notebook to play with learning rates…", link: "/messages/c-neha", at: ago(5 * hour), read: false },
    { id: "n6", type: "feedback", title: "You received 5-star feedback", body: "“Ananya came with a real dataset. Great energy!”", link: "/sessions/s-done-1", at: ago(3 * day - 5 * min), read: true },
    { id: "n7", type: "request_accepted", title: "Neha Joshi accepted your request", body: "Machine Learning · in 5 days", link: "/sessions/s-ml", at: ago(2 * day), read: true },
    { id: "n8", type: "session_completed", title: "Session completed", body: "Public Speaking with Arjun Mehta · 40 min", link: "/sessions/s-done-2", at: ago(6 * day), read: true },
    { id: "n9", type: "system", title: "Welcome to TalkWise", body: "Add topics you want to learn and teach to get better matches.", link: "/profile", at: ago(240 * day), read: true },
  ];

  const reports: Report[] = [
    { id: "rep1", reporterId: "u-meera", reportedId: "u-omar", reason: "spam", details: "Sent the same promotional link to several members.", status: "open", at: ago(7 * hour) },
    { id: "rep2", reporterId: "u-zara", reportedId: "u-lucas", reason: "misleading_profile", details: "Profile claims advanced English writing but the bio says beginner.", status: "reviewing", at: ago(2 * day) },
    { id: "rep3", reporterId: "u-rahul", reportedId: "u-daniel", reason: "other", details: "Missed two sessions without notice.", status: "resolved", at: ago(9 * day) },
    { id: "rep4", reporterId: "u-emma", reportedId: "u-hiroshi", reason: "harassment", details: "Unclear, possibly a misunderstanding in chat.", status: "dismissed", at: ago(18 * day) },
  ];

  const audit: AuditEntry[] = [
    { id: "a1", action: "review_report", target: "Report on Lucas Silva", reason: "Checking profile claims", at: ago(2 * day - hour) },
    { id: "a2", action: "resolve_report", target: "Report on Daniel Okafor", reason: "Warned about no-shows", at: ago(8 * day) },
    { id: "a3", action: "create_topic", target: "Cloud Computing", at: ago(12 * day) },
    { id: "a4", action: "dismiss_report", target: "Report on Hiroshi Tanaka", reason: "Misunderstanding resolved by both members", at: ago(17 * day) },
    { id: "a5", action: "update_topic", target: "Interview Preparation", reason: "Clarified description", at: ago(25 * day) },
  ];

  // Twelve weeks of learning/helping minutes, oldest first, ending with the current week.
  const weekStart = (d: Date) => {
    const x = new Date(d);
    const dow = (x.getDay() + 6) % 7; // Monday = 0
    x.setDate(x.getDate() - dow);
    x.setHours(0, 0, 0, 0);
    return x;
  };
  const thisWeek = weekStart(new Date(now));
  const learning = [60, 45, 90, 30, 120, 75, 105, 150, 95, 135, 165, 48];
  const helping = [30, 0, 45, 60, 40, 30, 60, 50, 90, 40, 50, 0];
  const counts = [2, 1, 3, 2, 4, 2, 4, 5, 4, 4, 5, 1];
  const history: WeekStat[] = learning.map((l, i) => {
    const d = new Date(thisWeek);
    d.setDate(d.getDate() - (learning.length - 1 - i) * 7);
    return { weekStart: d.toISOString(), learningMins: l, helpingMins: helping[i]!, sessions: counts[i]! };
  });

  return {
    version: DEMO_VERSION,
    seededAt: iso(now),
    me,
    people,
    topics: SEED_TOPICS.map((t) => ({ ...t })),
    conversations,
    requests,
    sessions,
    notifications,
    reports,
    audit,
    history,
    blocked: [],
    saved: ["u-neha", "u-sofia"],
    settings: {
      notifyMessages: true,
      notifyRequests: true,
      notifyReminders: true,
      notifySound: false,
      showOnline: true,
      profileVisible: true,
      allowRequests: true,
      simulateReplies: true,
    },
  };
}
