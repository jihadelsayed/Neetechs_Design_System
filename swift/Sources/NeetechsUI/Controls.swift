// SPDX-License-Identifier: MIT
#if canImport(SwiftUI)
import SwiftUI
import NeetechsUICore

private let touchTarget = CGFloat(NeetechsTokens.sizeTouchHit)

/// Press feedback: with `tapFeedback` the button dips to 0.97 while held (instant and unscaled with Reduce Motion).
public struct NtButtonStyle: ButtonStyle {
    public var accent: Bool
    public var tapFeedback: Bool
    public init(accent: Bool = false, tapFeedback: Bool = false) { self.accent = accent; self.tapFeedback = tapFeedback }
    public func makeBody(configuration: Configuration) -> some View {
        ButtonContent(configuration: configuration, accent: accent, tapFeedback: tapFeedback)
    }
    private struct ButtonContent: View {
        let configuration: Configuration
        let accent: Bool
        let tapFeedback: Bool
        @Environment(\.neetechsColors) private var colors
        @Environment(\.neetechsMotion) private var motion
        @Environment(\.isEnabled) private var enabled
        var body: some View {
            let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel))
            configuration.label
                .font(.body.weight(.medium))
                .foregroundColor(!enabled ? colors.textDisabled : (accent ? colors.onAccent : colors.text))
                .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd))
                .frame(minWidth: touchTarget, minHeight: touchTarget)
                .background(shape.fill(accent ? colors.accent : colors.raised))
                .overlay(shape.stroke(accent ? colors.accent : colors.line, lineWidth: 1))
                .scaleEffect(tapFeedback && configuration.isPressed ? motion.pressScale : 1)
                .animation(motion.reduced ? nil : .easeOut(duration: motion.pressSeconds), value: configuration.isPressed)
        }
    }
}

/// Switch. With `squash` the thumb stretches while pressed and settles on release; state still shows by position and fill.
public struct NtSwitch: View {
    @Binding private var isOn: Bool
    private let label: String
    private let squash: Bool
    @GestureState private var pressed = false
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion

    public init(_ label: String, isOn: Binding<Bool>, squash: Bool = false) {
        self.label = label; self._isOn = isOn; self.squash = squash
    }

    public var body: some View {
        let stretched = squash && pressed
        let w = CGFloat(18 * (stretched ? motion.squashStretch : 1))
        let h = CGFloat(18 * (stretched ? motion.squashFlatten : 1))
        HStack(spacing: CGFloat(NeetechsTokens.spaceMd)) {
            ZStack(alignment: isOn ? .trailing : .leading) {
                Capsule().fill(isOn ? colors.accent : colors.inset)
                Capsule().stroke(isOn ? colors.accent : colors.lineStrong, lineWidth: 1)
                Capsule().fill(isOn ? colors.onAccent : colors.textSecondary)
                    .frame(width: w, height: h)
                    .padding(3)
            }
            .frame(width: 40, height: 24)
            .animation(motion.reduced ? nil : .easeOut(duration: motion.pressSeconds), value: stretched)
            .animation(motion.reduced ? nil : .easeOut(duration: motion.pressSeconds), value: isOn)
            Text(label).foregroundColor(colors.text)
        }
        .frame(minHeight: touchTarget)
        .contentShape(Rectangle())
        .gesture(
            DragGesture(minimumDistance: 0)
                .updating($pressed) { _, state, _ in state = true }
                .onEnded { value in if abs(value.translation.width) < 12 && abs(value.translation.height) < 12 { isOn.toggle() } }
        )
        .accessibilityRepresentation { Toggle(label, isOn: $isOn) }
    }
}

/// Hold to confirm. `onConfirm` fires only after the full hold. A tap or a VoiceOver / Switch Control activation calls
/// `onAlternate` (show an explicit confirmation); this never replaces authentication or authorization. Release,
/// sliding off the control, the view disappearing and the app leaving the foreground cancel.
public struct NtHoldButton: View {
    private let title: String
    private let onConfirm: () -> Void
    private let onAlternate: () -> Void
    private let onCancel: () -> Void
    private let durationMs: Int

