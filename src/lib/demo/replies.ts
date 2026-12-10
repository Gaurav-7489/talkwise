/**
 * Canned replies for simulated partners. Picks a reply that fits what the user
 * wrote; nothing leaves the browser.
 */
const RULES: { test: RegExp; replies: string[] }[] = [
  { test: /\b(hi|hello|hey|hola|namaste)\b/i, replies: ["Hey! Good to hear from you 👋", "Hi! How's your week going?", "Hello! What are we working on today?"] },
  { test: /\b(thanks|thank you|thx|gracias|ty)\b/i, replies: ["Anytime! That's what TalkWise is for 😊", "You're welcome, happy to help.", "No problem at all!"] },
  { test: /\b(when|time|schedule|tomorrow|today|available|free)\b/i, replies: ["I'm free most evenings after 6. Want to send a session request?", "Tomorrow works for me. Pick a slot that suits you.", "Let's lock in a time. Send me a request and I'll accept it."] },
  { test: /\b(call|video|voice)\b/i, replies: ["Sure, a quick call works. Hit the call button whenever you're ready.", "Happy to jump on a call, it's faster than typing!"] },
  { test: /\b(error|bug|stuck|confused|help|problem)\b/i, replies: ["Can you share the exact error message? We'll trace it step by step.", "Being stuck is part of learning. What have you tried so far?", "Let's break it into smaller pieces. Which part feels unclear?"] },
  { test: /\b(code|python|pandas|react|function|loop)\b/i, replies: ["Paste the snippet here and I'll take a look.", "Nice! Try printing the intermediate values, it usually reveals the issue.", "Good question. In short: keep functions small and test each one."] },
  { test: /\?$/, replies: ["Good question! Short answer: yes, but let's go through an example in our session.", "Hmm, I think it depends on the context. Can you give me an example?", "Great question. I'll prepare a small exercise around it."] },
];

const GENERIC = [
  "That makes sense. Let's go deeper next time.",
  "Love that! Keep practising a little every day.",
  "Got it 👍",
  "Sounds good to me.",
  "Interesting! Tell me more.",
  "Nice progress, honestly.",
];

export function pickReply(input: string, seed: number = Math.random()): string {
  const rule = RULES.find((r) => r.test.test(input.trim()));
  const list = rule ? rule.replies : GENERIC;
  return list[Math.floor(seed * list.length) % list.length]!;
}

/** Roughly how long a person would take to type `text`, in ms. */
export function typingDelay(text: string) {
  return Math.min(4200, 900 + text.length * 35);
}
