"use client";

import { useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useConnectionState,
  useIsSpeaking,
  useLocalParticipant,
  useRemoteParticipants,
  useTracks,
  type TrackReference,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { ConnectionState, MediaDeviceFailure, Track, type Participant } from "livekit-client";
import { Loader2, Maximize, Mic, MicOff, Minimize, MonitorUp, PhoneOff, Video, VideoOff, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn, formatClock } from "@/lib/utils";

type Person = { display_name: string; avatar_url: string | null };

function isTrackRef(t: TrackReferenceOrPlaceholder | undefined): t is TrackReference {
  return Boolean(t?.publication && !t.publication.isMuted && t.publication.track);
}

function failureMessage(failure?: MediaDeviceFailure, kind?: MediaDeviceKind) {
  const device = kind === "videoinput" ? "camera" : kind === "audioinput" ? "microphone" : "camera or microphone";
  switch (failure) {
    case MediaDeviceFailure.PermissionDenied:
      return `Permission to use your ${device} was denied. Allow access in your browser's site settings, then turn it on again.`;
    case MediaDeviceFailure.NotFound:
      return `No ${device} was found. Connect one and try again.`;
    case MediaDeviceFailure.DeviceInUse:
      return `Your ${device} is being used by another application.`;
    default:
      return `Your ${device} could not be started.`;
  }
}

export function CallRoom({
  token,
  serverUrl,
  callType,
  answeredAt,
  me,
  other,
  onLeave,
}: {
  token: string;
  serverUrl: string;
  callType: "voice" | "video";
  answeredAt: string | null;
  me: Person;
  other: Person;
  onLeave: () => void;
}) {
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [connectFailed, setConnectFailed] = useState<string | null>(null);
  const connectedOnce = useRef(false);

  if (connectFailed) {
    return (
      <div className="rounded-xl border bg-surface p-5" role="alert">
        <p className="font-semibold">Could not connect to the call</p>
        <p className="mt-1 text-sm text-muted-foreground">{connectFailed} Check your internet connection, then try again.</p>
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setConnectFailed(null);
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </Button>
          <Button variant="destructive" onClick={onLeave}>
            <PhoneOff /> Leave call
          </Button>
        </div>
      </div>
    );
  }

  return (
    <LiveKitRoom
      key={attempt}
      token={token}
      serverUrl={serverUrl}
      connect
      audio
      video={callType === "video"}
      options={{ adaptiveStream: true, dynacast: true }}
      onConnected={() => {
        connectedOnce.current = true;
        setFatal(null);
      }}
      onDisconnected={() => {
        // Leaving after a working connection ends the call; a failed first connection shows an error instead.
        if (connectedOnce.current) onLeave();
        else setConnectFailed((f) => f ?? "The call server could not be reached.");
      }}
      onError={(e) => {
        const message = e.message ? `${e.message.replace(/\.$/, "")}.` : "The call connection failed.";
        if (connectedOnce.current) setFatal(message);
        else setConnectFailed(message);
      }}
      onMediaDeviceFailure={(failure, kind) => setDeviceError(failureMessage(failure, kind))}
      className="contents"
    >
      <RoomAudioRenderer />
      <CallStage callType={callType} answeredAt={answeredAt} me={me} other={other} onLeave={onLeave} deviceError={deviceError} fatal={fatal} onDeviceError={setDeviceError} />
    </LiveKitRoom>
  );
}

type TileProps = { trackRef?: TrackReferenceOrPlaceholder; person: Person; muted?: boolean; large?: boolean; label: string };

/** The speaking indicator needs a participant, which is absent until the other person joins. */
function Tile(props: TileProps) {
  return props.trackRef?.participant ? <SpeakingTile {...props} participant={props.trackRef.participant} /> : <TileView {...props} speaking={false} />;
}

function SpeakingTile({ participant, ...props }: TileProps & { participant: Participant }) {
  const speaking = useIsSpeaking(participant);
  return <TileView {...props} speaking={speaking} />;
}

function TileView({ trackRef, person, muted, large, label, speaking }: TileProps & { speaking: boolean }) {
  const hasVideo = isTrackRef(trackRef);
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-900 ring-2 ring-transparent transition",
        speaking && "ring-success",
        large ? "h-full w-full" : "aspect-video w-36 sm:w-48",
      )}
    >
      {hasVideo ? (
        <VideoTrack trackRef={trackRef} className={cn("h-full w-full", trackRef.source === Track.Source.ScreenShare ? "object-contain" : "object-cover")} />
      ) : (
        <UserAvatar name={person.display_name} src={person.avatar_url} className={large ? "size-24 text-2xl" : "size-12"} />
      )}
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
        {muted && <MicOff className="size-3" aria-label="Muted" />} {label}
      </span>
    </div>
  );
}

