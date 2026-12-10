"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { CalendarClock, Check, Clock, History, Inbox, Send, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { LevelBadge, MethodLabel } from "@/components/demo/bits";
import { acceptRequest, cancelRequest, declineRequest, simulateIncomingRequest, useDemo } from "@/lib/demo/store";
import { findPerson, findTopic } from "@/lib/demo/selectors";
import type { LearningRequest } from "@/lib/demo/types";
import { REQUEST_STATUS_LABEL } from "@/lib/constants";
import { relativeTime, sessionTime } from "@/lib/format";

type Tab = "received" | "sent" | "history";

export function RequestsView({ initialTab = "received" }: { initialTab?: Tab }) {
  const state = useDemo();
  const [tab, setTab] = useState<Tab>(initialTab);
  const received = state.requests.filter((r) => r.direction === "incoming" && r.status === "pending");
  const sent = state.requests.filter((r) => r.direction === "outgoing" && r.status === "pending");
  const history = state.requests.filter((r) => r.status !== "pending");

  return (
    <div>
      <PageHeader
        title="Requests"
        description="Learning requests you've received and sent."
        actions={
          <Button variant="outline" size="sm" onClick={() => simulateIncomingRequest()}>
            <UserPlus /> Simulate a request
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="received">
            <Inbox className="size-4" /> Received
            {received.length > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">{received.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="sent">
            <Send className="size-4" /> Sent{sent.length > 0 && <span className="text-muted-foreground">({sent.length})</span>}
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="size-4" /> History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="received">
          <RequestList items={received} empty={{ title: "No new requests", description: "When someone asks you for help, it shows up here." }} />
        </TabsContent>
        <TabsContent value="sent">
          <RequestList
            items={sent}
            empty={{ title: "No pending requests", description: "Find someone on Discover or Smart match and send a request." }}
            emptyAction={
              <Button asChild>
                <Link href="/match">Find a partner</Link>
              </Button>
            }
          />
        </TabsContent>
        <TabsContent value="history">
          <RequestList items={history} empty={{ title: "No history yet", description: "Accepted, declined and expired requests appear here." }} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RequestList({
  items,
  empty,
  emptyAction,
}: {
  items: LearningRequest[];
  empty: { title: string; description: string };
  emptyAction?: React.ReactNode;
}) {
  if (items.length === 0) return <EmptyState icon={Inbox} title={empty.title} description={empty.description} action={emptyAction} />;
  return (
    <ul className="grid grid-cols-1 gap-3">
      <AnimatePresence initial={false}>
        {items.map((r) => (
          <motion.li key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
            <RequestCard request={r} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

const STATUS_VARIANT = { pending: "default", accepted: "success", declined: "destructive", cancelled: "secondary", expired: "warning" } as const;

function RequestCard({ request: r }: { request: LearningRequest }) {
  const state = useDemo();
  const router = useRouter();
  const p = findPerson(state, r.partnerId);
  const t = findTopic(state, r.topicId);
  if (!p) return null;
  const incoming = r.direction === "incoming";

  return (
    <div className="rounded-xl border bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Link href={`/u/${p.username}`} className="shrink-0">
          <PersonAvatar name={p.name} hue={p.hue} size="md" status={presenceOf(p)} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">
              {incoming ? (
                <>
                  <Link href={`/u/${p.username}`} className="hover:text-primary">
                    {p.name}
                  </Link>{" "}
                  <span className="font-normal text-muted-foreground">wants to learn</span> {t?.name}
                </>
              ) : (
                <>
                  <span className="font-normal text-muted-foreground">You asked</span>{" "}
                  <Link href={`/u/${p.username}`} className="hover:text-primary">
                    {p.name}
                  </Link>{" "}
                  <span className="font-normal text-muted-foreground">about</span> {t?.name}
                </>
              )}
            </p>
            {r.status !== "pending" && <Badge variant={STATUS_VARIANT[r.status]}>{REQUEST_STATUS_LABEL[r.status]}</Badge>}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden />
              {sessionTime(r.proposedAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden />
              {r.durationMins} min
            </span>
            <MethodLabel method={r.method} />
            <LevelBadge level={r.level} />
          </div>
          {r.message && <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">“{r.message}”</p>}
          <p className="mt-2 text-xs text-muted-foreground">Sent {relativeTime(r.createdAt)}</p>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col">
          {r.status === "pending" && incoming && (
            <>
              <Button
                size="sm"
                onClick={() => {
                  const sid = acceptRequest(r.id);
                  toast.success(`Session booked with ${p.name.split(" ")[0]}`, { action: sid ? { label: "Open", onClick: () => router.push(`/sessions/${sid}`) } : undefined });
                }}
              >
                <Check /> Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  declineRequest(r.id);
                  toast("Request declined");
                }}
              >
                <X /> Decline
              </Button>
            </>
          )}
          {r.status === "pending" && !incoming && (
            <>
              <Badge variant="secondary" className="justify-center">
                <span className="size-1.5 animate-pulse rounded-full bg-primary" /> Awaiting reply
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  cancelRequest(r.id);
                  toast("Request cancelled");
                }}
              >
                Cancel
              </Button>
            </>
          )}
          {r.status === "accepted" && r.sessionId && (
            <Button size="sm" variant="outline" asChild>
              <Link href={`/sessions/${r.sessionId}`}>View session</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
