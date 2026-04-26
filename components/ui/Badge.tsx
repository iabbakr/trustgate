import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

type BadgeProps = {
  type: "verified" | "unverified" | "trusted" | "flagged" | "banned" | "pending";
  size?: "sm" | "md";
};

export function Badge({ type, size = "md" }: BadgeProps) {
  const colors = useColors();
  const config = {
    verified: { label: "Verified", bg: colors.success, icon: "check-circle" as const, color: "#fff" },
    trusted: { label: "Trusted", bg: colors.gold, icon: "star" as const, color: "#fff" },
    unverified: { label: "Unverified", bg: colors.muted, icon: "alert-circle" as const, color: colors.mutedForeground },
    flagged: { label: "Flagged", bg: "#fef3c7", icon: "flag" as const, color: "#d97706" },
    banned: { label: "Banned", bg: colors.destructive, icon: "slash" as const, color: "#fff" },
    pending: { label: "Pending", bg: "#dbeafe", icon: "clock" as const, color: "#1e40af" },
  }[type];

  const isSmall = size === "sm";

  return (
    <View style={[styles.badge, { backgroundColor: config.bg, paddingHorizontal: isSmall ? 6 : 8, paddingVertical: isSmall ? 2 : 4 }]}>
      <Feather name={config.icon} size={isSmall ? 10 : 12} color={config.color} />
      <Text style={[styles.label, { color: config.color, fontSize: isSmall ? 10 : 12 }]}>{config.label}</Text>
    </View>
  );
}

type TrustScoreBadgeProps = {
  score: number;
};

export function TrustScoreBadge({ score }: TrustScoreBadgeProps) {
  const colors = useColors();
  const color = score >= 70 ? colors.success : score >= 40 ? colors.warning : colors.destructive;
  return (
    <View style={[styles.trustBadge, { backgroundColor: color + "22", borderColor: color }]}>
      <Text style={[styles.trustScore, { color }]}>{score}</Text>
      <Text style={[styles.trustLabel, { color }]}>Trust</Text>
    </View>
  );
}

type StarRatingProps = {
  rating: number;
  count?: number;
  size?: number;
};

export function StarRating({ rating, count, size = 14 }: StarRatingProps) {
  const colors = useColors();
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Feather
          key={i}
          name="star"
          size={size}
          color={i <= Math.round(rating) ? colors.gold : colors.border}
          style={{ marginRight: 1 }}
        />
      ))}
      {count !== undefined && (
        <Text style={[styles.ratingCount, { color: colors.mutedForeground, fontSize: size }]}>
          {" "}({count})
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    gap: 4,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
  },
  trustBadge: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 48,
  },
  trustScore: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  trustLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
  },
  stars: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingCount: {
    fontFamily: "Inter_400Regular",
  },
});
