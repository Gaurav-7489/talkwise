"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mic, MicOff, MonitorUp, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import { PersonAvatar, gradientFor } from "@/components/demo/avatar";
import { SimulatedBadge } from "@/components/demo/bits";
import { acceptCall, endCall, toggleCallCamera, toggleCallMute, toggleCallShare, useDemo, useEphemeral } from "@/lib/demo/store";
import { findPerson } from "@/lib/demo/selectors";
import { cn, formatClock } from "@/lib/utils";

const CAPTIONS = [
  "Can you hear me okay?",
  "Let's start with what you tried since last time.",
  "Okay, share your screen whenever you're ready.",
  "That's a really good question, actually.",
  "Try it once more, slowly this time.",
  "Nice! That's exactly right.",
  "Let's write that down in the session notes.",
];

export function CallOverlay() {
  const { call } = useEphemeral();
  const state = useDemo();
  const partner = call ? findPerson(state, call.partnerId) : undefined;

  return (
    <AnimatePresence>
      {call && partner && (
        <motion.div
          key={call.id}
          role="dialog"
          aria-modal="true"
          aria-label={`${call.kind === "video" ? "Video" : "Voice"} call with ${partner.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white"
        >
          <CallBody partnerName={partner.name} partnerHue={partner.hue} me={{ name: state.me.name, hue: state.me.hue }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CallBody({ partnerName, partnerHue, me }: { partnerName: string; partnerHue: number; me: { name: string; hue: number } }) {
  const { call } = useEphemeral();
  const [elapsed, setElapsed] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [caption, setCaption] = useState(0);
  const connected = call?.phase === "connected";

  useEffect(() => {
    if (!connected || !call?.startedAt) return;
    const start = new Date(call.startedAt).getTime();
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 500);
    return () => window.clearInterval(id);
  }, [connected, call?.startedAt]);

  useEffect(() => {
    if (!connected) return;
    let t: number;
    const loop = () => {
      setSpeaking((s) => !s);
      setCaption((c) => (Math.random() > 0.5 ? (c + 1) % CAPTIONS.length : c));
      t = window.setTimeout(loop, 1200 + Math.random() * 2200);
    };
    t = window.setTimeout(loop, 800);
    return () => window.clearTimeout(t);
  }, [connected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") endCall();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!call) return null;
  const isVideo = call.kind === "video";
  const first = partnerName.split(" ")[0];

  if (call.phase === "ringing" || call.phase === "connecting" || call.phase === "ended") {
    const incoming = call.direction === "incoming" && call.phase === "ringing";
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center" style={{ backgroundImage: `radial-gradient(circle at 50% 35%, rgb(37 99 235 / 0.35), transparent 60%)` }}>
        <SimulatedBadge label="Simulated call" className="border-white/30 bg-white/10 text-white" />
        <div className="relative">
          {call.phase === "ringing" && (
            <>
              <span className="absolute inset-0 animate-ring rounded-full bg-white/30" />
              <span className="absolute inset-0 animate-ring rounded-full bg-white/20 [animation-delay:0.5s]" />
            </>
          )}
          <PersonAvatar name={partnerName} hue={partnerHue} size="xl" />
        </div>
        <div>
          <p className="text-2xl font-semibold">{partnerName}</p>
          <p className="mt-1 text-white/70" aria-live="polite">
            {call.phase === "ended"
              ? "Call ended"
              : call.phase === "connecting"
                ? "Connecting…"
                : incoming
                  ? `Incoming ${isVideo ? "video" : "voice"} call`
                  : `Calling ${first}…`}
          </p>
        </div>
        {call.phase !== "ended" && (
          <div className="flex items-center gap-6">
            {incoming && (
              <CallButton label="Accept" onClick={acceptCall} className="bg-success hover:bg-success/90">
                {isVideo ? <Video /> : <Phone />}
              </CallButton>
            )}
            <CallButton label={incoming ? "Decline" : "Cancel"} onClick={endCall} className="bg-destructive hover:bg-destructive/90">
              <PhoneOff />
            </CallButton>
          </div>
        )}
        <p className="max-w-sm text-xs text-white/50">This is a demo. No audio or video leaves your device and nobody is actually called.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{partnerName}</p>
          <p className="text-xs text-white/60 tabular-nums">
            {isVideo ? "Video call" : "Voice call"} · {formatClock(elapsed)}
          </p>
        </div>
        <SimulatedBadge label="Simulated: nothing is transmitted" className="border-white/30 bg-white/10 text-white" />
      </div>

      <div className="relative mx-3 mb-3 flex flex-1 items-center justify-center overflow-hidden rounded-2xl sm:mx-6" style={{ backgroundImage: isVideo ? gradientFor(partnerHue) : undefined, backgroundColor: isVideo ? undefined : "rgb(15 23 42)" }}>
        {isVideo && <div className="absolute inset-0 bg-slate-950/45" />}
        {call.sharing ? (
          <SharedScreen />
        ) : (
          <div className="relative flex flex-col items-center gap-4">
            <div className="relative">
              <span className={cn("absolute -inset-2 rounded-full border-4 border-white/70 transition-opacity duration-300", speaking ? "opacity-100" : "opacity-0")} />
              <PersonAvatar name={partnerName} hue={partnerHue} size="xl" />
            </div>
            <div className="flex h-5 items-end gap-1" aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={cn("w-1 origin-bottom rounded-full bg-white/80", speaking ? "h-5 animate-bars" : "h-1")} style={{ animationDelay: `${i * 0.12}s` }} />
              ))}
            </div>
            {isVideo && <p className="text-xs text-white/70">{first}&apos;s camera is simulated</p>}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-4 flex justify-center px-4">
          <p className="max-w-lg rounded-lg bg-black/55 px-3 py-1.5 text-center text-sm" aria-live="polite">
            <span className="mr-1 text-white/60">{first}:</span>
            {CAPTIONS[caption]}
          </p>
        </div>

        <SelfTile name={me.name} hue={me.hue} video={isVideo && call.cameraOn} muted={call.muted} />
      </div>

      <div className="flex items-center justify-center gap-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:gap-4">
        <CallButton label={call.muted ? "Unmute" : "Mute"} onClick={toggleCallMute} pressed={call.muted} className={call.muted ? "bg-white text-slate-900" : "bg-white/15 hover:bg-white/25"}>
          {call.muted ? <MicOff /> : <Mic />}
        </CallButton>
        {isVideo && (
          <CallButton label={call.cameraOn ? "Turn camera off" : "Turn camera on"} onClick={toggleCallCamera} pressed={!call.cameraOn} className={!call.cameraOn ? "bg-white text-slate-900" : "bg-white/15 hover:bg-white/25"}>
            {call.cameraOn ? <Video /> : <VideoOff />}
          </CallButton>
        )}
        <CallButton label={call.sharing ? "Stop presenting" : "Present screen"} onClick={toggleCallShare} pressed={call.sharing} className={call.sharing ? "bg-primary hover:bg-primary/90" : "bg-white/15 hover:bg-white/25"}>
          <MonitorUp />
        </CallButton>
        <CallButton label="Leave call" onClick={endCall} className="w-16 bg-destructive hover:bg-destructive/90">
          <PhoneOff />
        </CallButton>
      </div>
    </>
  );
}

function CallButton({
  label,
  onClick,
  className,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={cn(
        "flex size-12 items-center justify-center rounded-full text-white transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&_svg]:size-5",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Your own tile. Shows a real local camera preview when allowed; it never leaves the browser. */
function SelfTile({ name, hue, video, muted }: { name: string; hue: number; video: boolean; muted: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!video || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        setFailed(false);
        if (ref.current) ref.current.srcObject = s;
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [video]);

  return (
    <div className="absolute top-3 right-3 h-32 w-24 overflow-hidden rounded-xl border border-white/20 bg-slate-800 shadow-lg sm:h-40 sm:w-56">
      {video && !failed ? (
        <video ref={ref} autoPlay playsInline muted className="size-full -scale-x-100 object-cover" aria-label="Your camera preview" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-1">
          <PersonAvatar name={name} hue={hue} size="md" />
          {video && failed && <p className="px-2 text-center text-[10px] text-white/60">Camera unavailable</p>}
        </div>
      )}
      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px]">
        {muted && <MicOff className="size-3" aria-hidden />}You
      </span>
    </div>
  );
}

function SharedScreen() {
  return (
    <div className="relative flex w-[min(90%,640px)] flex-col overflow-hidden rounded-lg bg-white text-slate-900 shadow-2xl">
      <div className="flex items-center gap-1.5 border-b bg-slate-100 px-3 py-2">
        <span className="size-2.5 rounded-full bg-red-400" />
        <span className="size-2.5 rounded-full bg-amber-400" />
        <span className="size-2.5 rounded-full bg-green-400" />
        <span className="ml-2 text-xs text-slate-500">notebook.ipynb (simulated screen)</span>
      </div>
      <pre className="overflow-hidden p-4 font-mono text-xs leading-relaxed sm:text-sm">
        <span className="text-violet-600">import</span> pandas <span className="text-violet-600">as</span> pd{"\n"}
        {"\n"}
        sales = pd.read_csv(<span className="text-green-700">&quot;sales.csv&quot;</span>){"\n"}
        regions = pd.read_csv(<span className="text-green-700">&quot;regions.csv&quot;</span>){"\n"}
        {"\n"}
        merged = sales.merge(regions, on=<span className="text-green-700">&quot;region_id&quot;</span>){"\n"}
        merged.groupby(<span className="text-green-700">&quot;region&quot;</span>)[<span className="text-green-700">&quot;revenue&quot;</span>].sum()
      </pre>
      <p className="bg-primary px-3 py-1.5 text-center text-xs font-medium text-white">You are presenting (simulated)</p>
    </div>
  );
}
