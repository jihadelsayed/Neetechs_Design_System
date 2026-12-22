# SPDX-License-Identifier: MIT
# Native (Qt 6 / QML) part of the Neetechs design system. The npm package (@neetechs/ui) is separate.
cmake_minimum_required(VERSION 3.21)
project(NeetechsUI VERSION 0.1.0 LANGUAGES CXX)
include(GNUInstallDirs)

set(NEETECHS_UI_QML_DIR ${CMAKE_CURRENT_SOURCE_DIR}/qml)
file(GLOB NEETECHS_UI_FILES RELATIVE ${NEETECHS_UI_QML_DIR}/Neetechs/UI CONFIGURE_DEPENDS
    ${NEETECHS_UI_QML_DIR}/Neetechs/UI/*.qml ${NEETECHS_UI_QML_DIR}/Neetechs/UI/qmldir
    ${NEETECHS_UI_QML_DIR}/Neetechs/UI/icons/*.svg)

# Neetechs::UI carries the import path; consumers either install it as files or embed it.
add_library(neetechs-ui INTERFACE)
add_library(Neetechs::UI ALIAS neetechs-ui)
set_target_properties(neetechs-ui PROPERTIES NEETECHS_UI_IMPORT_PATH ${NEETECHS_UI_QML_DIR})

install(DIRECTORY ${NEETECHS_UI_QML_DIR}/Neetechs DESTINATION ${CMAKE_INSTALL_LIBDIR}/qt6/qml)
install(FILES cmake/NeetechsUIConfig.cmake DESTINATION ${CMAKE_INSTALL_LIBDIR}/cmake/NeetechsUI)

include(CTest)
if(BUILD_TESTING)
    find_package(Qt6 REQUIRED COMPONENTS Core Gui Qml Quick QuickControls2)
    qt_standard_project_setup()
    qt_add_executable(design-gallery-test tests/qml/gallery_main.cpp)
    target_link_libraries(design-gallery-test PRIVATE Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick Qt6::QuickControls2)
    target_compile_definitions(design-gallery-test PRIVATE
        GALLERY_DIR="${CMAKE_CURRENT_SOURCE_DIR}/tests/qml" QML_IMPORT_DIR="${NEETECHS_UI_QML_DIR}")
    foreach(size 360x640 820x1180 1280x800)
        string(REPLACE "x" ";" wh ${size})
        list(GET wh 0 gw)
        list(GET wh 1 gh)
        foreach(theme dark light highContrast)
            foreach(dir ltr rtl)
                add_test(NAME gallery-${size}-${theme}-${dir}
                    COMMAND design-gallery-test ${gw} ${gh} ${theme} ${dir} ${CMAKE_BINARY_DIR}/gallery-${size}-${theme}-${dir}.png)
                set_tests_properties(gallery-${size}-${theme}-${dir} PROPERTIES TIMEOUT 30)
            endforeach()
        endforeach()
    endforeach()
    foreach(profile performance premium)
        add_test(NAME gallery-profile-${profile} COMMAND design-gallery-test 820 1180 dark ltr ${CMAKE_BINARY_DIR}/gallery-profile-${profile}.png 1.0 ${profile})
    endforeach()
    foreach(dir ltr rtl)
        add_test(NAME gallery-dialog-${dir} COMMAND design-gallery-test 360 640 dark ${dir} ${CMAKE_BINARY_DIR}/gallery-dialog-${dir}.png 1.0 balanced dialog)
    endforeach()
    add_test(NAME gallery-large-text COMMAND design-gallery-test 360 640 dark ltr ${CMAKE_BINARY_DIR}/gallery-large-text.png 1.5)
endif()
