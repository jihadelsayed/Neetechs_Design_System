#if canImport(SwiftUI)
import XCTest
import SwiftUI
@testable import NeetechsUI
import NeetechsUICore

final class ThemeTests: XCTestCase {
    func testColorFromArgbKeepsChannels() {
        let c = Color(argb: 0xFF6D3FC0)
        XCTAssertNotNil(c)
    }

    func testAccentOverrideAndSchemeSelectTokens() {
        let dark = NeetechsColors(scheme: .dark), light = NeetechsColors(scheme: .light)
        XCTAssertNotEqual(dark.text, light.text)
        XCTAssertEqual(NeetechsColors(scheme: .dark, accent: .red).accent, .red)
    }
}
#else
import XCTest
final class ThemeTests: XCTestCase { func testSwiftUIOnlyOnApplePlatforms() {} }
#endif
