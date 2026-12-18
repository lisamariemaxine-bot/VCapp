import { StatusBar } from 'expo-status-bar';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, orb } from '@/constants/moodboard';
import { MaxContentWidth } from '@/constants/theme';

import { Orb } from './orb';
import { MoodText } from './mood-text';

const WEB_TOP_SPACE = 28;

/**
 * Page sizes shared by every page: compact on phones, roomier on tablets and desktop.
 * Pass `false` for a page without the tab bar, such as the settings.
 */
export function usePageLayout(tabBar = true) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 768;
  const gutter = wide ? 40 : 20;
  const web = Platform.OS === 'web';
  const webTop = tabBar ? WEB_TOP_SPACE : 32;
  return {
    wide,
    gutter,
    columnWidth: Math.min(width - gutter * 2, MaxContentWidth),
    /** Space above the content. */
    top: web ? webTop : insets.top + 16,
    /** How much of the top of the screen the web tab bar or the status bar covers. */
    covered: web ? webTop - 8 : insets.top + 12,
    bottom: insets.bottom + (tabBar ? 100 : 0) + 40,
  };
}

type PageProps = {
  children: ReactNode;
  /** Things that float above the page, such as a detail window. */
  overlay?: ReactNode;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  columnRef?: Ref<ComponentRef<typeof View>>;
  /** Extra room below the content, for example so a card can scroll up above the keyboard. */
  extraBottom?: number;
  /** False for a page pushed over the tabs, so it doesn't keep room for the tab bar. */
  tabBar?: boolean;
};

/** A quiet dotted canvas, with the artwork and typography in the foreground. */
export function MoodPage({ children, overlay, scrollRef, columnRef, extraBottom = 0, tabBar = true }: PageProps) {
  const page = usePageLayout(tabBar);
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View aria-hidden pointerEvents="none" style={styles.aura}>
        <Svg width="100%" height="100%">
          <Defs><Pattern id="page-dots" width={22} height={22} patternUnits="userSpaceOnUse">
            <Circle cx={11} cy={11} r={0.7} fill="#FFFFFF" opacity={0.12} />
          </Pattern></Defs>
          <Rect width="100%" height="100%" fill="url(#page-dots)" />
        </Svg>
      </View>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          // On the web every scroll counts as a drag, which would steal focus from a search field
          // as soon as the page scrolls to it.
          keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
          contentContainerStyle={{
            paddingTop: page.top,
            paddingBottom: page.bottom + extraBottom,
            paddingHorizontal: page.gutter,
          }}>
          <View ref={columnRef} style={styles.column}>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {overlay}
    </View>
  );
}

type HeaderProps = {
  /** Compact name and bio for profile headers. */
  compactText?: boolean;
  /** Optional profile summary between the toolbar and title. */
  beforeTitle?: ReactNode;
  /** Small lowercase line at the top. */
  eyebrow?: string;
  /** Shown top left, before the eyebrow: a photo, or a back button. */
  leading?: ReactNode;
  /** Big light title. Wrap words in <Accent> to set them oblique. */
  title: ReactNode;
  intro?: ReactNode;
  /** Shown top right; the orb from the moodboard when left out. */
  accessory?: ReactNode;
};

// Big light Helvetica title with oblique accents, like the type specimen on the moodboard.
export function PageHeader({ eyebrow, leading, title, intro, accessory, beforeTitle, compactText = false }: HeaderProps) {
  const { wide } = usePageLayout();
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View style={styles.headerStart}>
          {leading}
          {eyebrow ? (
            <MoodText variant="label" tone="soft" style={styles.eyebrow}>
              {eyebrow}
            </MoodText>
          ) : null}
        </View>
        {accessory ?? (
          <Orb
            color={orb.color}
            radius={24}
            style={styles.orb}
          />
        )}
      </View>
      {beforeTitle}
      {compactText ? (
        <View style={styles.profileBio}>
          <MoodText variant="label" accessibilityRole="header" style={styles.profileName}>{title}</MoodText>
          {intro ? <MoodText variant="small" tone="soft">{intro}</MoodText> : null}
        </View>
      ) : (
        <>
      <MoodText variant="display" accessibilityRole="header" style={wide && styles.titleWide}>
        {title}
      </MoodText>
      {intro ? (
        <MoodText tone="soft" style={styles.intro}>
          {intro}
        </MoodText>
      ) : null}
        </>
      )}
    </View>
  );
}

/** Oblique words inside a title; size and colour come from the title around it. */
export function Accent({ children }: { children: ReactNode }) {
  return <Text style={styles.accent}>{children}</Text>;
}

const styles = StyleSheet.create({
  keyboard: {
    flex: 1,
    minHeight: 0,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  // One repeating SVG pattern keeps texture inexpensive on every platform.
  aura: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.paper,
    pointerEvents: 'none',
  },
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: 22,
  },
  header: {
    gap: 14,
    marginBottom: 6,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  headerStart: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  eyebrow: {
    flexShrink: 1,
  },
  orb: {
    width: 48,
    height: 48,
    boxShadow: '0px 14px 30px -12px rgba(134, 110, 255, 0.6)',
  },
  profileBio: { gap: 4 },
  profileName: { fontWeight: '600' },
  titleWide: {
    fontSize: 86,
    lineHeight: 88,
    letterSpacing: -4.5,
  },
  accent: {
    fontStyle: 'normal',
  },
  intro: {
    maxWidth: 520,
  },
});
