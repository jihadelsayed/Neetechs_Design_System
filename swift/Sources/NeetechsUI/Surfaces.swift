// SPDX-License-Identifier: MIT
// Mirrors the Android library's Surfaces.kt so both platforms share one look. Not yet compiled on macOS: see the tracker.
#if canImport(SwiftUI)
import SwiftUI
import NeetechsUICore

public enum NtTone: Sendable { case neutral, warning, danger, success }

/// Type roles. Hierarchy comes from size, weight and colour together.
public struct NtDisplay: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    public init(_ text: String) { self.text = text }
    public var body: some View {
        Text(text).font(.system(size: CGFloat(NeetechsTokens.fontDisplay), weight: .semibold))
            .foregroundColor(colors.text).accessibilityAddTraits(.isHeader)
    }
}

public struct NtHeading: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    public init(_ text: String) { self.text = text }
    public var body: some View {
        Text(text).font(.system(size: CGFloat(NeetechsTokens.fontTitle), weight: .semibold))
            .foregroundColor(colors.text).accessibilityAddTraits(.isHeader)
    }
}

public struct NtBody: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    private let secondary: Bool
    public init(_ text: String, secondary: Bool = false) { self.text = text; self.secondary = secondary }
    public var body: some View {
        Text(text).font(.body).foregroundColor(secondary ? colors.textSecondary : colors.text)
    }
}

public struct NtCaption: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    public init(_ text: String) { self.text = text }
    public var body: some View {
        Text(text).font(.caption.weight(.medium)).foregroundColor(colors.textMuted)
    }
}

/// A raised container: tonal fill plus a hairline ring, no drop shadows.
public struct NtCard<Content: View>: View {
    @Environment(\.neetechsColors) private var colors
    private let content: Content
    public init(@ViewBuilder content: () -> Content) { self.content = content() }
    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel) + 4)
        VStack(alignment: .leading, spacing: CGFloat(NeetechsTokens.spaceMd)) { content }
            .padding(CGFloat(NeetechsTokens.spaceLg))
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(shape.fill(colors.raised))
            .overlay(shape.stroke(colors.line, lineWidth: 1))
    }
}

/// A rounded tile with the first letter of `name`. Decorative, hidden from VoiceOver.
public struct NtMonogram: View {
    @Environment(\.neetechsColors) private var colors
    private let name: String
    private let size: CGFloat
    public init(_ name: String, size: CGFloat = 44) { self.name = name; self.size = size }
    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: size / 3)
        let letter = name.trimmingCharacters(in: .whitespaces).first.map { String($0).uppercased() } ?? "·"
        Text(letter).font(.system(size: 18, weight: .semibold)).foregroundColor(colors.accent)
            .frame(width: size, height: size)
            .background(shape.fill(colors.inset)).overlay(shape.stroke(colors.line, lineWidth: 1))
            .accessibilityHidden(true)
    }
}

/// Filter pill, at least 48pt tall. Selection shows by fill and weight, not colour alone.
public struct NtChip: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    private let selected: Bool
    private let action: () -> Void
    public init(_ text: String, selected: Bool, action: @escaping () -> Void) { self.text = text; self.selected = selected; self.action = action }
    public var body: some View {
        Button(action: action) {
            Text(text).font(.body.weight(selected ? .semibold : .medium))
                .foregroundColor(selected ? colors.onAccent : colors.textSecondary)
                .padding(.horizontal, CGFloat(NeetechsTokens.spaceLg))
                .frame(minHeight: CGFloat(NeetechsTokens.sizeTouchHit))
                .background(Capsule().fill(selected ? colors.accent : colors.inset))
                .overlay(Capsule().stroke(selected ? colors.accent : colors.line, lineWidth: 1))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isSelected] : [])
    }
}

/// Inline notice. The tone tints the outline and text; the words carry the meaning too.
public struct NtBanner<Action: View>: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    private let tone: NtTone
    private let action: Action
    public init(_ text: String, tone: NtTone = .neutral, @ViewBuilder action: () -> Action) {
        self.text = text; self.tone = tone; self.action = action()
    }
    private var ink: Color {
        switch tone {
        case .neutral: return colors.textSecondary
        case .warning: return colors.warning
        case .danger: return colors.danger
        case .success: return colors.success
        }
    }
    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel))
        HStack(spacing: CGFloat(NeetechsTokens.spaceMd)) {
            Circle().fill(ink).frame(width: 8, height: 8).accessibilityHidden(true)
            Text(text).font(.subheadline).foregroundColor(ink).frame(maxWidth: .infinity, alignment: .leading)
            action
        }
        .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd)).padding(.vertical, CGFloat(NeetechsTokens.spaceSm))
        .background(shape.fill(colors.surface)).overlay(shape.stroke(ink.opacity(0.35), lineWidth: 1))
        .accessibilityElement(children: .combine)
    }
}

public extension NtBanner where Action == EmptyView {
    init(_ text: String, tone: NtTone = .neutral) { self.init(text, tone: tone) { EmptyView() } }
}

/// First-run and empty lists: a drawn padlock, one line about the situation, one about what to do.
public struct NtEmptyState: View {
    @Environment(\.neetechsColors) private var colors
    private let title: String
    private let message: String
    public init(title: String, message: String) { self.title = title; self.message = message }
    public var body: some View {
        VStack(spacing: CGFloat(NeetechsTokens.spaceMd)) {
            ZStack {
                Circle().stroke(colors.line, lineWidth: 2).frame(width: 96, height: 96)
                Circle().stroke(colors.line, lineWidth: 2).frame(width: 76, height: 76)
                ZStack {
                    RoundedRectangle(cornerRadius: 6).fill(colors.accent).frame(width: 28, height: 22).offset(y: 6)
                    Circle().fill(colors.surface).frame(width: 6, height: 6).offset(y: 11)
                    Capsule().stroke(colors.accent, lineWidth: 3).frame(width: 18, height: 22).offset(y: -9)
                }
            }
            .accessibilityHidden(true)
            NtHeading(title)
            Text(message).font(.callout).foregroundColor(colors.textSecondary).multilineTextAlignment(.center)
        }
        .padding(.vertical, CGFloat(NeetechsTokens.spaceXxl))
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }
}

/// Tappable row that leads somewhere. The chevron is the system "forward" image, so it mirrors in right-to-left languages.
public struct NtNavRow: View {
    @Environment(\.neetechsColors) private var colors
    private let text: String
    private let action: () -> Void
    public init(_ text: String, action: @escaping () -> Void) { self.text = text; self.action = action }
    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel) + 4)
        Button(action: action) {
            HStack(spacing: CGFloat(NeetechsTokens.spaceMd)) {
                NtMonogram(text, size: 40)
                Text(text).font(.body.weight(.medium)).foregroundColor(colors.text).frame(maxWidth: .infinity, alignment: .leading)
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundColor(colors.textMuted).accessibilityHidden(true)
            }
            .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd)).padding(.vertical, CGFloat(NeetechsTokens.spaceSm))
            .frame(minHeight: 64)
            .background(shape.fill(colors.raised)).overlay(shape.stroke(colors.line, lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}
#endif