    @StateObject private var model = HoldModel()
    @State private var size: CGSize = .zero
    @State private var started = false
    @GestureState private var pressing = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion
    @Environment(\.scenePhase) private var scenePhase

    public init(_ title: String, durationMs: Int = NeetechsTokens.interactionHoldDurationMs,
                onConfirm: @escaping () -> Void, onAlternate: @escaping () -> Void, onCancel: @escaping () -> Void = {}) {
        self.title = title; self.durationMs = durationMs
        self.onConfirm = onConfirm; self.onAlternate = onAlternate; self.onCancel = onCancel
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel))
        let holding = model.phase == .holding
        Text(title)
            .font(.body.weight(.medium))
            .foregroundColor(colors.danger)
            .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd))
            .frame(minWidth: touchTarget, minHeight: touchTarget)
            .background(
                GeometryReader { proxy in
                    ZStack(alignment: .leading) {
                        shape.fill(colors.raised)
                        // A real clock: linear for the whole hold (also under Reduce Motion); the snap-back is instant or fast.
                        shape.fill(colors.danger.opacity(0.3))
                            .frame(width: holding ? proxy.size.width : 0)
                            .animation(holding ? .linear(duration: Double(model.durationMs) / 1000)
                                               : (motion.reduced ? nil : .easeOut(duration: motion.pressSeconds)), value: holding)
                    }
                    .clipShape(shape)
                    .onAppear { size = proxy.size }
                    .onChange(of: proxy.size) { size = $0 }
                }
            )
            .overlay(shape.stroke(colors.danger, lineWidth: 1))
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .updating($pressing) { _, state, _ in state = true }
                    .onChanged { value in
                        guard enabled else { return }
                        model.configure(durationMs: durationMs, onConfirm: onConfirm, onAlternate: onAlternate, onCancel: onCancel)
                        if !started { started = true; model.machine.begin() }
                        model.machine.pointerMoved(inside: CGRect(origin: .zero, size: size).contains(value.location))
                    }
                    .onEnded { _ in started = false; model.machine.cancel() }
            )
            // A system-cancelled gesture (call, alert, scroll takeover) never reaches onEnded, but always resets this.
            .onChange(of: pressing) { if !$0 { started = false; model.machine.cancel() } }
            .onChange(of: enabled) { if !$0 { started = false; model.machine.cancel() } }
            .onDisappear { model.machine.cancel() }
            .onChange(of: scenePhase) { if $0 != .active { model.machine.cancel() } }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(title)
            .accessibilityAddTraits(.isButton)
            .accessibilityHint("Asks you to confirm")
            .accessibilityAction { model.configure(durationMs: durationMs, onConfirm: onConfirm, onAlternate: onAlternate, onCancel: onCancel); model.machine.requestAlternate() }
    }
}

@MainActor
final class HoldModel: ObservableObject {
    @Published var phase: HoldPhase = .idle
    private(set) var durationMs = NeetechsTokens.interactionHoldDurationMs
    private var confirm: () -> Void = {}
    private var alternate: () -> Void = {}
    private var cancelled: () -> Void = {}
    lazy var machine: HoldToConfirmMachine = {
        let m = HoldToConfirmMachine(durationMs: durationMs,
                                     onConfirm: { [weak self] in self?.confirm() },
                                     onCancel: { [weak self] in self?.cancelled() },
                                     onAlternate: { [weak self] in self?.alternate() })
        m.onPhaseChange = { [weak self] in self?.phase = $0 }
        return m
    }()
    func configure(durationMs: Int, onConfirm: @escaping () -> Void, onAlternate: @escaping () -> Void, onCancel: @escaping () -> Void) {
        machine.durationMs = durationMs   // the machine clamps; a hold already running keeps its timer
        self.durationMs = machine.durationMs
        confirm = onConfirm; alternate = onAlternate; cancelled = onCancel
    }
}

public enum NtOutcome: Sendable { case success, error, cancelled }

