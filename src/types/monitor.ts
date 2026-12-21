export type MonitorStatus = "UP" | "DOWN" | "PAUSED" | "PENDING" | string;

export interface PingLog {
  id: string;
  monitorId: string;
  statusCode: number | null;
  latencyMs: number;
  isUp: boolean;
  errorMessage: string | null;
  checkedAt: string;
}

export interface Incident {
  id: string;
  monitorId: string;
  monitorName?: string;
  monitorUrl?: string;
  status: string;
  statusCode: number | null;
  errorSummary: string;
  aiDiagnosis: string | null;
  alertSent: boolean;
  alertChannel: string | null;
  startedAt: string;
  resolvedAt: string | null;
}

export interface Monitor {
  id: string;
  name: string;
  url: string;
  intervalMinutes: number;
  isActive: boolean;
  status: MonitorStatus;
  consecutiveFailures: number;
  lastCheckedAt: string | null;
  lastLatencyMs: number | null;
  webhookUrl: string | null;
  createdAt: string;
  pingLogs: PingLog[];
  incidents: Incident[];
}

export interface StatusApiResponse {
  statusSlug: string;
  workspaceName: string;
  overallStatus: "OPERATIONAL" | "DEGRADED";
  monitors: Monitor[];
}

export interface QuickCheckResult {
  url: string;
  ok: boolean;
  statusCode: number | null;
  statusText: string;
  latencyMs: number;
  checkedAt: string;
  errorMessage: string | null;
}
