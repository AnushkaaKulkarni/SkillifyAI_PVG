// Complete TypeScript override for face-api.js to prevent conflicts
declare module 'face-api.js' {
  // Export everything as any to avoid TypeScript conflicts
  const faceapi: any;
  
  // Core detection methods
  export function detectSingleFace(input: any, options?: any): any;
  export function detectAllFaces(input: any, options?: any): any;
  export function detectFaceLandmarks(input: any, options?: any): any;
  export function detectFaceExpressions(input: any, options?: any): any;
  export function detectAgeAndGender(input: any, options?: any): any;
  export function computeFaceDescriptor(input: any, options?: any): any;
  
  // Core classes and utilities
  export const nets: any;
  export const FaceMatcher: any;
  export const FaceLandmark68Net: any;
  export const FaceRecognitionNet: any;
  export const FaceExpressionNet: any;
  export const AgeGenderNet: any;
  export const TinyFaceDetector: any;
  export const Mtcnn: any;
  export const SsdMobilenetv1: any;
  export const createCanvasFromMedia: any;
  export const createCanvas: any;
  export const drawDetection: any;
  export const drawLandmarks: any;
  export const drawFaceExpressions: any;
  export const euclideanDistance: any;
  export const round: any;
  export const env: any;
  export const utils: any;
  export const tf: any;
  
  // Model loading functions
  export function loadFaceLandmarkModel(url?: string): Promise<any>;
  export function loadFaceRecognitionModel(url?: string): Promise<any>;
  export function loadFaceExpressionModel(url?: string): Promise<any>;
  export function loadAgeGenderModel(url?: string): Promise<any>;
  export function loadTinyFaceDetectorModel(url?: string): Promise<any>;
  export function loadMtcnnModel(url?: string): Promise<any>;
  export function loadSsdMobilenetv1Model(url?: string): Promise<any>;
  
  // Utility functions
  export function fetchImage(uri: string): Promise<any>;
  export function fetchJson(uri: string): Promise<any>;
  export function imageTensorToCanvas(imgTensor: any, canvas?: any): any;
  export function normalize(input: any): any;
  
  // Default export
  export default faceapi;
}

// Also declare the global faceapi namespace
declare global {
  namespace faceapi {
    const detectSingleFace: any;
    const detectAllFaces: any;
    const detectFaceLandmarks: any;
    const detectFaceExpressions: any;
    const detectAgeAndGender: any;
    const computeFaceDescriptor: any;
    const nets: any;
    const FaceMatcher: any;
    const createCanvasFromMedia: any;
    const drawDetection: any;
    const drawLandmarks: any;
    const drawFaceExpressions: any;
    const euclideanDistance: any;
    const round: any;
    const env: any;
    const utils: any;
    const tf: any;
  }
  
  var faceapi: any;
}

// Export for module usage
export {};
