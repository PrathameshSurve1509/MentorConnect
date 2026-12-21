"use client";

import { useEffect, useState } from "react";

import { useMediaDevices } from "../hooks/useMediaDevices";

import {
  useMediaTrackMonitor,
  type MediaTrackStatus,
} from "../hooks/useMediaTrackMonitor";

// ================= PROPS =================

interface MediaSettingsProps {

  localStream: MediaStream | null;

  cameraEnabled: boolean;

  microphoneEnabled: boolean;

  switchingDevice: boolean;

  onSwitchCamera: (
    deviceId: string
  ) => Promise<boolean>;

  onSwitchMicrophone: (
    deviceId: string
  ) => Promise<boolean>;

}

// ================= STATUS LABELS =================

const STATUS_LABELS: Record<MediaTrackStatus, string> = {

  ACTIVE: "Active",

  MUTED: "Turned Off",

  INTERRUPTED: "Interrupted",

  ENDED: "Disconnected",

  UNAVAILABLE: "Unavailable",

};

const STATUS_COLORS: Record<MediaTrackStatus, string> = {

  ACTIVE: "text-green-400",

  MUTED: "text-slate-400",

  INTERRUPTED: "text-yellow-400",

  ENDED: "text-red-400",

  UNAVAILABLE: "text-slate-400",

};

// ================= MEDIA SETTINGS =================

