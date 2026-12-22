# SPDX-License-Identifier: MIT
# find_package(NeetechsUI) -> Neetechs::UI. The QML module installs to <qml dir>/Neetechs/UI; import Neetechs.UI.
if(NOT TARGET Neetechs::UI)
    add_library(Neetechs::UI INTERFACE IMPORTED)
endif()
