import Constants from "expo-constants";
import { Platform } from "react-native";
import type {
  Monitor,
  QuickCheckResult,
  StatusApiResponse,
} from "@/types/monitor";

function getExpoHostIp(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.manifest2?.extra?.expoGo?.debuggerHost ??
    null;
  if (!hostUri) {
    return null;
  }
  const host = hostUri.split(":")[0]?.trim();
  return host && host.length > 0 ? host : null;
}

export function resolveApiUrlForDevice(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (Platform.OS === "web") {
    return trimmed;
  }
  const hostIp = getExpoHostIp();
  if (!hostIp) {
    return trimmed;
  }
  return trimmed.replace(
    /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?/i,
    `$1${hostIp}$3`
  );
}

const RAW_ENV_API_URL =
  process.env.EXPO_PUBLIC_PULSEOPS_API_URL?.trim() || "http://localhost:3000";

export const DEFAULT_API_BASE_URL = resolveApiUrlForDevice(RAW_ENV_API_URL);

export const DEFAULT_STATUS_SLUG =
  process.env.EXPO_PUBLIC_STATUS_SLUG?.trim() || "pavankumarbandikallu2001";

const REQUEST_TIMEOUT_MS = 15000;
const QUICK_CHECK_TIMEOUT_MS = 8000;

function trimTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function validateHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      if (parsed.hostname !== "localhost") {
        return null;
      }
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function fetchWorkspaceStatus(
  baseUrl: string,
  statusSlug: string
): Promise<StatusApiResponse> {
  const cleanBase = trimTrailingSlash(resolveApiUrlForDevice(baseUrl));
  const cleanSlug = statusSlug.trim().toLowerCase();

  if (cleanSlug.length === 0) {
    throw new Error("Please enter a valid PulseOps status slug.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const endpoint = `${cleanBase}/api/status/${encodeURIComponent(cleanSlug)}`;

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    const data = (await response.json()) as Partial<StatusApiResponse> & {
      error?: string;
    };

    if (!response.ok) {
      throw new Error(
        data.error ?? `PulseOps API (${endpoint}) responded with HTTP ${response.status}.`
      );
    }

    if (!Array.isArray(data.monitors)) {
      throw new Error("Unexpected response shape from PulseOps status API.");
    }

    return {
      statusSlug: data.statusSlug ?? cleanSlug,
      workspaceName: data.workspaceName ?? cleanSlug,
      overallStatus:
        data.overallStatus === "DEGRADED" ? "DEGRADED" : "OPERATIONAL",
      monitors: data.monitors,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `Timed out after 15s connecting to ${endpoint}. Make sure PulseOps is running on port 3000.`
      );
    }
    const baseMsg =
      error instanceof Error
        ? error.message
        : "Failed to connect to PulseOps backend.";
    throw new Error(`${baseMsg} (${endpoint})`);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchMonitorById(
  baseUrl: string,
  statusSlug: string,
  monitorId: string
): Promise<Monitor | null> {
  const statusData = await fetchWorkspaceStatus(baseUrl, statusSlug);
  return statusData.monitors.find((m) => m.id === monitorId) ?? null;
}

export async function runQuickHealthCheck(
  rawUrl: string
): Promise<QuickCheckResult> {
  const validatedUrl = validateHttpUrl(rawUrl);
  if (!validatedUrl) {
    throw new Error("Enter a valid URL (for example, https://example.com).");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    QUICK_CHECK_TIMEOUT_MS
  );
  const startedAt = Date.now();

  try {
    const response = await fetch(validatedUrl, {
      method: "GET",
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Date.now() - startedAt);
    const isUp = response.status >= 200 && response.status < 400;

    return {
      url: validatedUrl,
      ok: isUp,
      statusCode: response.status,
      statusText: response.statusText || (isUp ? "OK" : "Error"),
      latencyMs,
      checkedAt: new Date().toISOString(),
      errorMessage: isUp ? null : `Endpoint returned HTTP ${response.status}`,
    };
  } catch (error) {
    const latencyMs = Math.max(1, Date.now() - startedAt);

    if (error instanceof Error && error.name === "AbortError") {
      return {
        url: validatedUrl,
        ok: false,
        statusCode: null,
        statusText: "Timeout",
        latencyMs,
        checkedAt: new Date().toISOString(),
        errorMessage: "Request timed out after 8000ms.",
      };
    }

    const baseMessage =
      error instanceof Error ? error.message : "Network request failed.";
    const webHint =
      Platform.OS === "web"
        ? " (Browser CORS may block third-party URLs; test in Expo Go on your phone or try a CORS-enabled API like https://api.github.com.)"
        : "";

    return {
      url: validatedUrl,
      ok: false,
      statusCode: null,
      statusText: "Network Error",
      latencyMs,
      checkedAt: new Date().toISOString(),
      errorMessage: `${baseMessage}${webHint}`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