/// A button for work that takes a while. While `busy` every activation is refused without disabling the button.
/// `progress` is 0...1 or nil when unknown. `outcome` must come from the operation's real result.
public struct NtActionButton: View {
    private let title: String
    private let busy: Bool
    private let progress: Double?
    private let outcome: NtOutcome?
    private let action: () -> Void
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion

    public init(_ title: String, busy: Bool, progress: Double? = nil, outcome: NtOutcome? = nil, action: @escaping () -> Void) {
        self.title = title; self.busy = busy; self.progress = progress; self.outcome = outcome; self.action = action
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusPanel))
        let fraction: Double = outcome != nil ? 1 : (busy ? (progress.map { min(1, max(0, $0)) } ?? 0.35) : 0)
        let bar: Color = {
            switch outcome {
            case .success: return colors.success
            case .error: return colors.danger
            case .cancelled: return colors.warning
            case nil: return colors.accent
            }
        }()
        Button(action: { if !busy { action() } }) {
            Text(title)
                .font(.body.weight(.medium))
                .foregroundColor(colors.text)
                .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd))
                .frame(minWidth: touchTarget, minHeight: touchTarget)
                .background(
                    GeometryReader { proxy in
                        ZStack(alignment: .bottomLeading) {
                            shape.fill(colors.raised)
                            Rectangle().fill(bar).frame(width: proxy.size.width * fraction, height: 3)
                                .animation(motion.reduced ? nil : .easeOut(duration: motion.workspaceSeconds), value: fraction)
                        }.clipShape(shape)
                    }
                )
                .overlay(shape.stroke(colors.line, lineWidth: 1))
        }
        .buttonStyle(.plain)
        .accessibilityValue(busy ? "Working" : (outcome == .success ? "Done" : outcome == .error ? "Failed" : outcome == .cancelled ? "Cancelled" : ""))
    }
}

/// Observable wrapper around `ActionMachine` for screens that want it.
@MainActor
public final class NtActionModel: ObservableObject {
    @Published public private(set) var state: ActionState = .idle
    @Published public private(set) var progress: Double?
    private let machine = ActionMachine()
    public init() { machine.onChange = { [weak self] s, p in self?.state = s; self?.progress = p } }
    public var busy: Bool { state == .pending }
    public var outcome: NtOutcome? {
        switch state { case .success: return .success; case .error: return .error; case .cancelled: return .cancelled; default: return nil }
    }
    @discardableResult public func run(_ work: @escaping @Sendable () async throws -> Void) async -> Bool { await machine.run(work) }
    public func setProgress(_ value: Double?) { machine.setProgress(value) }
    public func cancel() { machine.cancel() }
    public func reset() { machine.reset() }
}

/// Favourite heart with a soft pop when it becomes checked. Pass the saved state; change it only after the save succeeds.
public struct NtFavoriteButton: View {
    private let isOn: Bool
    private let label: String
    private let toggle: () -> Void
    @State private var scale: CGFloat = 1
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion

    public init(isOn: Bool, label: String = "Favourite", toggle: @escaping () -> Void) {
        self.isOn = isOn; self.label = label; self.toggle = toggle
    }

    public var body: some View {
        Button(action: toggle) {
            Image(systemName: isOn ? "heart.fill" : "heart")
                .foregroundColor(isOn ? colors.danger : colors.textSecondary)
                .scaleEffect(scale)
                .frame(width: touchTarget, height: touchTarget)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .accessibilityAddTraits(isOn ? [.isButton, .isSelected] : .isButton)
        .onChange(of: isOn) { on in
            guard on, !motion.reduced else { scale = 1; return }
            withAnimation(.easeOut(duration: motion.pressSeconds)) { scale = CGFloat(motion.squashStretch) }
            DispatchQueue.main.asyncAfter(deadline: .now() + motion.pressSeconds) {
                withAnimation(.spring(response: 0.3, dampingFraction: 0.55)) { scale = 1 }
            }
        }
    }
}

/// Shows `skeleton` until `loaded`, then cross-fades to `content`. Both share one cell so the size never changes.
/// Set `loaded` only when the data has really arrived.
public struct NtSkeletonHandoff<Skeleton: View, Content: View>: View {
    private let loaded: Bool
    private let skeleton: Skeleton
    private let content: Content
    @Environment(\.neetechsMotion) private var motion

