import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DEFAULT_API_BASE_URL,
  DEFAULT_STATUS_SLUG,
  fetchWorkspaceStatus,
} from "@/services/pulseopsApi";
import type { Monitor, MonitorStatus } from "@/types/monitor";

function getStatusColors(status: MonitorStatus): {
  bg: string;
  border: string;
  text: string;
} {
  if (status === "UP") {
    return {
      bg: "rgba(16, 185, 129, 0.16)",
      border: "rgba(16, 185, 129, 0.45)",
      text: "#6ee7b7",
    };
  }
  if (status === "DOWN") {
    return {
      bg: "rgba(239, 68, 68, 0.16)",
      border: "rgba(239, 68, 68, 0.45)",
      text: "#fca5a5",
    };
  }
  return {
    bg: "rgba(148, 163, 184, 0.14)",
    border: "rgba(148, 163, 184, 0.35)",
    text: "#cbd5e1",
  };
}

export default function MonitorsListScreen() {
  const router = useRouter();

  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_BASE_URL);
  const [slug, setSlug] = useState<string>(DEFAULT_STATUS_SLUG);
  const [draftApiUrl, setDraftApiUrl] = useState<string>(DEFAULT_API_BASE_URL);
  const [draftSlug, setDraftSlug] = useState<string>(DEFAULT_STATUS_SLUG);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  const [workspaceName, setWorkspaceName] = useState<string>("PulseOps");
  const [overallStatus, setOverallStatus] = useState<
    "OPERATIONAL" | "DEGRADED"
  >("OPERATIONAL");
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMonitors = useCallback(
    async (isPullRefresh: boolean) => {
      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const result = await fetchWorkspaceStatus(apiUrl, slug);
        setWorkspaceName(result.workspaceName);
        setOverallStatus(result.overallStatus);
        setMonitors(result.monitors);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load monitors from PulseOps.";
        setErrorMessage(message);
        setMonitors([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [apiUrl, slug]
  );

  useEffect(() => {
    let cancelled = false;
    fetchWorkspaceStatus(apiUrl, slug)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setWorkspaceName(result.workspaceName);
        setOverallStatus(result.overallStatus);
        setMonitors(result.monitors);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        const message =
          error instanceof Error
            ? error.message
            : "Unable to load monitors from PulseOps.";
        setErrorMessage(message);
        setMonitors([]);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiUrl, slug]);

  function handleApplyConfig() {
    setLoading(true);
    setErrorMessage(null);
    setApiUrl(draftApiUrl.trim() || DEFAULT_API_BASE_URL);
    setSlug(draftSlug.trim() || DEFAULT_STATUS_SLUG);
    setShowConfig(false);
  }

  function renderMonitorItem({ item }: { item: Monitor }) {
    const colors = getStatusColors(item.status);
    const openIncidents = item.incidents.filter(
      (inc) => inc.status === "OPEN"
    ).length;

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/monitor/[id]",
            params: {
              id: item.id,
              apiUrl,
              slug,
            },
          })
        }
        style={({ pressed }) => [
          styles.card,
          pressed ? styles.cardPressed : undefined,
        ]}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.cardTitleGroup}>
            <Text style={styles.monitorName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.monitorUrl} numberOfLines={1}>
              {item.url}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.bg,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: colors.text }]}>
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.cardBottomRow}>
          <Text style={styles.metaText}>
            Latency:{" "}
            <Text style={styles.metaHighlight}>
              {item.lastLatencyMs !== null ? `${item.lastLatencyMs} ms` : "--"}
            </Text>
          </Text>
          <Text style={styles.metaText}>
            {openIncidents > 0
              ? `${openIncidents} open incident${openIncidents > 1 ? "s" : ""}`
              : `Every ${item.intervalMinutes}m`}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <View style={styles.headerPanel}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitles}>
            <Text style={styles.workspaceTitle} numberOfLines={1}>
              {workspaceName}
            </Text>
            <Text
              style={[
                styles.overallText,
                overallStatus === "DEGRADED"
                  ? styles.overallDegraded
                  : styles.overallOk,
              ]}
            >
              {overallStatus === "DEGRADED"
                ? "Partial Outage Detected"
                : "All Systems Operational"}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setShowConfig((prev) => !prev)}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed ? styles.btnPressed : undefined,
              ]}
            >
              <Text style={styles.secondaryBtnText}>
                {showConfig ? "Close" : "Source"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/check")}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed ? styles.btnPressed : undefined,
              ]}
            >
              <Text style={styles.primaryBtnText}>Quick Check</Text>
            </Pressable>
          </View>
        </View>

        {showConfig && (
          <View style={styles.configBox}>
            <Text style={styles.configLabel}>PulseOps Backend URL</Text>
            <TextInput
              value={draftApiUrl}
              onChangeText={setDraftApiUrl}
              placeholder="http://localhost:3000"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Text style={styles.configLabel}>Status Slug</Text>
            <TextInput
              value={draftSlug}
              onChangeText={setDraftSlug}
              placeholder="pavankumarbandikallu2001"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Pressable
              onPress={handleApplyConfig}
              style={({ pressed }) => [
                styles.saveConfigBtn,
                pressed ? styles.btnPressed : undefined,
              ]}
            >
              <Text style={styles.saveConfigBtnText}>Apply &amp; Reload</Text>
            </Pressable>
          </View>
        )}
      </View>

      {errorMessage && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorTitle}>Unable to reach PulseOps API</Text>
          <Text style={styles.errorBody}>{errorMessage}</Text>
          <Pressable
            onPress={() => void loadMonitors(false)}
            style={styles.retryBtn}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.stateText}>Loading monitors...</Text>
        </View>
      ) : (
        <FlatList
          data={monitors}
          keyExtractor={(item) => item.id}
          renderItem={renderMonitorItem}
          contentContainerStyle={
            monitors.length === 0 ? styles.emptyListContainer : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadMonitors(true)}
              tintColor="#10b981"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No monitors found</Text>
              <Text style={styles.emptySubtitle}>
                Pull down to refresh, check your status slug in Source, or run a
                Quick Health Check on any URL.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#020617",
  },
  headerPanel: {
    backgroundColor: "#0f172a",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTitles: {
    flex: 1,
    gap: 2,
  },
  workspaceTitle: {
    color: "#f8fafc",
    fontSize: 17,
    fontWeight: "700",
  },
  overallText: {
    fontSize: 12,
    fontWeight: "600",
  },
  overallOk: {
    color: "#34d399",
  },
  overallDegraded: {
    color: "#f87171",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryBtn: {
    backgroundColor: "#10b981",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primaryBtnText: {
    color: "#020617",
    fontSize: 12,
    fontWeight: "700",
  },
  secondaryBtn: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  secondaryBtnText: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
  btnPressed: {
    opacity: 0.75,
  },
  configBox: {
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  configLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: "#f8fafc",
    fontSize: 13,
  },
  saveConfigBtn: {
    marginTop: 4,
    backgroundColor: "#e2e8f0",
    borderRadius: 8,
    paddingVertical: 9,
    alignItems: "center",
  },
  saveConfigBtnText: {
    color: "#0f172a",
    fontSize: 13,
    fontWeight: "700",
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.35)",
    gap: 4,
  },
  errorTitle: {
    color: "#fca5a5",
    fontSize: 13,
    fontWeight: "700",
  },
  errorBody: {
    color: "#fecaca",
    fontSize: 12,
    lineHeight: 17,
  },
  retryBtn: {
    alignSelf: "flex-start",
    marginTop: 6,
    backgroundColor: "#ef4444",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  stateText: {
    color: "#94a3b8",
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  emptyListContainer: {
    flexGrow: 1,
    padding: 16,
    justifyContent: "center",
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  cardPressed: {
    borderColor: "#10b981",
    backgroundColor: "#111c33",
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitleGroup: {
    flex: 1,
    gap: 2,
  },
  monitorName: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  monitorUrl: {
    color: "#94a3b8",
    fontSize: 12,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    paddingTop: 9,
  },
  metaText: {
    color: "#64748b",
    fontSize: 12,
  },
  metaHighlight: {
    color: "#38bdf8",
    fontWeight: "700",
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#334155",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  emptySubtitle: {
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
});