export default function MediaSettings({

  localStream,

  cameraEnabled,

  microphoneEnabled,

  switchingDevice,

  onSwitchCamera,

  onSwitchMicrophone,

}: MediaSettingsProps) {

  // ================= STATE =================

  const [isOpen, setIsOpen] =
    useState(false);

  const [applying, setApplying] =
    useState(false);

  const [feedback, setFeedback] =
    useState("");

  const [success, setSuccess] =
    useState(false);

  // ================= MEDIA DEVICES =================

  const {

    cameras,

    microphones,

    selectedCamera,

    selectedMicrophone,

    loading,

    error,

    selectCamera,

    selectMicrophone,

    refreshDevices,

  } = useMediaDevices();

  // ================= TRACK MONITOR =================

  const {

    cameraStatus,

    microphoneStatus,

    deviceError,

    cameraNeedsRecovery,

    microphoneNeedsRecovery,

  } = useMediaTrackMonitor({

    stream: localStream,

    cameraEnabled,

    microphoneEnabled,

  });

  // ================= CURRENT DEVICES =================

  const activeCameraId =
    localStream
      ?.getVideoTracks()[0]
      ?.getSettings().deviceId || "";

  const activeMicrophoneId =
    localStream
      ?.getAudioTracks()[0]
      ?.getSettings().deviceId || "";

  // ================= REFRESH DEVICES =================

  useEffect(() => {

    if (localStream) {

      void refreshDevices();

    }

  }, [localStream, refreshDevices]);

  // ================= SYNCHRONIZE SELECTION =================

  useEffect(() => {

    if (activeCameraId) {

      selectCamera(activeCameraId);

    }

    if (activeMicrophoneId) {

      selectMicrophone(activeMicrophoneId);

    }

  }, [

    activeCameraId,

    activeMicrophoneId,

    selectCamera,

    selectMicrophone,

  ]);

  // ================= APPLY SETTINGS =================

  async function applySettings() {

    if (!localStream || switchingDevice || applying) {

      return;

    }

    setApplying(true);

    setFeedback("");

    setSuccess(false);

    const failures: string[] = [];

    let changed = false;

    try {

      // ================= SWITCH CAMERA =================

      if (

        selectedCamera &&

        (
          selectedCamera !== activeCameraId ||
          cameraNeedsRecovery
        )

      ) {

        changed = true;

        const result =
          await onSwitchCamera(selectedCamera);

        if (!result) {

          failures.push("Camera");

        }

      }

      // ================= SWITCH MICROPHONE =================

      if (

        selectedMicrophone &&

        (
          selectedMicrophone !== activeMicrophoneId ||
          microphoneNeedsRecovery
        )

      ) {

        changed = true;

        const result =
          await onSwitchMicrophone(
            selectedMicrophone
          );

        if (!result) {

          failures.push("Microphone");

        }

      }

      if (failures.length > 0) {

        setFeedback(

          `Unable to update: ${failures.join(", ")}.`

        );

      } else if (changed) {

        setSuccess(true);

        setFeedback(
          "Media settings updated successfully."
        );

      } else {

        setSuccess(true);

        setFeedback(
          "No device changes required."
        );

      }

    } catch {

      setFeedback(
        "Unable to apply media settings."
      );

    } finally {

      setApplying(false);

    }

  }

  const busy = applying || switchingDevice;

  // ================= USER INTERFACE =================

  return (

    <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

      {/* DEVICE WARNING */}

      {deviceError && (

        <div className="bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-3 text-yellow-400 text-sm">

          ⚠ {deviceError}

        </div>

      )}

      {/* SETTINGS HEADER */}

      <button

        type="button"

        onClick={() => setIsOpen(!isOpen)}

        aria-expanded={isOpen}

        className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800 transition"

      >

        <div className="flex items-center gap-3">

          <span className="text-xl">

            ⚙️

          </span>

          <div className="text-left">

            <h2 className="font-semibold text-white">

              Audio & Video Settings

            </h2>

            <p className="text-xs text-slate-400 mt-1">

              Manage camera and microphone devices

            </p>

          </div>

        </div>

        <span className="text-slate-400">

          {isOpen ? "▲" : "▼"}

        </span>

      </button>

      {/* SETTINGS CONTENT */}

      {isOpen && (

        <div className="border-t border-slate-800 p-5 space-y-5">

          {/* DEVICE ERROR */}

          {error && (

            <div className="bg-red-500/10 text-red-400 rounded-lg p-3 text-sm">

              {error}

            </div>

          )}

          {/* CAMERA SETTINGS */}

          <div className="space-y-2">

            <div className="flex items-center justify-between">

              <label

                htmlFor="camera-device"

                className="font-medium text-slate-200"

              >

                📹 Camera

              </label>

              <span

                className={`text-xs ${STATUS_COLORS[cameraStatus]}`}

              >

                ● {STATUS_LABELS[cameraStatus]}

              </span>

            </div>

            <select

              id="camera-device"

              value={selectedCamera}

              disabled={busy || loading}

              onChange={(event) => {

                selectCamera(event.target.value);

                setFeedback("");

              }}

              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-indigo-500 disabled:opacity-50"

            >

              {cameras.length === 0 && (

                <option value="">

                  No camera detected

                </option>

              )}

              {cameras.map((camera, index) => (

                <option

                  key={`${camera.deviceId}-${index}`}

                  value={camera.deviceId}

                >

                  {camera.label}

                </option>

              ))}

            </select>

            {cameraNeedsRecovery && (

              <p className="text-xs text-yellow-400">

                Select an available camera and apply settings.

              </p>

            )}

          </div>

          {/* MICROPHONE SETTINGS */}

          <div className="space-y-2">

            <div className="flex items-center justify-between">

              <label

                htmlFor="microphone-device"

                className="font-medium text-slate-200"

              >

                🎙️ Microphone

              </label>

              <span

                className={`text-xs ${STATUS_COLORS[microphoneStatus]}`}

              >

                ● {STATUS_LABELS[microphoneStatus]}

              </span>

            </div>

            <select

              id="microphone-device"

              value={selectedMicrophone}

              disabled={busy || loading}

              onChange={(event) => {

                selectMicrophone(event.target.value);

                setFeedback("");

              }}

              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-indigo-500 disabled:opacity-50"

            >

              {microphones.length === 0 && (

                <option value="">

                  No microphone detected

                </option>

              )}

              {microphones.map((microphone, index) => (

                <option

                  key={`${microphone.deviceId}-${index}`}

                  value={microphone.deviceId}

                >

                  {microphone.label}

                </option>

              ))}

            </select>

            {microphoneNeedsRecovery && (

              <p className="text-xs text-yellow-400">

                Select an available microphone and apply settings.

              </p>

            )}

          </div>

          {/* CALL REQUIREMENT */}

          {!localStream && (

            <div className="bg-indigo-500/10 text-indigo-300 rounded-lg p-3 text-sm">

              Start the video call before switching media devices.

            </div>

          )}

          {/* FEEDBACK */}

          {feedback && (

            <div

              role="status"

              className={`rounded-lg p-3 text-sm ${

                success

                  ? "bg-green-500/10 text-green-400"

                  : "bg-red-500/10 text-red-400"

              }`}

            >

              {feedback}

            </div>

          )}

          {/* ACTION BUTTONS */}

          <div className="flex flex-wrap gap-3">

            <button

              type="button"

              disabled={loading || busy}

              onClick={() => void refreshDevices()}

              className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl px-4 py-3 text-sm font-medium disabled:opacity-50"

            >

              {loading

                ? "Detecting Devices..."

                : "↻ Refresh Devices"}

            </button>

            <button

              type="button"

              disabled={

                !localStream ||

                busy ||

                loading ||

                (!selectedCamera && !selectedMicrophone)

              }

              onClick={() => void applySettings()}

              className="flex-1 bg-indigo-600 hover:bg-indigo-700 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"

            >

              {busy

                ? "Applying Settings..."

                : "Apply Settings"}

            </button>

          </div>

        </div>

      )}

    </section>

  );

}