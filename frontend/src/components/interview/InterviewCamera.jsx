import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Mic, MicOff, AlertCircle } from "lucide-react";

const VIDEO_CONSTRAINTS = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
  facingMode: "user",
};

const AUDIO_CONSTRAINTS = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

const PREF_KEY = "interviewCamera:prefs";

function loadPrefs() {
  try {
    const raw = sessionStorage.getItem(PREF_KEY);
    if (raw) return { camera: true, mic: true, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return { camera: true, mic: true };
}

function savePrefs(prefs) {
  try {
    sessionStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

// Returns a smoothed 0..1 volume level for the audio tracks in `stream`.
function useMicLevel(stream) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!stream || stream.getAudioTracks().length === 0) {
      setLevel(0);
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctx.resume?.();

    const source = ctx.createMediaStreamSource(
      new MediaStream(stream.getAudioTracks())
    );
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser); // not connected to destination, so no echo

    const data = new Uint8Array(analyser.fftSize);
    let raf;
    let smoothed = 0;

    const tick = () => {
      analyser.getByteTimeDomainData(data);

      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const n = (data[i] - 128) / 128;
        sum += n * n;
      }

      const rms = Math.sqrt(sum / data.length);
      const target = Math.min(1, rms * 4);
      smoothed = target > smoothed ? target : smoothed * 0.85 + target * 0.15;

      setLevel(smoothed);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      source.disconnect();
      ctx.close();
      setLevel(0);
    };
  }, [stream]);

  return level;
}

