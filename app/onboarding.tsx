import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  Image,
  Platform,
} from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");
const SLIDE_HEIGHT = Math.max(height, 600);

const SLIDES = [
  {
    id: "1",
    title: "Trusted Dealer Network",
    subtitle:
      "Connect with verified electronics dealers across Nigeria. Every member is KYC-verified for your peace of mind.",
    image: require("@/assets/images/onboarding1.png"),
  },
  {
    id: "2",
    title: "Verified & Secure",
    subtitle:
      "Build your reputation with trust scores, ratings, and verified badges. Know who you're dealing with before you deal.",
    image: require("@/assets/images/onboarding2.png"),
  },
  {
    id: "3",
    title: "Local Communities",
    subtitle:
      "Join your local dealer group to see listings, share goods, and collaborate with sellers in your area.",
    image: require("@/assets/images/onboarding3.png"),
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const flatRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = async () => {
    if (currentIndex < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      setCurrentIndex((i) => i + 1);
    } else {
      await AsyncStorage.setItem("@trustgate_onboarding", "done");
      router.replace("/auth/login");
    }
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem("@trustgate_onboarding", "done");
    router.replace("/auth/login");
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled
        style={styles.flatList}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Image
              source={item.image}
              style={styles.slideImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "#0f172a"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0.5, y: 0.3 }}
            />
          </View>
        )}
        keyExtractor={(item) => item.id}
      />

      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 34) + 16 }]}>
        <Text style={styles.title}>{SLIDES[currentIndex].title}</Text>
        <Text style={styles.subtitle}>{SLIDES[currentIndex].subtitle}</Text>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === currentIndex ? "#3b82f6" : "#334155",
                  width: i === currentIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={handleNext}
          activeOpacity={0.85}
          style={styles.nextButton}
        >
          <LinearGradient
            colors={["#2563eb", "#1d4ed8"]}
            style={styles.nextGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.nextText}>
              {currentIndex === SLIDES.length - 1 ? "Get Started" : "Next"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {currentIndex < SLIDES.length - 1 && (
          <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  flatList: {
    flex: 1,
  },
  slide: {
    width,
    height: SLIDE_HEIGHT,
  },
  slideImage: {
    width: "100%",
    height: "100%",
  },
  content: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    backgroundColor: "transparent",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 30,
    color: "#f8fafc",
    marginBottom: 12,
    lineHeight: 38,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: "#94a3b8",
    lineHeight: 24,
    marginBottom: 28,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 28,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 14,
  },
  nextGradient: {
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  nextText: {
    fontFamily: "Inter_700Bold",
    fontSize: 17,
    color: "#fff",
  },
  skipBtn: {
    alignItems: "center",
    paddingVertical: 8,
  },
  skipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: "#64748b",
  },
});
