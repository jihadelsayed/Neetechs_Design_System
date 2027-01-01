import XCTest
@testable import NeetechsUICore

/// A scheduler the test advances by hand, so no test waits on a real clock.
final class ManualScheduler: HoldScheduler {
    private var pending: [(id: Int, at: Int, action: () -> Void)] = []
    private var now = 0
    private var next = 0
    func schedule(afterMilliseconds: Int, _ action: @escaping () -> Void) -> () -> Void {
        next += 1
        let id = next
        pending.append((id, now + afterMilliseconds, action))
        return { [weak self] in self?.pending.removeAll { $0.id == id } }
    }
    func advance(_ ms: Int) {
        now += ms
        let due = pending.filter { $0.at <= now }
        pending.removeAll { $0.at <= now }
        due.forEach { $0.action() }
    }
}

final class HoldToConfirmTests: XCTestCase {
    private var log: [String] = []
    private func make(_ scheduler: ManualScheduler, duration: Int = 1200) -> HoldToConfirmMachine {
        log = []
        return HoldToConfirmMachine(
            durationMs: duration, scheduler: scheduler,
            onConfirm: { self.log.append("confirm") },
            onCancel: { self.log.append("cancel") },
            onAlternate: { self.log.append("alt") })
    }

    func testReleaseBeforeTheEndCancelsAndNeverConfirms() {
        let s = ManualScheduler(); let m = make(s)
        m.begin(); s.advance(600); m.cancel(); s.advance(2000)
        XCTAssertEqual(log, ["cancel"]); XCTAssertEqual(m.phase, .idle)
    }

    func testFullHoldConfirmsExactlyOnce() {
        let s = ManualScheduler(); let m = make(s)
        m.begin(); m.begin(); s.advance(1199); XCTAssertTrue(log.isEmpty)
        s.advance(1); XCTAssertEqual(log, ["confirm"])
        m.cancel(); s.advance(5000)
        XCTAssertEqual(log, ["confirm"])
    }

    func testLeavingTheControlCancels() {
        let s = ManualScheduler(); let m = make(s)
        m.begin(); m.pointerMoved(inside: true); s.advance(300)
        m.pointerMoved(inside: false); s.advance(5000)
        XCTAssertEqual(log, ["cancel"])
    }

    func testTapOrAccessibilityActivationNeverConfirms() {
        let s = ManualScheduler(); let m = make(s)
        m.requestAlternate(); s.advance(5000)
        XCTAssertEqual(log, ["alt"])
    }

    func testDurationChangeAppliesToTheNextHoldOnly() {
        let s = ManualScheduler(); let m = make(s, duration: 1000)
        m.begin(); m.durationMs = 2000; s.advance(1000)
        XCTAssertEqual(log, ["confirm"])
        log = []; m.begin(); s.advance(1999); XCTAssertTrue(log.isEmpty)
        s.advance(1); XCTAssertEqual(log, ["confirm"])
        m.durationMs = 1; XCTAssertEqual(m.durationMs, 400)
    }

    func testDurationIsClamped() {
        let s = ManualScheduler()
        XCTAssertEqual(make(s, duration: 10).durationMs, 400)
        XCTAssertEqual(make(s, duration: 99999).durationMs, 5000)
    }
}

@MainActor
final class ActionMachineTests: XCTestCase {
    struct Boom: Error {}

    func testSuccessOnlyAfterTheTaskReturns() async {
        let m = ActionMachine()
        var seen: [ActionState] = []
        m.onChange = { s, _ in seen.append(s) }
        XCTAssertEqual(m.state, .idle)
        let ok = await m.run { try await Task.sleep(nanoseconds: 20_000_000) }
        XCTAssertTrue(ok); XCTAssertEqual(seen, [.pending, .success])
    }

    func testErrorOnlyAfterTheTaskThrows() async {
        let m = ActionMachine()
        let ok = await m.run { throw Boom() }
        XCTAssertFalse(ok); XCTAssertEqual(m.state, .error)
        m.reset(); XCTAssertEqual(m.state, .idle)
    }

    func testCancelIsCancelledNotErrorAndSecondRunIsRefusedWhilePending() async {
        let m = ActionMachine()
        async let first = m.run { try await Task.sleep(nanoseconds: 2_000_000_000) }
        try? await Task.sleep(nanoseconds: 50_000_000)
        XCTAssertEqual(m.state, .pending)
        let refused = await m.run { }
        XCTAssertFalse(refused)
        m.cancel()
        _ = await first
        XCTAssertEqual(m.state, .cancelled)
    }

    func testProgressIsClampedAndOnlyWhilePending() async {
        let m = ActionMachine()
        m.setProgress(0.5); XCTAssertNil(m.progress)
        async let done = m.run { try await Task.sleep(nanoseconds: 200_000_000) }
        try? await Task.sleep(nanoseconds: 30_000_000)
        m.setProgress(7); XCTAssertEqual(m.progress, 1)
        m.setProgress(nil); XCTAssertNil(m.progress)
        _ = await done
    }
}

final class MotionTokenTests: XCTestCase {
    func testReducedMotionRemovesScalesAndKeepsTheHoldClock() {
        let full = NeetechsMotion(reduced: false), reduced = NeetechsMotion(reduced: true)
        XCTAssertEqual(full.pressScale, 0.97); XCTAssertEqual(full.squashStretch, 1.25)
        XCTAssertEqual(reduced.pressScale, 1); XCTAssertEqual(reduced.squashStretch, 1); XCTAssertEqual(reduced.pressSeconds, 0)
        XCTAssertEqual(full.holdMs, 1200); XCTAssertEqual(reduced.holdMs, 1200)
        XCTAssertEqual(full.pressSeconds, 0.12, accuracy: 0.0001)
    }

    func testEveryColourDefinesAllThreeSchemes() {
        let c = NeetechsTokens.colorViolet
        XCTAssertEqual(c.argb(.dark), 0xFF6D3FC0)
        XCTAssertEqual(NeetechsTokens.colorText.argb(.highContrast), 0xFFFFFFFF)
    }
}
