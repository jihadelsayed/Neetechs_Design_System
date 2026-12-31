# SPDX-License-Identifier: MIT
# Native (Qt 6 / QML) part of the Neetechs design system. The npm package (@neetechs/ui) is separate.
cmake_minimum_required(VERSION 3.21)
project(NeetechsUI VERSION 0.1.8 LANGUAGES CXX)
include(GNUInstallDirs)
include(CMakePackageConfigHelpers)

set(NEETECHS_UI_QML_DIR ${CMAKE_CURRENT_SOURCE_DIR}/qml)
file(GLOB NEETECHS_UI_FILES RELATIVE ${NEETECHS_UI_QML_DIR}/Neetechs/UI CONFIGURE_DEPENDS
    ${NEETECHS_UI_QML_DIR}/Neetechs/UI/*.qml ${NEETECHS_UI_QML_DIR}/Neetechs/UI/qmldir
    ${NEETECHS_UI_QML_DIR}/Neetechs/UI/icons/*.svg)

# Neetechs::UI carries the import path; consumers either install it as files or embed it.
add_library(neetechs-ui INTERFACE)
add_library(Neetechs::UI ALIAS neetechs-ui)
set_target_properties(neetechs-ui PROPERTIES NEETECHS_UI_IMPORT_PATH ${NEETECHS_UI_QML_DIR})

install(DIRECTORY ${NEETECHS_UI_QML_DIR}/Neetechs DESTINATION ${CMAKE_INSTALL_LIBDIR}/qt6/qml)

# Translations of the library's own strings (ar, sv; English is the source). Hosts load
# neetechs_ui_<lang>.qm with a QTranslator.
find_program(NEETECHS_LRELEASE NAMES lrelease lrelease-qt6 HINTS /usr/lib/qt6/bin)
set(NEETECHS_QM_FILES)
if(NEETECHS_LRELEASE)
    foreach(lang ar sv)
        set(qm ${CMAKE_CURRENT_BINARY_DIR}/neetechs_ui_${lang}.qm)
        add_custom_command(OUTPUT ${qm}
            COMMAND ${NEETECHS_LRELEASE} ${CMAKE_CURRENT_SOURCE_DIR}/translations/neetechs_ui_${lang}.ts -qm ${qm}
            DEPENDS ${CMAKE_CURRENT_SOURCE_DIR}/translations/neetechs_ui_${lang}.ts VERBATIM)
        list(APPEND NEETECHS_QM_FILES ${qm})
    endforeach()
    add_custom_target(neetechs-ui-translations ALL DEPENDS ${NEETECHS_QM_FILES})
    install(FILES ${NEETECHS_QM_FILES} DESTINATION ${CMAKE_INSTALL_DATADIR}/neetechs-ui/translations)
else()
    message(WARNING "lrelease not found: translations are not built")
endif()

install(FILES generated/cpp/neetechs_tokens.h DESTINATION ${CMAKE_INSTALL_INCLUDEDIR}/neetechs-ui)

# System appearance adapters (KDE colour schemes and defaults, GTK themes, Konsole schemes), laid out like share/.
install(DIRECTORY generated/system/ DESTINATION ${CMAKE_INSTALL_DATADIR})

set(NEETECHS_UI_CMAKE_DIR ${CMAKE_INSTALL_LIBDIR}/cmake/NeetechsUI)
configure_package_config_file(cmake/NeetechsUIConfig.cmake.in ${CMAKE_CURRENT_BINARY_DIR}/NeetechsUIConfig.cmake
    INSTALL_DESTINATION ${NEETECHS_UI_CMAKE_DIR} PATH_VARS CMAKE_INSTALL_LIBDIR CMAKE_INSTALL_DATADIR CMAKE_INSTALL_INCLUDEDIR)
write_basic_package_version_file(${CMAKE_CURRENT_BINARY_DIR}/NeetechsUIConfigVersion.cmake
    COMPATIBILITY SameMinorVersion)
install(FILES ${CMAKE_CURRENT_BINARY_DIR}/NeetechsUIConfig.cmake ${CMAKE_CURRENT_BINARY_DIR}/NeetechsUIConfigVersion.cmake
    DESTINATION ${NEETECHS_UI_CMAKE_DIR})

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
    foreach(dir ltr rtl)
        add_test(NAME gallery-drawer-${dir} COMMAND design-gallery-test 360 640 dark ${dir} ${CMAKE_BINARY_DIR}/gallery-drawer-${dir}.png 1.0 balanced drawer)
    endforeach()
    if(NEETECHS_LRELEASE)
        foreach(pair "ar;rtl" "sv;ltr")
            list(GET pair 0 lang)
            list(GET pair 1 dir)
            add_test(NAME gallery-translated-${lang} COMMAND design-gallery-test 360 1900 dark ${dir} ${CMAKE_BINARY_DIR}/gallery-translated-${lang}.png)
            set_tests_properties(gallery-translated-${lang} PROPERTIES TIMEOUT 30
                ENVIRONMENT NEETECHS_GALLERY_QM=${CMAKE_CURRENT_BINARY_DIR}/neetechs_ui_${lang}.qm)
        endforeach()
    endif()
    find_program(NEETECHS_QMLTESTRUNNER NAMES qmltestrunner HINTS /usr/lib/qt6/bin)
    if(NEETECHS_QMLTESTRUNNER)
        add_test(NAME dock-behaviour COMMAND ${NEETECHS_QMLTESTRUNNER} -import ${NEETECHS_UI_QML_DIR}
            -input ${CMAKE_CURRENT_SOURCE_DIR}/tests/qml/behaviour)
        set_tests_properties(dock-behaviour PROPERTIES TIMEOUT 60 ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software")
        add_test(NAME two-screens COMMAND ${NEETECHS_QMLTESTRUNNER} -import ${NEETECHS_UI_QML_DIR}
            -input ${CMAKE_CURRENT_SOURCE_DIR}/tests/qml/screens)
        set_tests_properties(two-screens PROPERTIES TIMEOUT 60 ENVIRONMENT
            "QT_QPA_PLATFORM=offscreen:configfile=${CMAKE_CURRENT_SOURCE_DIR}/tests/qml/screens/sharp-second.json;QT_QUICK_BACKEND=software")
    endif()
    find_program(NEETECHS_PYTHON NAMES python3)
    if(NEETECHS_PYTHON)
        add_test(NAME system-appearance COMMAND ${NEETECHS_PYTHON} -B
            ${CMAKE_CURRENT_SOURCE_DIR}/scripts/generate-system-appearance.py --check)
    endif()
    add_test(NAME gallery-large-text COMMAND design-gallery-test 360 640 dark ltr ${CMAKE_BINARY_DIR}/gallery-large-text.png 1.5)
endif()
