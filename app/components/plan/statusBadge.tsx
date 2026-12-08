import React from "react";
import { Badge } from "@mantine/core";
import type { IndicatorStatus } from "~/interfaces";

/** A value in green or orange; gray when there is nothing to compare it with. */
export function StatusBadge({ status, children }: { status: IndicatorStatus; children: React.ReactNode }) {
  const color = status === "orange" ? "orange" : status === "ok" ? "green" : "gray";
  return (
    <Badge color={color} variant="light" size="lg" radius="sm" style={{ textTransform: "none" }}>
      {children}
    </Badge>
  );
}
