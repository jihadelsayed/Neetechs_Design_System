// SPDX-License-Identifier: MIT
#if canImport(SwiftUI)
import SwiftUI
import NeetechsUICore

public extension Color {
    /// From a 0xAARRGGBB token value.
    init(argb: UInt32) {
        self.init(.sRGB,
                  red: Double((argb >> 16) & 0xFF) / 255,
                  green: Double((argb >> 8) & 0xFF) / 255,
                  blue: Double(argb & 0xFF) / 255,
                  opacity: Double((argb >> 24) & 0xFF) / 255)
    }
}

/// Semantic colours for one scheme, from the shared generated tokens. `accent` overrides the brand accent.
public struct NeetechsColors {
    public let scheme: NeetechsScheme
    public let accent: Color
    public let onAccent, surface, raised, inset, text, textSecondary, textMuted, textDisabled: Color
    public let line, lineStrong, hover, pressed, focus, danger, success, warning: Color

    public init(scheme: NeetechsScheme, accent: Color? = nil) {
        func c(_ t: NeetechsColorToken) -> Color { Color(argb: t.argb(scheme)) }
        self.scheme = scheme
        self.accent = accent ?? c(NeetechsTokens.colorViolet)
        onAccent = c(NeetechsTokens.colorOnViolet); surface = c(NeetechsTokens.colorSurface)
        raised = c(NeetechsTokens.colorRaised); inset = c(NeetechsTokens.colorInset)
        text = c(NeetechsTokens.colorText); textSecondary = c(NeetechsTokens.colorTextSecond)
        textMuted = c(NeetechsTokens.colorTextMuted); textDisabled = c(NeetechsTokens.colorTextDisabled)
        line = c(NeetechsTokens.colorLine); lineStrong = c(NeetechsTokens.colorLineStrong)
        hover = c(NeetechsTokens.colorHover); pressed = c(NeetechsTokens.colorPressed)
        focus = c(NeetechsTokens.colorFocus); danger = c(NeetechsTokens.colorDanger)
        success = c(NeetechsTokens.colorSuccess); warning = c(NeetechsTokens.colorWarning)
    }
}

private struct NeetechsColorsKey: EnvironmentKey { static let defaultValue = NeetechsColors(scheme: .dark) }
private struct NeetechsMotionKey: EnvironmentKey { static let defaultValue = NeetechsMotion(reduced: false) }

public extension EnvironmentValues {
    var neetechsColors: NeetechsColors {
        get { self[NeetechsColorsKey.self] }
        set { self[NeetechsColorsKey.self] = newValue }
    }
    var neetechsMotion: NeetechsMotion {
        get { self[NeetechsMotionKey.self] }
        set { self[NeetechsMotionKey.self] = newValue }
    }
}

struct NeetechsThemeModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    let accent: Color?
    let reducedMotion: Bool?

    func body(content: Content) -> some View {
        let scheme: NeetechsScheme = contrast == .increased ? .highContrast : (colorScheme == .dark ? .dark : .light)
        content
            .environment(\.neetechsColors, NeetechsColors(scheme: scheme, accent: accent))
            .environment(\.neetechsMotion, NeetechsMotion(reduced: reducedMotion ?? systemReduceMotion))
    }
}

public extension View {
    /// Apply once near the root. Follows the system appearance, increased contrast and Reduce Motion unless overridden.
    /// Layout direction (RTL), Dynamic Type and safe areas come from SwiftUI and are never overridden here.
    func neetechsTheme(accent: Color? = nil, reducedMotion: Bool? = nil) -> some View {
        modifier(NeetechsThemeModifier(accent: accent, reducedMotion: reducedMotion))
    }
}
#endif
