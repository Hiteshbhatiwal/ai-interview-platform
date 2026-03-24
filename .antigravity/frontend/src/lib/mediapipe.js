import { FilesetResolver, FaceLandmarker, HandLandmarker } from '@mediapipe/tasks-vision';

let faceLandmarker = null;
let handLandmarker = null;

export const initializeMediaPipe = async () => {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );
  
  faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "GPU"
    },
    outputFaceBlendshapes: true,
    runningMode: "VIDEO",
    numFaces: 1
  });

  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 2
  });
  
  return { faceLandmarker, handLandmarker };
};

export const extractLandmarks = (videoElement, timestamp) => {
  if (!faceLandmarker || !handLandmarker) return null;
  
  const faceResult = faceLandmarker.detectForVideo(videoElement, timestamp);
  const handResult = handLandmarker.detectForVideo(videoElement, timestamp);
  
  return {
    face: faceResult.faceLandmarks[0] || [], // 468 points
    hands: handResult.landmarks[0] || []    // 21 points
  };
};
