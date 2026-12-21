// ================= WEBRTC CONFIGURATION =================

export const WEBRTC_CONFIG: RTCConfiguration = {

  iceServers: [

    {
      urls: "stun:stun.l.google.com:19302",
    },

    {
      urls: "stun:stun1.l.google.com:19302",
    },

    {
      urls: "stun:stun2.l.google.com:19302",
    },

  ],

  iceCandidatePoolSize: 10,

  iceTransportPolicy: "all",

  bundlePolicy: "max-bundle",

};

// ================= MEDIA CONFIGURATION =================

export const MEDIA_CONSTRAINTS: MediaStreamConstraints = {

  video: {

    width: {
      ideal: 640,
    },

    height: {
      ideal: 480,
    },

    frameRate: {
      ideal: 24,
      max: 30,
    },

    facingMode: "user",

  },

  audio: {

    echoCancellation: true,

    noiseSuppression: true,

    autoGainControl: true,

  },

};