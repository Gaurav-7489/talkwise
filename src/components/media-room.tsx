"use client";
import { useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  GridLayout,
  ParticipantTile,
  ControlBar,
  ConnectionState,
  useTracks,
  useParticipants,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";
import { post } from "@/lib/api";
import type { Mode } from "@/lib/types";
import { Notice } from "./ui";
export default function MediaRoom({ id, mode }: { id: string; mode: Mode }) {
  const [credentials, setCredentials] = useState<{
      token: string;
      server_url: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [ended, setEnded] = useState(false);
  async function join() {
    setError("");
    setBusy(true);
    setEnded(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error(
          "Your browser needs HTTPS and support for microphone/camera access to join this call.",
        );
      setCredentials(await post(`media/${id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t start the call.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="media-panel">
      <h2 style={{ fontSize: "1.3rem", marginBottom: 10 }}>
        {mode === "video" ? "A face-to-face explanation" : "Talk it through"}
      </h2>
      <p>
        {credentials
          ? "Call controls let you mute, change camera access, or leave the call."
          : "Join when you’re ready. Your browser will request microphone access and, for video, camera access."}
      </p>
      {error && (
        <div style={{ marginTop: 15 }}>
          <Notice>{error}</Notice>
        </div>
      )}
      {ended && (
        <p role="status" style={{ marginTop: 15 }}>
          You left the call. The learning room is still open.
        </p>
      )}
      {credentials ? (
        <LiveKitRoom
          data-lk-theme="default"
          token={credentials.token}
          serverUrl={credentials.server_url}
          audio
          video={mode === "video"}
          connect
          onError={(e) => setError(e.message)}
          onMediaDeviceFailure={() =>
            setError(
              "Microphone or camera access was denied or the device is unavailable. Check browser permissions, or continue with text chat.",
            )
          }
          onDisconnected={() => {
            setCredentials(null);
            setEnded(true);
          }}
        >
          <ConnectionState />
          <CallControls mode={mode} />
        </LiveKitRoom>
      ) : (
        <button className="btn light" disabled={busy} onClick={join}>
          {busy ? "Preparing…" : `Join ${mode} call`}
        </button>
      )}
    </section>
  );
}

function CallControls({ mode }: { mode: Mode }) {
  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: true },
  ]);
  const participants = useParticipants();
  return (
    <>
      <RoomAudioRenderer />
      {mode === "video" ? (
        <GridLayout tracks={tracks} style={{ height: 320 }}>
          <ParticipantTile />
        </GridLayout>
      ) : (
        <div className="stack" style={{ padding: 25 }}>
          {participants.map((p) => (
            <div key={p.identity} className="row">
              <span className="pill">{p.name || "Participant"}</span>
              <span className="small">
                {p.isMicrophoneEnabled ? "Microphone on" : "Muted"}
              </span>
            </div>
          ))}
        </div>
      )}
      <ControlBar
        controls={{
          microphone: true,
          camera: mode === "video",
          chat: false,
          screenShare: false,
          leave: true,
        }}
      />
    </>
  );
}
