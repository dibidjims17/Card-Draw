import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAudioPlayer } from "expo-audio";
import { Shuffle, Eye, ChevronRight, RotateCcw, Layers, Volume2, VolumeX } from "lucide-react-native";
import { CARDS, CARD_BACK, type GameCard } from "./src/deck";
import Logo from "./src/Logo";

const { width } = Dimensions.get("window");
const CARD_W = Math.min(width * 0.72, 300);
const CARD_H = CARD_W * 1.394; // matches 736x1024 card art
const STATUS_H = StatusBar.currentHeight ?? 0; // keep clear of the status bar / notification shade

type Phase = "hidden" | "revealed";

function shuffleDeck(deck: GameCard[]): GameCard[] {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function App() {
  const [deck, setDeck] = useState<GameCard[]>(() => shuffleDeck(CARDS));
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("hidden");
  const [shuffling, setShuffling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [muted, setMuted] = useState(false);

  // Shuffle sound
  const shuffleSound = useAudioPlayer(require("./assets/shuffle-cards-sound.mp3"));
  const holdRef = useRef(false);

  // Splash / loading
  const [splashDone, setSplashDone] = useState(false);
  const splashOpacity = useRef(new Animated.Value(1)).current;

  // Top-card flip + deal
  const flip = useRef(new Animated.Value(0)).current;
  const deal = useRef(new Animated.Value(1)).current;

  // Per-card animation slots for the shuffle (one per deck entry)
  const cardAnims = useRef(
    CARDS.map(() => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      rot: new Animated.Value(0),
    }))
  ).current;

  const card = deck[index];

  /* ---------------- Splash ---------------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }).start(() => setSplashDone(true));
    }, 2100);
    return () => clearTimeout(timer);
  }, [splashOpacity]);

  /* ---------------- Shuffle sound ---------------- */
  useEffect(() => {
    shuffleSound.muted = muted;
  }, [muted, shuffleSound]);

  /* ---------------- Shuffle animation ----------------
   * Port of the split-pile mash shuffle:
   *  1. split cards into a left and a right pile
   *  2. cards fly back to center one by one (staggered delay, quad easing)
   *  3. deck order is re-randomized when the merge finishes
   * While the shuffle button is held, the cycle repeats (hold-to-shuffle).
   */
  useEffect(() => {
    if (!shuffling) return;

    cardAnims.forEach((a) => {
      a.x.setValue(0);
      a.y.setValue(0);
      a.rot.setValue(0);
    });

    // start the shuffle sound (loops until the shuffle fully stops)
    shuffleSound.loop = true;
    shuffleSound.play();

    const SPLIT_MS = 300;
    const STAGGER = 18;
    const MERGE_MS = 200;

    const sides = cardAnims.map(() => (Math.random() < 0.5 ? -1 : 1));

    const split = Animated.parallel(
      cardAnims.map((a, i) => {
        const dir = sides[i];
        const tx = dir * (35 + Math.random() * 30);
        const ty = (Math.random() - 0.5) * 50;
        const rr = dir * (4 + Math.random() * 9);
        return Animated.parallel([
          Animated.timing(a.x, { toValue: tx, duration: SPLIT_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(a.y, { toValue: ty, duration: SPLIT_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(a.rot, { toValue: rr, duration: SPLIT_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]);
      })
    );

    split.start(() => {
      const order = cardAnims.map((_, i) => i).sort(() => Math.random() - 0.5);
      const merge = Animated.parallel(
        order.map((slot, k) => {
          const a = cardAnims[slot];
          return Animated.sequence([
            Animated.delay(k * STAGGER),
            Animated.parallel([
              Animated.timing(a.x, { toValue: (Math.random() - 0.5) * 6, duration: MERGE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
              Animated.timing(a.y, { toValue: (Math.random() - 0.5) * 6, duration: MERGE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
              Animated.timing(a.rot, { toValue: (Math.random() - 0.5) * 3, duration: MERGE_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            ]),
          ]);
        })
      );
      merge.start(() => {
        setDeck((d) => shuffleDeck(d));
        setIndex(0); // a shuffle restarts the deck
        if (holdRef.current) {
          // still holding — shuffle again
          setCycle((c) => c + 1);
        } else {
          shuffleSound.loop = false;
          shuffleSound.pause();
          shuffleSound.seekTo(0).catch(() => {});
          setShuffling(false);
          setBusy(false);
        }
      });
    });
  }, [shuffling, cycle, cardAnims, shuffleSound]);

  /* ---------------- Actions ---------------- */
  const startShuffle = useCallback(() => {
    holdRef.current = true;
    if (busy || shuffling) return;
    setBusy(true);
    const go = () => {
      setCycle((c) => c + 1);
      setShuffling(true);
    };
    if (phase === "revealed") {
      // flip back face-down first, then shuffle
      Animated.timing(flip, { toValue: 0, duration: 280, useNativeDriver: true }).start(() => {
        setPhase("hidden");
        go();
      });
    } else {
      go();
    }
  }, [busy, shuffling, phase, flip]);

  // Release the shuffle button: finish the current cycle, then stop
  const stopShuffle = useCallback(() => {
    holdRef.current = false;
  }, []);

  const reveal = useCallback(() => {
    if (busy || shuffling || phase !== "hidden") return;
    setBusy(true);
    setPhase("revealed");
    Animated.spring(flip, { toValue: 1, useNativeDriver: true, friction: 9, tension: 70 }).start(
      () => setBusy(false)
    );
  }, [busy, shuffling, phase, flip]);

  const nextCard = useCallback(() => {
    if (busy || shuffling || phase !== "revealed") return;
    setBusy(true);
    // Stay face-up: deal the current card out and drop the next one in face-up
    if (index >= deck.length - 1) {
      setDeck(shuffleDeck(CARDS));
      setIndex(0);
    } else {
      setIndex(index + 1);
    }
    deal.setValue(0);
    Animated.spring(deal, {
      toValue: 1,
      useNativeDriver: true,
      friction: 7,
      tension: 60,
    }).start(() => setBusy(false));
  }, [busy, shuffling, phase, index, deck.length, deal]);

  /* ---------------- Derived styles ---------------- */
  const flipRotate = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const dealY = deal.interpolate({ inputRange: [0, 1], outputRange: [-50, 0] });
  const dealScale = deal.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });

  const backFace = {
    transform: [{ perspective: 1200 }, { rotateY: flipRotate }],
    backfaceVisibility: "hidden" as const,
  };
  const frontFace = {
    transform: [{ perspective: 1200 }, { rotateY: flipRotate }, { rotateY: "180deg" }],
    backfaceVisibility: "hidden" as const,
  };

  return (
    <LinearGradient colors={["#1C1C22", "#121216"]} style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* ---------- Header / logo ---------- */}
      <View style={styles.header}>
        <Logo size={34} animate={false} />
        <Text style={styles.title}>DJKL</Text>
        <Text style={styles.subtitle}>A CARD GAME</Text>
      </View>

      {/* ---------- Mute button (top/right) ---------- */}
      <Pressable
        onPress={() => setMuted((m) => !m)}
        hitSlop={12}
        style={({ pressed }) => [styles.muteBtn, pressed && { opacity: 0.6 }]}
        accessibilityLabel={muted ? "Unmute shuffle sound" : "Mute shuffle sound"}
      >
        {muted ? (
          <VolumeX color="#8A8A94" size={22} />
        ) : (
          <Volume2 color="#E5E5EA" size={22} />
        )}
      </Pressable>

      {/* ---------- Card stage ---------- */}
      <View style={styles.stage}>
        {shuffling ? (
          // All cards animating through the shuffle
          cardAnims.map((a, i) => (
            <Animated.View
              key={i}
              style={[
                styles.card,
                styles.cardAbsolute,
                {
                  transform: [
                    { translateX: a.x },
                    { translateY: a.y },
                    {
                      rotate: a.rot.interpolate({
                        inputRange: [-15, 15],
                        outputRange: ["-15deg", "15deg"],
                        extrapolate: "clamp",
                      }),
                    },
                  ],
                },
              ]}
            >
              <Image source={CARD_BACK} style={styles.cardImage} resizeMode="cover" />
            </Animated.View>
          ))
        ) : (
          <>
            {/* Static stack layers behind the top card */}
            {[2, 1].map((layer) => (
              <View
                key={layer}
                style={[
                  styles.card,
                  styles.cardAbsolute,
                  {
                    transform: [
                      { translateX: layer * 5 },
                      { translateY: -layer * 5 },
                      { rotate: `${layer * 1.5}deg` },
                    ],
                    opacity: 1 - layer * 0.3,
                  },
                ]}
              >
                <Image source={CARD_BACK} style={styles.cardImage} resizeMode="cover" />
              </View>
            ))}

            {/* Top card — flips to reveal */}
            <Animated.View
              style={[
                styles.card,
                styles.cardAbsolute,
                {
                  opacity: deal,
                  transform: [{ translateY: dealY }, { scale: dealScale }],
                },
              ]}
            >
              <Animated.View style={[styles.face, backFace]}>
                <Image source={CARD_BACK} style={styles.cardImage} resizeMode="cover" />
              </Animated.View>
              <Animated.View style={[styles.face, frontFace]}>
                <Image source={card.source} style={styles.cardImage} resizeMode="cover" />
              </Animated.View>
            </Animated.View>
          </>
        )}
      </View>

      {/* ---------- Hint ---------- */}
      <Text style={styles.hint}>
        {phase === "revealed"
          ? "Do what the card says"
          : shuffling
            ? "Shuffling…"
            : "Shuffle as many times as you like — reveal when you're ready"}
      </Text>

      {/* ---------- Controls ---------- */}
      <View style={styles.controls}>
        <Pressable
          onPressIn={startShuffle}
          onPressOut={stopShuffle}
          style={({ pressed }) => [
            styles.secondaryBtn,
            busy && { opacity: 0.5 },
            pressed && { opacity: 0.75 },
          ]}
        >
          <Shuffle color="#FF7A29" size={18} />
          <Text style={styles.secondaryBtnText}>{shuffling ? "Shuffling…" : "Shuffle"}</Text>
        </Pressable>

        <Pressable
          onPress={phase === "revealed" ? nextCard : reveal}
          disabled={shuffling || busy}
          style={({ pressed }) => [
            styles.primaryBtn,
            (shuffling || busy) && { opacity: 0.5 },
            pressed && { opacity: 0.8 },
          ]}
        >
          {phase === "revealed" ? (
            <>
              <Text style={styles.primaryBtnText}>Next card</Text>
              <ChevronRight color="#1A1A1F" size={20} />
            </>
          ) : (
            <>
              <Eye color="#1A1A1F" size={18} />
              <Text style={styles.primaryBtnText}>Reveal card</Text>
            </>
          )}
        </Pressable>
      </View>

      {/* ---------- Counter ---------- */}
      <View style={styles.metaRow}>
        <Layers color="#6B6B76" size={14} />
        <Text style={styles.metaCounter}>
          {(index + 1).toString().padStart(2, "0")} / {deck.length}
        </Text>
        {phase === "revealed" && index >= deck.length - 1 && (
          <Pressable
            onPressIn={startShuffle}
            onPressOut={stopShuffle}
            style={styles.reshufflePill}
          >
            <RotateCcw color="#FF7A29" size={13} />
            <Text style={styles.reshuffleText}>Last card — shuffle to restart</Text>
          </Pressable>
        )}
      </View>

      {/* ---------- Splash / loading screen ---------- */}
      {!splashDone && (
        <Animated.View style={[styles.splash, { opacity: splashOpacity }]}>
          <LinearGradient colors={["#1C1C22", "#121216"]} style={StyleSheet.absoluteFill}>
            <View style={styles.splashInner}>
              <Logo size={140} animate />
              <Text style={styles.splashTitle}>DJKL</Text>
              <Text style={styles.splashSubtitle}>A CARD GAME</Text>
            </View>
          </LinearGradient>
        </Animated.View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", paddingTop: STATUS_H + 12, paddingBottom: 24 },
  header: { alignItems: "center", gap: 4 },
  title: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 8,
    marginTop: 2,
  },
  subtitle: {
    color: "#8A8A94",
    fontSize: 11,
    letterSpacing: 5,
    textTransform: "uppercase",
  },
  muteBtn: {
    position: "absolute",
    top: STATUS_H + 12,
    right: 16,
    zIndex: 50,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  stage: {
    width: CARD_W + 60,
    height: CARD_H + 30,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 22,
    overflow: "visible",
  },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  cardAbsolute: { position: "absolute" },
  face: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 10,
    overflow: "hidden",
  },
  cardImage: { width: "100%", height: "100%" },
  hint: {
    color: "#B5B5BE",
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: "center",
    marginTop: 18,
    paddingHorizontal: 32,
    minHeight: 38,
    justifyContent: "center",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FF7A29",
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 40,
    shadowColor: "#FF7A29",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  primaryBtnText: { color: "#1A1A1F", fontSize: 15, fontWeight: "800", letterSpacing: 0.5 },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#3A3A44",
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 40,
    backgroundColor: "#1F1F27",
  },
  secondaryBtnText: { color: "#E5E5EA", fontSize: 14, fontWeight: "700", letterSpacing: 0.5 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  metaCounter: {
    color: "#8A8A94",
    fontSize: 13,
    letterSpacing: 2,
    fontVariant: ["tabular-nums"],
  },
  reshufflePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: "rgba(255,122,41,0.45)",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reshuffleText: { color: "#FF7A29", fontSize: 11, letterSpacing: 0.5 },
  splash: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  splashInner: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  splashTitle: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 10,
    marginTop: 14,
  },
  splashSubtitle: {
    color: "#8A8A94",
    fontSize: 12,
    letterSpacing: 6,
    textTransform: "uppercase",
  },
});
