// Finds a way to read QR codes from the camera preview in the current browser.

/** The QR text in the current video frame, or null when there is none. */
export type DecodeFrame = (video: HTMLVideoElement) => Promise<string | null>;

interface DetectorClass {
  new (options: { formats: string[] }): { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
  getSupportedFormats(): Promise<string[]>;
}

/** The browser's own reader: Chrome on Android and Mac, Edge on Mac. Safari, Firefox and every iPhone browser have none. */
async function nativeDecoder(): Promise<DecodeFrame | null> {
  const Detector = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  try {
    if (!Detector || !(await Detector.getSupportedFormats()).includes("qr_code")) return null;
    const detector = new Detector({ formats: ["qr_code"] });
    return async (video) => (await detector.detect(video))[0]?.rawValue || null;
  } catch {
    return null;
  }
}

/** Frames are shrunk to this before jsQR reads them: enough for a ticket QR, fast enough on older phones. */
const MAX_SIDE = 640;

/** jsQR reads the pixels in plain JavaScript, so it works in every browser that can show the camera. */
async function scriptDecoder(): Promise<DecodeFrame | null> {
  try {
    const { default: jsQR } = await import("jsqr");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    return async (video) => {
      // The preview shows the middle square of the camera picture, so that is what gets read.
      const side = Math.min(video.videoWidth, video.videoHeight);
      if (!side) return null;
      const size = Math.min(side, MAX_SIDE);
      if (canvas.width !== size) canvas.width = canvas.height = size;
      context.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, size, size);
      return jsQR(context.getImageData(0, 0, size, size).data, size, size, { inversionAttempts: "dontInvert" })?.data || null;
    };
  } catch {
    return null;
  }
}

export const loadQrDecoder = async (): Promise<DecodeFrame | null> => (await nativeDecoder()) ?? (await scriptDecoder());
