// SPDX-License-Identifier: MIT
import Foundation

public enum ActionState: Sendable, Equatable { case idle, pending, success, error, cancelled }

/// State for a button that starts work. Success is reported only after the task returns, error only after it
/// throws, and cancellation only when `cancel()` was called. A second `run` while pending is refused.
@MainActor
public final class ActionMachine {
    public private(set) var state: ActionState = .idle
    /// 0...1, or nil when the amount is unknown.
    public private(set) var progress: Double?
    public var onChange: (ActionState, Double?) -> Void = { _, _ in }

    private var task: Task<Void, Error>?
    private var cancelled = false

    public init() {}

    public func setProgress(_ value: Double?) {
        guard state == .pending else { return }
        progress = value.map { min(1, max(0, $0)) }
        onChange(state, progress)
    }

    /// Starts `work`. Returns whether the task finished successfully.
    @discardableResult
    public func run(_ work: @escaping @Sendable () async throws -> Void) async -> Bool {
        guard state != .pending else { return false }
        cancelled = false
        progress = nil
        set(.pending)
        let running = Task { try await work() }
        task = running
        let result = await running.result
        task = nil
        switch result {
        case .success:
            set(cancelled ? .cancelled : .success)
            return !cancelled
        case .failure:
            set(cancelled ? .cancelled : .error)
            return false
        }
    }

    public func cancel() {
        guard state == .pending else { return }
        cancelled = true
        task?.cancel()
    }

    /// Return to idle (for example when the user starts something else).
    public func reset() {
        guard state != .pending else { return }
        progress = nil
        set(.idle)
    }

    private func set(_ next: ActionState) {
        state = next
        onChange(next, progress)
    }
}