function CallStage({
  callType,
  answeredAt,
  me,
  other,
  onLeave,
  deviceError,
  fatal,
  onDeviceError,
}: {
  callType: "voice" | "video";
  answeredAt: string | null;
  me: Person;
  other: Person;
  onLeave: () => void;
  deviceError: string | null;
  fatal: string | null;
  onDeviceError: (message: string | null) => void;
}) {
  const state = useConnectionState();
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } = useLocalParticipant();
  const remotes = useRemoteParticipants();
  const remote = remotes[0];
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const start = answeredAt ? new Date(answeredAt).getTime() : Date.now();
    const tick = () => setElapsed((Date.now() - start) / 1000);
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [answeredAt]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const remoteScreen = tracks.find((t) => t.source === Track.Source.ScreenShare && !t.participant.isLocal);
  const localScreen = tracks.find((t) => t.source === Track.Source.ScreenShare && t.participant.isLocal);
  const remoteCam = tracks.find((t) => t.source === Track.Source.Camera && !t.participant.isLocal);
  const localCam = tracks.find((t) => t.source === Track.Source.Camera && t.participant.isLocal);
  const main = remoteScreen ?? remoteCam;

  async function toggle(kind: "mic" | "cam" | "screen") {
    setBusy(kind);
    onDeviceError(null);
    try {
      if (kind === "mic") await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
      if (kind === "cam") await localParticipant.setCameraEnabled(!isCameraEnabled);
      if (kind === "screen") await localParticipant.setScreenShareEnabled(!isScreenShareEnabled, { audio: false });
    } catch (e) {
      const err = e as Error;
      if (kind === "screen" && err.name === "NotAllowedError") {
        // The member closed the browser's screen picker; nothing to report.
      } else {
        const failure = MediaDeviceFailure.getFailure(err);
        onDeviceError(failureMessage(failure, kind === "cam" ? "videoinput" : kind === "mic" ? "audioinput" : undefined));
      }
    } finally {
      setBusy(null);
    }
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await containerRef.current?.requestFullscreen?.();
  }

  const statusText =
    state === ConnectionState.Connecting
      ? "Connecting…"
      : state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting
        ? "Reconnecting…"
        : state === ConnectionState.Disconnected
          ? "Disconnected"
          : remote
            ? formatClock(elapsed)
            : `Waiting for ${other.display_name} to join…`;

  return (
    <div ref={containerRef} className="flex flex-col overflow-hidden rounded-xl border bg-slate-950 text-white">
      <div className="flex items-center justify-between gap-2 px-4 py-2 text-sm">
        <span className="inline-flex items-center gap-2" aria-live="polite">
          {state === ConnectionState.Connected ? (
            <span className="size-2 rounded-full bg-success" aria-hidden />
          ) : state === ConnectionState.Disconnected ? (
            <WifiOff className="size-4 text-red-400" aria-hidden />
          ) : (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          )}
          {callType === "video" ? "Video call" : "Voice call"} · {statusText}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-white hover:bg-white/10 hover:text-white"
          onClick={() => void toggleFullscreen()}
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
        >
          {fullscreen ? <Minimize /> : <Maximize />}
        </Button>
      </div>

      {(fatal || deviceError) && (
        <div className="px-4 pb-2">
          <Alert variant="destructive" className="bg-red-950/60 text-white">
            <AlertTitle>{fatal ? "Connection problem" : "Device problem"}</AlertTitle>
            <AlertDescription className="text-white/90">{fatal ?? deviceError}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className={cn("relative px-3", fullscreen ? "flex-1" : "aspect-video max-h-[60vh] w-full")}>
        <Tile
          large
          trackRef={main}
          person={other}
          muted={remote ? !remote.isMicrophoneEnabled : false}
          label={remoteScreen ? `${other.display_name}'s screen` : other.display_name}
        />
        <div className="absolute right-5 bottom-2 flex flex-col gap-2">
          {remoteScreen && remoteCam && <Tile trackRef={remoteCam} person={other} label={other.display_name} />}
          <Tile trackRef={localScreen ?? localCam} person={me} muted={!isMicrophoneEnabled} label={localScreen ? "Your screen" : "You"} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 p-4" role="toolbar" aria-label="Call controls">
        <Button
          variant="secondary"
          className={cn("rounded-full", !isMicrophoneEnabled && "bg-red-600 text-white hover:bg-red-700")}
          onClick={() => void toggle("mic")}
          disabled={busy === "mic"}
          aria-pressed={!isMicrophoneEnabled}
        >
          {isMicrophoneEnabled ? <Mic /> : <MicOff />} {isMicrophoneEnabled ? "Mute" : "Unmute"}
        </Button>
        <Button
          variant="secondary"
          className={cn("rounded-full", !isCameraEnabled && "bg-white/15 text-white hover:bg-white/25")}
          onClick={() => void toggle("cam")}
          disabled={busy === "cam"}
          aria-pressed={isCameraEnabled}
        >
          {isCameraEnabled ? <Video /> : <VideoOff />} {isCameraEnabled ? "Stop video" : "Start video"}
        </Button>
        <Button
          variant="secondary"
          className={cn("hidden rounded-full sm:inline-flex", isScreenShareEnabled && "bg-primary text-primary-foreground hover:bg-primary/90")}
          onClick={() => void toggle("screen")}
          disabled={busy === "screen"}
          aria-pressed={isScreenShareEnabled}
        >
          <MonitorUp /> {isScreenShareEnabled ? "Stop sharing" : "Share screen"}
        </Button>
        <Button variant="destructive" className="rounded-full" onClick={onLeave}>
          <PhoneOff /> Leave call
        </Button>
      </div>
    </div>
  );
}