export default function InterviewCamera({ onStreamReady ,locked = false, }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const requestIdRef = useRef(0); // invalidates stale async getUserMedia results
  const prefsRef = useRef(loadPrefs()); // remembers camera/mic on-off choice
  const onStreamReadyRef = useRef(onStreamReady);

  const [cameraStatus, setCameraStatus] = useState("initializing");
  const [cameraEnabled, setCameraEnabled] = useState(prefsRef.current.camera);
  const [micEnabled, setMicEnabled] = useState(prefsRef.current.mic);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [audioStream, setAudioStream] = useState(null); // drives the mic meter

  const micLevel = useMicLevel(audioStream);

  useEffect(() => {
    onStreamReadyRef.current = onStreamReady;
  }, [onStreamReady]);

  const updatePrefs = useCallback((patch) => {
    prefsRef.current = { ...prefsRef.current, ...patch };
    savePrefs(prefsRef.current);
  }, []);

  const notifyParent = useCallback(() => {
    const stream = streamRef.current;
    // New MediaStream object so consumers (recorders, peers) re-sync.
    onStreamReadyRef.current?.(stream ? new MediaStream(stream.getTracks()) : null);
  }, []);

  const stopCurrentStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
  }, []);

  const attachPreview = useCallback(async (stream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    try {
      await video.play();
    } catch (err) {
      // play() is interrupted if srcObject changes mid-way; that's harmless.
      if (err.name !== "AbortError") throw err;
    }
  }, []);

  const handleTrackEnded = useCallback((kind) => {
    // Device unplugged or permission revoked from the browser UI.
    if (kind === "video") setCameraEnabled(false);
    if (kind === "audio") {
      setMicEnabled(false);
      setAudioStream(null);
    }
  }, []);

  const initializeMedia = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const { camera, mic } = prefsRef.current; // respect the user's last choice

    // Never leave a previous stream running (e.g. on "Try Again").
    stopCurrentStream();
    setAudioStream(null);

    try {
      setError("");
      setCameraStatus("initializing");

      // Only request devices the user wants on. If both are off, don't ask
      // for anything (getUserMedia rejects when both are false).
      const stream =
        camera || mic
          ? await navigator.mediaDevices.getUserMedia({
              video: camera ? VIDEO_CONSTRAINTS : false,
              audio: mic ? AUDIO_CONSTRAINTS : false,
            })
          : new MediaStream();

      // A newer request started, or the component unmounted: discard this stream.
      if (requestId !== requestIdRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      stream.getTracks().forEach((track) => {
        track.onended = () => handleTrackEnded(track.kind);
      });

      streamRef.current = stream;

      if (camera) await attachPreview(stream);

      if (requestId !== requestIdRef.current) return;

      setCameraEnabled(camera);
      setMicEnabled(mic);
      setAudioStream(mic ? stream : null);
      setCameraStatus("ready");

      onStreamReadyRef.current?.(stream);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Media initialization failed:", err);
      stopCurrentStream();
      setAudioStream(null);
      setCameraStatus("error");

      if (err.name === "NotAllowedError") {
        setError("Camera or microphone permission was denied.");
      } else if (err.name === "NotFoundError") {
        setError("Camera or microphone was not found.");
      } else if (err.name === "NotReadableError") {
        setError("Your camera or microphone is being used by another app.");
      } else {
        setError("Unable to access your camera and microphone.");
      }
    }
  }, [attachPreview, handleTrackEnded, stopCurrentStream]);

  useEffect(() => {
    initializeMedia();

    return () => {
      requestIdRef.current += 1; // invalidate any pending getUserMedia
      stopCurrentStream();
      setAudioStream(null);
      if (videoRef.current) videoRef.current.srcObject = null;
      onStreamReadyRef.current?.(null);
    };
  }, [initializeMedia, stopCurrentStream]);

  // Turns one device ("video" or "audio") fully off (hardware released)
  // or back on (fresh track acquired).
  const toggleDevice = async (kind) => {
    if (locked) return;

    const stream = streamRef.current;
    if (!stream || busy) return;

    const isVideo = kind === "video";
    const enabled = isVideo ? cameraEnabled : micEnabled;
    const setEnabled = isVideo ? setCameraEnabled : setMicEnabled;
    const prefKey = isVideo ? "camera" : "mic";

    if (enabled) {
      // Stop (releases the hardware / indicator light) and remove tracks.
      stream
        .getTracks()
        .filter((track) => track.kind === kind)
        .forEach((track) => {
          track.onended = null;
          track.stop();
          stream.removeTrack(track);
        });

      if (isVideo) {
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.srcObject = null;
        }
      } else {
        setAudioStream(null);
      }

      updatePrefs({ [prefKey]: false });
      setEnabled(false);
      notifyParent();
      return;
    }

    const requestId = requestIdRef.current;

    try {
      setBusy(true);
      setError("");

      const fresh = await navigator.mediaDevices.getUserMedia(
        isVideo ? { video: VIDEO_CONSTRAINTS } : { audio: AUDIO_CONSTRAINTS }
      );
      const newTrack = fresh.getTracks()[0];

      // Unmounted / re-initialized while we were waiting.
      if (requestId !== requestIdRef.current || !streamRef.current) {
        newTrack.stop();
        return;
      }

      newTrack.onended = () => handleTrackEnded(kind);
      streamRef.current.addTrack(newTrack);

      if (isVideo) {
        await attachPreview(new MediaStream([newTrack]));
      } else {
        setAudioStream(new MediaStream([newTrack]));
      }

      updatePrefs({ [prefKey]: true });
      setEnabled(true);
      notifyParent();
    } catch (err) {
      console.error(`${kind} restart failed:`, err);
      setError(
        isVideo
          ? "Could not restart the camera. Please check browser permissions."
          : "Could not restart the microphone. Please check browser permissions."
      );
    } finally {
      setBusy(false);
    }
  };

  const isReady = cameraStatus === "ready";
  const meterPercent = isReady && micEnabled ? Math.round(micLevel * 100) : 0;

  return (
    <div className="w-full space-y-4">
      <div className="relative aspect-video overflow-hidden rounded-md border border-[#D6D0C4] bg-[#292B26]">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full scale-x-[-1] object-cover"
        />

        {isReady && !cameraEnabled && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#E8E1D3] text-[#292B26]">
            <CameraOff size={36} className="text-[#A45D45]" />
            <p className="text-sm">Camera is turned off</p>
          </div>
        )}

        {cameraStatus === "initializing" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F5F2E9] text-[#292B26]">
            <p className="animate-pulse text-sm">
              Connecting to camera and microphone...
            </p>
          </div>
        )}

        {cameraStatus === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#E8E1D3] p-6 text-center text-[#292B26]">
            <AlertCircle size={32} className="text-[#A45D45]" />
            <p className="text-sm">{error}</p>
            <button
              type="button"
              onClick={initializeMedia}
              className="rounded-md bg-[#A45D45] px-4 py-2 text-sm font-medium text-white transition hover:brightness-95"
            >
              Try Again
            </button>
          </div>
        )}

        {isReady && cameraEnabled && (
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-md bg-[#292B26]/85 px-3 py-1.5 text-xs text-white">
            <span className="h-2 w-2 rounded-full bg-[#A9BD9E]" />
            Camera active
          </div>
        )}
      </div>

      {error && isReady && (
        <p className="text-center text-sm text-[#A45D45]">{error}</p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => toggleDevice("audio")}
          disabled={!isReady || busy || locked}
          aria-pressed={micEnabled}
          aria-label={micEnabled ? "Turn microphone off" : "Turn microphone on"}
          className={`flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
            micEnabled
              ? "border-[#53664C] bg-[#53664C] text-white hover:brightness-95"
              : "border-[#A45D45]/40 bg-[#A45D45]/10 text-[#A45D45] hover:bg-[#A45D45]/15"
          }`}
        >
          {micEnabled ? <Mic size={18} /> : <MicOff size={18} />}
          {micEnabled ? "Mic On" : "Mic Off"}
        </button>

        <button
          type="button"
          onClick={() => toggleDevice("video")}
          disabled={!isReady || busy || locked}
          aria-pressed={cameraEnabled}
          aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
          className={`flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
            cameraEnabled
              ? "border-[#53664C] bg-[#53664C] text-white hover:brightness-95"
              : "border-[#A45D45]/40 bg-[#A45D45]/10 text-[#A45D45] hover:bg-[#A45D45]/15"
          }`}
        >
          {cameraEnabled ? <Camera size={18} /> : <CameraOff size={18} />}
          {cameraEnabled ? "Camera On" : "Camera Off"}
        </button>
      </div>

      {isReady && (
        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-label="Microphone level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={meterPercent}
            className="mx-auto h-2 w-64 max-w-full overflow-hidden rounded-full bg-[#D6D0C4]"
          >
            <div
              className={`h-full transition-[width] duration-75 ${
                meterPercent > 85 ? "bg-[#A45D45]" : "bg-[#53664C]"
              }`}
              style={{ width: `${meterPercent}%` }}
            />
          </div>
          <p className="text-center text-[13px] text-[#62665D]">
            {micEnabled
              ? "Speak to test your microphone"
              : "Microphone is muted"}
          </p>
        </div>
      )}
    </div>
  );
}