import React, { useEffect, useState } from "react";
import { Animated, Image, StyleSheet } from "react-native";

const LOGO = require("../assets/Image/LOGO.png");

type Props = {
  /** Logo size (square) */
  size?: number;
  /** Fade + scale in on mount (for the loading screen) */
  animate?: boolean;
  /** Tint color — the source art is black on transparent, so tint recolors it */
  color?: string;
};

/** The DJKL card-fan logo. */
export default function Logo({ size = 48, animate = true, color = "#FFFFFF" }: Props) {
  const [opacity] = useState(() => new Animated.Value(animate ? 0 : 1));
  const [scale] = useState(() => new Animated.Value(animate ? 0.85 : 1));

  useEffect(() => {
    if (!animate) return;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 7, tension: 60 }),
    ]).start();
  }, [animate, opacity, scale]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        opacity,
        transform: [{ scale }],
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={LOGO}
        style={[styles.image, { width: size, height: size, tintColor: color }]}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  image: { resizeMode: "contain" },
});
