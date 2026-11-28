
import { useCallback, useEffect, useRef, useState } from "react";

const MIN_RECORDING_DURATION = 3000;

function getSupportedMimeType() {
  const types = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];

  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

export default function useAnswerRecorder() {
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(null);
  const onRecordingReadyRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [recording, setRecording] = useState(null);
  const [error, setError] = useState("");

  const canFinish = elapsedTime >= MIN_RECORDING_DURATION;

  // Keep the elapsed-time display updated while recording.
  useEffect(() => {
    if (!isRecording) return;

    const interval = setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedTime(Date.now() - startedAtRef.current);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = useCallback((stream) => {
    if (isRecording || recorderRef.current) {
      return false;
    }

    if (!stream || stream.getTracks().length === 0) {
      setError("Camera and microphone stream is unavailable.");
      return false;
    }

    const audioTracks = stream.getAudioTracks();
    const videoTracks = stream.getVideoTracks();

    if (
      audioTracks.length === 0 ||
      videoTracks.length === 0 ||
      audioTracks.some((track) => !track.enabled || track.readyState !== "live") ||
      videoTracks.some((track) => !track.enabled || track.readyState !== "live")
    ) {
      setError("Both camera and microphone must be enabled to record an answer.");
      return false;
    }

    try {
      setError("");
      setRecording(null);
      chunksRef.current = [];

      const mimeType = getSupportedMimeType();
      const recorderOptions = {
        videoBitsPerSecond: 1_500_000,
        audioBitsPerSecond: 96_000,
        };

        if (mimeType) {
        recorderOptions.mimeType = mimeType;
        }

    const recorder = new MediaRecorder(stream, recorderOptions);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "video/webm",
        });
        console.log("MediaRecorder MIME:", recorder.mimeType);

        console.log(
          "Individual chunk MIME types:",
          chunksRef.current.map((chunk) => chunk.type)
        );

        console.log(
          "Individual chunk sizes:",
          chunksRef.current.map((chunk) => chunk.size)
        );

        const duration = Date.now() - startedAtRef.current;

        const result = {
            blob,
            duration,
            mimeType: blob.type,
            size: blob.size,
        };

        console.log("Recording MIME type:", blob.type);
        console.log(
            "Recording size (MB):",
            (blob.size / (1024 * 1024)).toFixed(2)
        );

        setRecording(result);
        setIsRecording(false);
        setElapsedTime(duration);

        recorderRef.current = null;
        startedAtRef.current = null;
        chunksRef.current = [];
        };

      recorder.onerror = () => {
        setError("Something went wrong while recording your answer.");
        setIsRecording(false);
        recorderRef.current = null;
        startedAtRef.current = null;
      };

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.start(1000);

      setElapsedTime(0);
      setIsRecording(true);

      return true;
    } catch (err) {
      console.error("Could not start answer recording:", err);
      recorderRef.current = null;
      startedAtRef.current = null;
      setError("Unable to start recording. Please check your browser.");
      return false;
    }
  }, [isRecording]);

  const finishRecording = useCallback(() => {
    const recorder = recorderRef.current;

    if (!recorder || recorder.state !== "recording") {
      return false;
    }

    const duration = Date.now() - startedAtRef.current;

    if (duration < MIN_RECORDING_DURATION) {
      setError("Please record for at least 3 seconds before finishing.");
      return false;
    }

    setError("");
    recorder.stop();

    return true;
  }, []);

  // Stops only the current recording. It never stops the camera or microphone.
  const resetRecording = useCallback(() => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }

    recorderRef.current = null;
    startedAtRef.current = null;
    chunksRef.current = [];

    setIsRecording(false);
    setElapsedTime(0);
    setRecording(null);
    setError("");
  }, []);

  // Discard an active recording without creating a submission.
const discardRecording = useCallback(() => {
  const recorder = recorderRef.current;

  if (recorder) {
    // Remove handlers before stopping to prevent onstop from creating a recording.
    recorder.ondataavailable = null;
    recorder.onstop = null;
    recorder.onerror = null;

    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  }

  recorderRef.current = null;
  startedAtRef.current = null;
  chunksRef.current = [];

  setIsRecording(false);
  setElapsedTime(0);
  setRecording(null);
  setError("");
}, []);

  // Stop an active recorder if the component using this hook unmounts.
  useEffect(() => {
    return () => {
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
    };
  }, []);


  return {
    isRecording,
    elapsedTime,
    canFinish,
    recording,
    error,
    startRecording,
    finishRecording,
    resetRecording,
    discardRecording,
  };
}
