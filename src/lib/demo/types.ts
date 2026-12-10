import type { CommunicationMethod, SkillLevel } from "@/lib/constants";

export type { CommunicationMethod, SkillLevel };

export type Availability = "available" | "busy" | "away";

export type TopicLink = { topicId: string; level: SkillLevel };

export type Topic = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  active: boolean;
  /** Baseline community counts; the demo adds the user's own choices on top. */
  learners: number;
  helpers: number;
};

export type Person = {
  id: string;
  username: string;
  name: string;
  pronouns?: string;
  headline: string;
  bio: string;
  location: string;
  timezone: string;
  languages: string[];
  teaches: TopicLink[];
  learns: TopicLink[];
  methods: CommunicationMethod[];
  rating: number;
  ratingCount: number;
  sessionsHelped: number;
  online: boolean;
  availability: Availability;
  responseMins: number;
  joinedAt: string;
  status: "active" | "suspended";
  /** Index into the avatar palette. */
  hue: number;
};

export type Me = Omit<Person, "rating" | "ratingCount" | "sessionsHelped" | "online" | "status" | "responseMins"> & {
  role: "member" | "admin";
};

export type MessageStatus = "sending" | "sent" | "delivered" | "seen";

export type Message = {
  id: string;
  from: "me" | string;
  body: string;
  at: string;
  status?: MessageStatus;
  kind?: "text" | "system" | "call";
};

export type Conversation = {
  id: string;
  partnerId: string;
  messages: Message[];
  unread: number;
  pinned?: boolean;
};

export type RequestStatus = "pending" | "accepted" | "declined" | "cancelled" | "expired";

export type LearningRequest = {
  id: string;
  direction: "incoming" | "outgoing";
  partnerId: string;
  topicId: string;
  level: SkillLevel;
  method: CommunicationMethod;
  message: string;
  proposedAt: string;
  durationMins: number;
  status: RequestStatus;
  createdAt: string;
  sessionId?: string;
};

export type SessionStatus = "scheduled" | "active" | "completed" | "cancelled" | "no_show";

export type Feedback = { rating: number; tags: string[]; comment: string; at: string };

export type LearningSession = {
  id: string;
  partnerId: string;
  topicId: string;
  role: "learning" | "helping";
  method: CommunicationMethod;
  scheduledAt: string;
  durationMins: number;
  status: SessionStatus;
  startedAt?: string;
  endedAt?: string;
  notes: string;
  agenda: string[];
  feedbackGiven?: Feedback;
  feedbackReceived?: Feedback;
};

export type NotificationType =
  | "request_received"
  | "request_accepted"
  | "request_declined"
  | "message"
  | "session_reminder"
  | "session_completed"
  | "feedback"
  | "match"
  | "call"
  | "system";

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  at: string;
  read: boolean;
};

export type Report = {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  at: string;
};

export type AuditEntry = { id: string; action: string; target: string; reason?: string; at: string };

export type WeekStat = { weekStart: string; learningMins: number; helpingMins: number; sessions: number };

export type Settings = {
  notifyMessages: boolean;
  notifyRequests: boolean;
  notifyReminders: boolean;
  notifySound: boolean;
  showOnline: boolean;
  profileVisible: boolean;
  allowRequests: boolean;
  simulateReplies: boolean;
};

export type CallKind = "voice" | "video";

export type CallState = {
  id: string;
  partnerId: string;
  kind: CallKind;
  direction: "outgoing" | "incoming";
  phase: "ringing" | "connecting" | "connected" | "ended";
  startedAt?: string;
  sessionId?: string;
  muted: boolean;
  cameraOn: boolean;
  sharing: boolean;
};

export type DemoState = {
  version: number;
  seededAt: string;
  me: Me;
  people: Person[];
  topics: Topic[];
  conversations: Conversation[];
  requests: LearningRequest[];
  sessions: LearningSession[];
  notifications: AppNotification[];
  reports: Report[];
  audit: AuditEntry[];
  history: WeekStat[];
  blocked: string[];
  saved: string[];
  settings: Settings;
};
