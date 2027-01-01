// swift-tools-version:5.9
// Neetechs design system for SwiftUI (iOS 16+, macOS 13+). NeetechsUICore is Foundation-only (tokens,
// motion values and the interaction state machines) and builds and tests on Linux too.
import PackageDescription

let package = Package(
    name: "NeetechsUI",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [
        .library(name: "NeetechsUI", targets: ["NeetechsUI"]),
        .library(name: "NeetechsUICore", targets: ["NeetechsUICore"]),
    ],
    targets: [
        .target(name: "NeetechsUICore", path: "swift/Sources/NeetechsUICore"),
        .target(name: "NeetechsUI", dependencies: ["NeetechsUICore"], path: "swift/Sources/NeetechsUI"),
        .testTarget(name: "NeetechsUICoreTests", dependencies: ["NeetechsUICore"], path: "swift/Tests/NeetechsUICoreTests"),
        .testTarget(name: "NeetechsUITests", dependencies: ["NeetechsUI"], path: "swift/Tests/NeetechsUITests"),
    ]
)
