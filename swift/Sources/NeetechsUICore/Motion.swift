// SPDX-License-Identifier: MIT
import Foundation

/// Motion vocabulary shared with the web, QML, Python and Compose libraries. Values come from the generated
/// tokens. When `reduced`, scales are 1 and transitions are instant; `holdMs` stays a real clock so the time
/// left on a hold is never misrepresented.
public struct NeetechsMotion: Sendable, Equatable {
    public let reduced: Bool
    public let profileScale: Double

    public init(reduced: Bool, profileScale: Double = 1) {
        self.reduced = reduced
        self.profileScale = profileScale
    }

    public var pressScale: Double { reduced ? 1 : NeetechsTokens.interactionPressScale }
    public var squashStretch: Double { reduced ? 1 : NeetechsTokens.interactionSquashStretch }
    public var squashFlatten: Double { reduced ? 1 : NeetechsTokens.interactionSquashFlatten }
    public var pressSeconds: Double { reduced ? 0 : (Double(NeetechsTokens.motionPressMs) * profileScale).rounded() / 1000 }
    public var closeSeconds: Double { reduced ? 0 : (Double(NeetechsTokens.motionCloseMs) * profileScale).rounded() / 1000 }
    public var workspaceSeconds: Double { reduced ? 0 : (Double(NeetechsTokens.motionWorkspaceMs) * profileScale).rounded() / 1000 }
    public var holdMs: Int { NeetechsTokens.interactionHoldDurationMs }
}
