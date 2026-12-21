import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { runQuickHealthCheck } from "@/services/pulseopsApi";
import type { QuickCheckResult } from "@/types/monitor";

const PRESET_URLS = [
  "https://api.github.com",
  "https://example.com",
  "http://localhost:3000/api/status/pavankumarbandikallu2001",
];

export default function QuickHealthCheckScreen() {
  const [urlInput, setUrlInput] = useState<string>("https://api.github.com");
  const [checking, setChecking] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<QuickCheckResult | null>(null);

  async function handlePingNow() {
    setValidationError(null);
    setChecking(true);

    try {
      const outcome = await runQuickHealthCheck(urlInput);
      setResult(outcome);
    } catch (error) {
      setResult(null);
      setValidationError(
        error instanceof Error ? error.message : "Invalid URL entered."
      );
    } finally {
      setChecking(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Live Endpoint Ping</Text>
          <Text style={styles.subtitle}>
            Measure round-trip latency and HTTP status directly from your
            device.
          </Text>

          <Text style={styles.label}>Target URL</Text>
          <TextInput
            value={urlInput}
            onChangeText={(text) => {
              setUrlInput(text);
              setValidationError(null);
            }}
            placeholder="https://api.example.com/health"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />

          <View style={styles.presetsRow}>
            {PRESET_URLS.map((preset) => (
              <Pressable
                key={preset}
                onPress={() => {
                  setUrlInput(preset);
                  setValidationError(null);
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetText} numberOfLines={1}>
                  {preset.replace(/^https?:\/\//, "").split("/")[0]}
                </Text>
              </Pressable>
            ))}
          </View>

          {validationError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{validationError}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => void handlePingNow()}
            disabled={checking}
            style={({ pressed }) => [
              styles.pingBtn,
              checking || pressed ? styles.pingBtnDimmed : undefined,
            ]}
          >
            {checking ? (
              <ActivityIndicator size="small" color="#020617" />
            ) : (
              <Text style={styles.pingBtnText}>Ping Now</Text>
            )}
          </Pressable>
        </View>

        {result ? (
          <View
            style={[
              styles.resultCard,
              result.ok ? styles.resultOk : styles.resultFail,
            ]}
          >
            <View style={styles.resultHeader}>
              <Text
                style={[
                  styles.resultStatus,
                  result.ok ? styles.statusUpText : styles.statusDownText,
                ]}
              >
                {result.ok ? "REACHABLE (UP)" : "FAILED / DOWN"}
              </Text>
              <Text style={styles.latencyBadge}>{result.latencyMs} ms</Text>
            </View>

            <Text style={styles.resultUrl} numberOfLines={2}>
              {result.url}
            </Text>

            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>HTTP Status</Text>
                <Text style={styles.metricValue}>
                  {result.statusCode !== null
                    ? `${result.statusCode} ${result.statusText}`
                    : result.statusText}
                </Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Round-Trip</Text>
                <Text style={styles.metricValue}>{result.latencyMs} ms</Text>
              </View>
            </View>

            {result.errorMessage ? (
              <Text style={styles.resultError}>{result.errorMessage}</Text>
            ) : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#020617",
  },
  container: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  title: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },
  input: {
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: "#f8fafc",
    fontSize: 14,
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    backgroundColor: "#1e293b",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  presetText: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "600",
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.4)",
    borderRadius: 8,
    padding: 10,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    fontWeight: "600",
  },
  pingBtn: {
    marginTop: 4,
    backgroundColor: "#10b981",
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  pingBtnDimmed: {
    opacity: 0.75,
  },
  pingBtnText: {
    color: "#020617",
    fontSize: 15,
    fontWeight: "800",
  },
  resultCard: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  resultOk: {
    borderColor: "rgba(16, 185, 129, 0.45)",
  },
  resultFail: {
    borderColor: "rgba(239, 68, 68, 0.45)",
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultStatus: {
    fontSize: 13,
    fontWeight: "800",
  },
  statusUpText: {
    color: "#34d399",
  },
  statusDownText: {
    color: "#f87171",
  },
  latencyBadge: {
    color: "#38bdf8",
    fontSize: 14,
    fontWeight: "800",
  },
  resultUrl: {
    color: "#cbd5e1",
    fontSize: 12,
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    paddingTop: 10,
  },
  metricBox: {
    flex: 1,
    gap: 2,
  },
  metricLabel: {
    color: "#64748b",
    fontSize: 11,
  },
  metricValue: {
    color: "#f8fafc",
    fontSize: 14,
    fontWeight: "700",
  },
  resultError: {
    color: "#fca5a5",
    fontSize: 12,
    lineHeight: 17,
  },
});
