// SPDX-License-Identifier: MIT
import Foundation

public enum HoldPhase: Sendable, Equatable { case idle, holding, confirmed }

/// Something that runs a closure once after a delay and can be cancelled.
public protocol HoldScheduler: AnyObject {
    func schedule(afterMilliseconds: Int, _ action: @escaping () -> Void) -> () -> Void
}

/// Default scheduler on the main queue.
public final class MainQueueHoldScheduler: HoldScheduler {
    public init() {}
    public func schedule(afterMilliseconds: Int, _ action: @escaping () -> Void) -> () -> Void {
        let item = DispatchWorkItem(block: action)
        DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(afterMilliseconds), execute: item)
        return { item.cancel() }
    }
}

/// Hold-to-confirm logic. `onConfirm` runs only when the full hold has elapsed on the scheduler's clock.
/// Release, leaving the control, focus loss and `cancel()` abort it. A tap or an accessibility activation must call
/// `requestAlternate()`, which never confirms: the host shows its own explicit confirmation. This never replaces
/// authentication or authorization.
public final class HoldToConfirmMachine {
    public private(set) var phase: HoldPhase = .idle
    /// Clamped to 400...5000. Changing it while holding does not move the running timer; it applies from the next hold.
    public var durationMs: Int { didSet { durationMs = Self.clamp(durationMs) } }
    public var onConfirm: () -> Void
    public var onCancel: () -> Void
    public var onAlternate: () -> Void
    public var onPhaseChange: (HoldPhase) -> Void = { _ in }

    private let scheduler: HoldScheduler
    private var cancelTimer: (() -> Void)?

    public init(
        durationMs: Int = NeetechsTokens.interactionHoldDurationMs,
        scheduler: HoldScheduler = MainQueueHoldScheduler(),
        onConfirm: @escaping () -> Void,
        onCancel: @escaping () -> Void = {},
        onAlternate: @escaping () -> Void
    ) {
        self.durationMs = Self.clamp(durationMs)
        self.scheduler = scheduler
        self.onConfirm = onConfirm
        self.onCancel = onCancel
        self.onAlternate = onAlternate
    }

    private static func clamp(_ ms: Int) -> Int { min(5000, max(400, ms)) }

    public func begin() {
        guard phase != .holding else { return }
        set(.holding)
        cancelTimer = scheduler.schedule(afterMilliseconds: durationMs) { [weak self] in
            guard let self, self.phase == .holding else { return }
            self.cancelTimer = nil
            self.set(.confirmed)
            self.onConfirm()
            self.set(.idle)
        }
    }

    /// Call on release, on the pointer leaving the control, on losing focus and when the view disappears.
    public func cancel() {
        guard phase == .holding else { return }
        cancelTimer?()
        cancelTimer = nil
        set(.idle)
        onCancel()
    }

    public func pointerMoved(inside: Bool) {
        if !inside { cancel() }
    }

    public func requestAlternate() { onAlternate() }

    private func set(_ next: HoldPhase) {
        phase = next
        onPhaseChange(next)
    }
}
