/**
 * TrustSeal API Client
 * Wraps all backend API calls with type safety.
 */
import axios from "axios";
import type { HealthProfile, ScanResult, ScanRecord, FreshnessResult } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000,
});

// Attach auth token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("ts_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// --- Auth ---
export async function guestLogin(deviceId?: string) {
  const { data } = await api.post("/api/auth/guest", {
    device_id: deviceId || getOrCreateDeviceId(),
  });
  if (data.access_token) {
    localStorage.setItem("ts_token", data.access_token);
    localStorage.setItem("ts_user_id", String(data.user_id));
  }
  return data;
}

export async function register(email: string, password: string) {
  const { data } = await api.post("/api/auth/register", { email, password });
  if (data.access_token) {
    localStorage.setItem("ts_token", data.access_token);
  }
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post("/api/auth/login", { email, password });
  if (data.access_token) {
    localStorage.setItem("ts_token", data.access_token);
  }
  return data;
}

export function logout() {
  localStorage.removeItem("ts_token");
  localStorage.removeItem("ts_user_id");
}

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem("ts_token");
}

// --- Health Profile ---
export async function saveHealthProfile(profile: HealthProfile) {
  const { data } = await api.post("/api/health-profile", profile);
  return data;
}

export async function getHealthProfile() {
  const { data } = await api.get("/api/health-profile");
  return data;
}

// --- Scanning ---
export async function scanFull(formData: FormData): Promise<ScanResult> {
  const { data } = await api.post("/api/scan/full", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function scanBarcode(imageFile: File) {
  const form = new FormData();
  form.append("image", imageFile);
  const { data } = await api.post("/api/scan/barcode", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function scanOCR(imageFile: File) {
  const form = new FormData();
  form.append("image", imageFile);
  const { data } = await api.post("/api/scan/ocr", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// --- Freshness ---
export async function analyzeFreshness(
  imageFile: File,
  produceType: string
): Promise<FreshnessResult> {
  const form = new FormData();
  form.append("image", imageFile);
  form.append("produce_type", produceType);
  const { data } = await api.post("/api/freshness/analyze", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// --- History ---
export async function getHistory(page = 1, limit = 20) {
  const { data } = await api.get("/api/history", { params: { page, limit } });
  return data;
}

export async function getHistoryStats() {
  const { data } = await api.get("/api/history/stats");
  return data;
}

export async function getScanDetail(id: number) {
  const { data } = await api.get(`/api/history/${id}`);
  return data;
}

export async function deleteScan(id: number) {
  const { data } = await api.delete(`/api/history/${id}`);
  return data;
}

// --- Helpers ---
function getOrCreateDeviceId(): string {
  const key = "ts_device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export default api;
