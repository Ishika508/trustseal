import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Returns Tailwind color class for a score 0-100 */
export function scoreColor(score: number): string {
  if (score >= 75) return "text-brand-500";
  if (score >= 50) return "text-warn-500";
  return "text-danger-500";
}

/** Returns bg color class for a score */
export function scoreBg(score: number): string {
  if (score >= 75) return "bg-brand-500";
  if (score >= 50) return "bg-warn-500";
  return "bg-danger-500";
}

/** Returns label text for a score */
export function scoreLabel(score: number): string {
  if (score >= 80) return "Excellent";
  if (score >= 65) return "Good";
  if (score >= 50) return "Fair";
  if (score >= 35) return "Poor";
  return "Critical";
}

/** Format a date string nicely */
export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/** Convert File to base64 data URL */
export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Capture image from a video element */
export function captureFrameFromVideo(video: HTMLVideoElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return reject(new Error("No canvas context"));
    ctx.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas toBlob failed"));
    }, "image/jpeg", 0.92);
  });
}

/** Nutrition grade color */
export function nutritionGradeColor(grade?: string): string {
  switch (grade?.toUpperCase()) {
    case "A": return "bg-brand-500 text-white";
    case "B": return "bg-green-400 text-white";
    case "C": return "bg-warn-500 text-white";
    case "D": return "bg-orange-500 text-white";
    case "E": return "bg-danger-500 text-white";
    default: return "bg-gray-400 text-white";
  }
}
