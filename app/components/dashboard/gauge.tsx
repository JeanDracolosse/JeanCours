import React from "react";
import { Box } from "@mantine/core";
import { type Alert, alertDef, type AlertThresholds, formatAlertValue, gaugeMarks } from "~/utils/alerts";
import { formatHoursMinutes, formatMeters } from "~/utils/formatters";
import { levelColor } from "./ui";

const SIZES = {
  sm: { value: 16, valueRow: 22, bar: 6, marker: 14 },
  md: { value: 24, valueRow: 30, bar: 10, marker: 18 },
  lg: { value: 28, valueRow: 34, bar: 10, marker: 18 },
};

const percent = (ratio: number) => `${(ratio * 100).toFixed(1)}%`;

/**
 * One alert as a horizontal bar: gray, orange then red zones (danger always on the right), a cursor at the value, the
 * value above it and each threshold under the bar where its zone starts. Peaks show their amount above the cursor and
 * their % under it.
 */
export function Gauge({
  alert,
  thresholds,
  size = "sm",
}: {
  alert: Alert;
  thresholds: AlertThresholds;
  size?: keyof typeof SIZES;
}) {
  const def = alertDef(alert.id);
  const { orange, red } = gaugeMarks(alert.id, thresholds);
  const position = (value: number) => Math.min(1, Math.max(0, (value - def.min) / (def.max - def.min)));
  const orangeAt = orange ? position(orange.at) : null;
  const redAt = red ? position(red.at) : null;
  const zoneEnd = redAt ?? 1;
  const dim = alert.asleep;
  const size_ = SIZES[size];
  const at = alert.value === null ? null : position(alert.value);
  const valueShift = at === null || at < 0.12 ? "translateX(0)" : at > 0.88 ? "translateX(-100%)" : "translateX(-50%)";
  const formatted = alert.value === null ? "—" : formatAlertValue(def.kind, alert.value);
  // Peaks: the amount above the cursor, the % under the bar.
  const amount =
    alert.amount === undefined
      ? null
      : alert.id === "dplus"
        ? formatMeters(alert.amount)
        : formatHoursMinutes(alert.amount);
  const above = amount ?? formatted;
  const below = amount !== null && at !== null ? formatted : null;
  // A threshold label next to the % under the bar would overlap it.
  const free = (mark: number) => below === null || Math.abs(mark - (at ?? 0)) > 0.14;

  return (
    <Box style={{ display: "flex", flexDirection: "column" }}>
      <Box pos="relative" h={size_.valueRow}>
        <Box
          component="span"
          pos="absolute"
          bottom={2}
          fz={size_.value}
          fw={700}
          c={dim ? "dimmed" : levelColor(alert.level)}
          style={{ left: percent(at ?? 0), transform: valueShift, lineHeight: 1, whiteSpace: "nowrap" }}
        >
          {above}
        </Box>
      </Box>
      <Box pos="relative" h={size_.marker}>
        <Box
          pos="absolute"
          left={0}
          right={0}
          h={size_.bar}
          bg="var(--jc-zone-gray)"
          style={{ top: (size_.marker - size_.bar) / 2, borderRadius: size_.bar / 2, overflow: "hidden" }}
        >
          {orangeAt !== null && (
            <Zone from={orangeAt} to={zoneEnd} color={dim ? "var(--jc-zone-gray)" : "var(--jc-zone-orange)"} />
          )}
          {redAt !== null && <Zone from={redAt} to={1} color={dim ? "var(--jc-zone-gray)" : "var(--jc-zone-red)"} />}
        </Box>
        {at !== null && (
          <Box
            pos="absolute"
            top={0}
            w={4}
            h={size_.marker}
            bg="var(--jc-mark)"
            style={{
              left: percent(at),
              marginLeft: -2,
              borderRadius: 2,
              boxShadow: "0 0 0 2px var(--mantine-color-body)",
            }}
          />
        )}
      </Box>
      <Box pos="relative" h={16} fz={12} fw={700} style={{ lineHeight: "16px" }}>
        {orange && orangeAt !== null && free(orangeAt) && (
          <Mark at={orangeAt} label={orange.label} color="var(--jc-text-orange)" />
        )}
        {red && redAt !== null && free(redAt) && <Mark at={redAt} label={red.label} color="var(--jc-text-red)" />}
        {below !== null && (
          <Box
            component="span"
            pos="absolute"
            fz={size === "sm" ? 12 : 14}
            c={dim ? "dimmed" : levelColor(alert.level)}
            style={{ left: percent(at ?? 0), transform: valueShift, whiteSpace: "nowrap" }}
          >
            {below}
          </Box>
        )}
      </Box>
    </Box>
  );
}

function Zone({ from, to, color }: { from: number; to: number; color: string }) {
  return (
    <Box pos="absolute" top={0} bottom={0} bg={color} style={{ left: percent(from), width: percent(to - from) }} />
  );
}

function Mark({ at, label, color }: { at: number; label: string; color: string }) {
  return (
    <Box
      component="span"
      pos="absolute"
      c={color}
      style={{ left: percent(at), transform: "translateX(-50%)", whiteSpace: "nowrap" }}
    >
      {label}
    </Box>
  );
}