    public init(loaded: Bool, @ViewBuilder skeleton: () -> Skeleton, @ViewBuilder content: () -> Content) {
        self.loaded = loaded; self.skeleton = skeleton(); self.content = content()
    }

    public var body: some View {
        ZStack {
            content.opacity(loaded ? 1 : 0).accessibilityHidden(!loaded).allowsHitTesting(loaded)
            skeleton.opacity(loaded ? 0 : 1).accessibilityHidden(true).allowsHitTesting(false)
        }
        .animation(motion.reduced ? nil : .easeOut(duration: motion.closeSeconds), value: loaded)
    }
}

/// A search button that opens into a field and takes focus. Escape (hardware keyboard) clears first, then collapses;
/// focus leaving an empty field collapses it.
public struct NtSearchExpand: View {
    @Binding private var expanded: Bool
    @Binding private var query: String
    private let label: String
    @FocusState private var focused: Bool
    @State private var hadFocus = false
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion

    public init(expanded: Binding<Bool>, query: Binding<String>, label: String = "Search") {
        self._expanded = expanded; self._query = query; self.label = label
    }

    public var body: some View {
        HStack(spacing: CGFloat(NeetechsTokens.spaceSm)) {
            Button { set(!expanded) } label: { Image(systemName: "magnifyingglass").frame(width: touchTarget, height: touchTarget) }
                .buttonStyle(.plain).foregroundColor(colors.text).accessibilityLabel(label)
            if expanded {
                TextField(label, text: $query)
                    .focused($focused)
                    .textFieldStyle(.plain)
                    .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd))
                    .frame(minHeight: touchTarget)
                    .background(RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusBase)).fill(colors.inset))
                    .transition(motion.reduced ? .identity : .opacity.combined(with: .move(edge: .leading)))
                    .onAppear { focused = true }
                    .onChange(of: focused) { f in
                        if f { hadFocus = true } else if hadFocus && query.isEmpty { set(false) }
                    }
                Button("") { if query.isEmpty { set(false) } else { query = "" } }
                    .keyboardShortcut(.cancelAction).frame(width: 0, height: 0).opacity(0).accessibilityHidden(true)
            }
        }
    }

    private func set(_ value: Bool) {
        if !value { hadFocus = false }
        if motion.reduced { expanded = value } else { withAnimation(.easeOut(duration: motion.workspaceSeconds)) { expanded = value } }
    }
}

/// Segmented control whose selection pill glides between options. Reduce Motion jumps instantly.
public struct NtSegmentedControl: View {
    private let options: [String]
    @Binding private var selection: Int
    @Namespace private var pill
    @Environment(\.neetechsColors) private var colors
    @Environment(\.neetechsMotion) private var motion

    public init(_ options: [String], selection: Binding<Int>) { self.options = options; self._selection = selection }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: CGFloat(NeetechsTokens.radiusBase))
        HStack(spacing: 0) {
            ForEach(Array(options.enumerated()), id: \.offset) { index, title in
                Button { selection = index } label: {
                    Text(title)
                        .font(.body.weight(.medium))
                        .foregroundColor(index == selection ? colors.onAccent : colors.text)
                        .padding(.horizontal, CGFloat(NeetechsTokens.spaceMd))
                        .frame(minHeight: touchTarget - 4)
                        .background {
                            if index == selection { shape.fill(colors.accent).matchedGeometryEffect(id: "pill", in: pill) }
                        }
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(index == selection ? [.isButton, .isSelected] : .isButton)
            }
        }
        .padding(2)
        .background(shape.fill(colors.inset))
        .overlay(shape.stroke(colors.line, lineWidth: 1))
        .animation(motion.reduced ? nil : .spring(response: 0.3, dampingFraction: 0.8), value: selection)
    }
}
#endif
