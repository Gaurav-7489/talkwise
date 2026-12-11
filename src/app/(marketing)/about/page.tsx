import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <ProsePage
      title="About TalkWise"
      intro="TalkWise is a topic-based peer-learning and communication platform. It connects people who want to learn something with people who can help them understand it."
    >
      <section className="space-y-3">
        <h2>Why TalkWise exists</h2>
        <p>
          Many questions are easier to resolve in a short conversation than in hours of searching. TalkWise makes it
          simple to find another person who knows a topic and talk it through, and to give that help back to someone
          else.
        </p>
      </section>
      <section className="space-y-3">
        <h2>What it is, and what it is not</h2>
        <ul>
          <li>Every member can be both a learner and a helper.</li>
          <li>Sessions happen over real-time chat, voice or video.</li>
          <li>It is not a learning management system, a recorded course marketplace or an AI chatbot.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>How matching works</h2>
        <p>
          TalkWise uses transparent rules rather than an opaque model. A helper must teach the topic you choose. Then
          availability, skill level, a shared language, feedback from previous sessions, recent activity and the number of
          requests they are already handling are scored. If no one fits right now you can join a queue and be notified when
          someone suitable becomes available.
        </p>
      </section>
      <section className="space-y-3">
        <h2>Safety</h2>
        <p>
          Members can block anyone to stop all contact, and report behaviour that breaks the rules. Reports are visible
          only to administrators, who review them and record every moderation action.
        </p>
      </section>
      <section className="space-y-3">
        <h2>About this demo</h2>
        <p>
          This build is an interactive demo for presentation. You sign in with one configured account, the sample data
          lives in your browser, and the other side of each interaction (partner replies, request acceptance and calls)
          is simulated so you can try every feature on your own.
        </p>
      </section>
      <div className="flex gap-3 pt-2">
        <Button asChild>
          <Link href="/dashboard">Open dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/help">Read the FAQ</Link>
        </Button>
      </div>
    </ProsePage>
  );
}
