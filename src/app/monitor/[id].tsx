import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DEFAULT_API_BASE_URL,
  DEFAULT_STATUS_SLUG,
  fetchMonitorById,
} from "@/services/pulseopsApi";
import type { Incident, Monitor, PingLog } from "@/types/monitor";

type DetailSectionItem =
  | { kind: "incident"; data: Incident }
  | { kind: "ping"; data: PingLog }
  | { kind: "empty"; message: string };

interface DetailSection {
  title: string;
  data: DetailSectionItem[];
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

export default function MonitorDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    apiUrl?: string;
    slug?: string;
  }>();

  const monitorId = typeof params.id === "string" ? params.id : "";
  const apiUrl =
    typeof params.apiUrl === "string" && params.apiUrl.trim().length > 0
      ? params.apiUrl
      : DEFAULT_API_BASE_URL;
  const slug =
    typeof params.slug === "string" && params.slug.trim().length > 0
      ? params.slug
      : DEFAULT_STATUS_SLUG;

  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(monitorId));
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    monitorId ? null : "Missing monitor ID."
  );

  const loadDetail = useCallback(
    async (isPullRefresh: boolean) => {
      if (!monitorId) {
        setErrorMessage("Missing monitor ID.");
        setLoading(false);
        return;
      }

      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const found = await fetchMonitorById(apiUrl, slug, monitorId);
        if (!found) {
          setErrorMessage("Monitor not found in this PulseOps workspace.");
          setMonitor(null);
        } else {
          setMonitor(found);
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Failed to load monitor details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, monitorId, slug]
  );

  useEffect(() => {
    let cancelled = false;
    if (!monitorId) {
      return undefined;
    }

    fetchMonitorById(apiUrl, slug, monitorId)
      .then((found) => {
        if (cancelled) {
          return;
        }
        if (!found) {
          setErrorMessage("Monitor not found in this PulseOps workspace.");
          setMonitor(null);
        } else {
          setErrorMessage(null);
          setMonitor(found);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Failed to load monitor details."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiUrl, monitorId, slug]);

  const sections = useMemo<DetailSection[]>(() => {
    if (!monitor) {
      return [];
    }

    const incidentItems: DetailSectionItem[] =
      monitor.incidents.length > 0
        ? monitor.incidents.map((inc) => ({
            kind: "incident",
            data: inc,
          }))
        : [
            {
              kind: "empty",
              message: "No incidents recorded. Service is operating cleanly.",
            },
          ];

    const recentPings = monitor.pingLogs.slice().reverse();
    const pingItems: DetailSectionItem[] =
      recentPings.length > 0
        ? recentPings.map((ping) => ({
            kind: "ping",
            data: ping,
          }))
        : [
            {
              kind: "empty",
              message: "No ping logs recorded yet for this monitor.",
            },
          ];

    return [
      { title: "Incidents & Gemini AI Diagnosis", data: incidentItems },
      { title: "Recent Ping Logs", data: pingItems },
    ];
  }, [monitor]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.stateText}>Loading monitor telemetry...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (errorMessage || !monitor) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <View style={styles.centerState}>
          <Text style={styles.errorText}>
            {errorMessage ?? "Monitor unavailable."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const isUp = monitor.status === "UP";

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => {
          if (item.kind === "incident") {
            return `inc-${item.data.id}`;
          }
          if (item.kind === "ping") {
            return `ping-${item.data.id}`;
          }
          return `empty-${index}`;
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadDetail(true)}
            tintColor="#10b981"
          />
        }
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <View style={styles.summaryTitleBlock}>
                <Text style={styles.monitorTitle}>{monitor.name}</Text>
                <Text style={styles.monitorUrl}>{monitor.url}</Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  isUp ? styles.pillUp : styles.pillDown,
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    isUp ? styles.pillTextUp : styles.pillTextDown,
                  ]}
                >
                  {monitor.status}
                </Text>
              </View>
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Latest Latency</Text>
                <Text style={styles.metricValue}>
                  {monitor.lastLatencyMs !== null
                    ? `${monitor.lastLatencyMs} ms`
                    : "--"}
                </Text>
              </View>
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Check Interval</Text>
                <Text style={styles.metricValue}>
                  Every {monitor.intervalMinutes}m
                </Text>
              </View>
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Recent Checks</Text>
                <Text style={styles.metricValue}>
                  {monitor.pingLogs.length}
                </Text>
              </View>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          if (item.kind === "empty") {
            return (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyCardText}>{item.message}</Text>
              </View>
            );
          }

          if (item.kind === "incident") {
            const inc = item.data;
            const isOpen = inc.status === "OPEN";
            return (
              <View style={styles.incidentCard}>
                <View style={styles.incidentHeader}>
                  <Text
                    style={[
                      styles.incidentStatus,
                      isOpen ? styles.incidentOpen : styles.incidentResolved,
                    ]}
                  >
                    {inc.status}
                  </Text>
                  <Text style={styles.incidentTime}>
                    {formatTimestamp(inc.startedAt)}
                  </Text>
                </View>

                <Text style={styles.incidentSummary}>
                  {inc.statusCode !== null ? `HTTP ${inc.statusCode} · ` : ""}
                  {inc.errorSummary}
                </Text>

                {inc.aiDiagnosis ? (
                  <View style={styles.aiBox}>
                    <Text style={styles.aiLabel}>Gemini AI Diagnosis</Text>
                    <Text style={styles.aiText}>{inc.aiDiagnosis}</Text>
                  </View>
                ) : null}

                {inc.resolvedAt ? (
                  <Text style={styles.resolvedText}>
                    Resolved: {formatTimestamp(inc.resolvedAt)}
                  </Text>
                ) : null}
              </View>
            );
          }

          const ping = item.data;
          return (
            <View style={styles.pingRow}>
              <View style={styles.pingLeft}>
                <View
                  style={[
                    styles.pingDot,
                    ping.isUp ? styles.dotUp : styles.dotDown,
                  ]}
                />
                <View>
                  <Text style={styles.pingCode}>
                    {ping.statusCode !== null
                      ? `HTTP ${ping.statusCode}`
                      : "Network / Timeout"}
                  </Text>
                  <Text style={styles.pingTime}>
                    {formatTimestamp(ping.checkedAt)}
                  </Text>
                  {ping.errorMessage ? (
                    <Text style={styles.pingError}>{ping.errorMessage}</Text>
                  ) : null}
                </View>
              </View>
              <Text style={styles.pingLatency}>{ping.latencyMs} ms</Text>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#020617",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  stateText: {
    color: "#94a3b8",
    fontSize: 14,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 14,
    textAlign: "center",
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  summaryCard: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 16,
    gap: 14,
    marginBottom: 8,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  summaryTitleBlock: {
    flex: 1,
    gap: 3,
  },
  monitorTitle: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
  },
  monitorUrl: {
    color: "#94a3b8",
    fontSize: 12,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillUp: {
    backgroundColor: "rgba(16, 185, 129, 0.16)",
    borderColor: "rgba(16, 185, 129, 0.45)",
  },
  pillDown: {
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    borderColor: "rgba(239, 68, 68, 0.45)",
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  pillTextUp: {
    color: "#6ee7b7",
  },
  pillTextDown: {
    color: "#fca5a5",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    paddingTop: 12,
  },
  metricCell: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 11,
  },
  metricValue: {
    color: "#e2e8f0",
    fontSize: 14,
    fontWeight: "700",
  },
  sectionHeader: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyCard: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  emptyCardText: {
    color: "#94a3b8",
    fontSize: 13,
  },
  incidentCard: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  incidentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  incidentStatus: {
    fontSize: 11,
    fontWeight: "800",
  },
  incidentOpen: {
    color: "#f87171",
  },
  incidentResolved: {
    color: "#34d399",
  },
  incidentTime: {
    color: "#64748b",
    fontSize: 11,
  },
  incidentSummary: {
    color: "#f1f5f9",
    fontSize: 13,
    fontWeight: "600",
  },
  aiBox: {
    backgroundColor: "rgba(139, 92, 246, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.35)",
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  aiLabel: {
    color: "#c4b5fd",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  aiText: {
    color: "#ede9fe",
    fontSize: 13,
    lineHeight: 19,
  },
  resolvedText: {
    color: "#34d399",
    fontSize: 11,
  },
  pingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 8,
    gap: 10,
  },
  pingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  pingDot: {
    width: 9,
    height: 9,
    borderRadius: 999,
  },
  dotUp: {
    backgroundColor: "#10b981",
  },
  dotDown: {
    backgroundColor: "#ef4444",
  },
  pingCode: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "700",
  },
  pingTime: {
    color: "#64748b",
    fontSize: 11,
  },
  pingError: {
    color: "#fca5a5",
    fontSize: 11,
    marginTop: 2,
  },
  pingLatency: {
    color: "#38bdf8",
    fontSize: 13,
    fontWeight: "700",
  },
});
