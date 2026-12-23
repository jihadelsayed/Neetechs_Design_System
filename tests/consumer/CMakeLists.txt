# Clean consumer of an installed Neetechs UI: find_package, the C++ tokens and "import Neetechs.UI".
cmake_minimum_required(VERSION 3.21)
project(NeetechsUIConsumer LANGUAGES CXX)
find_package(NeetechsUI 0.1 REQUIRED)
find_package(Qt6 REQUIRED COMPONENTS Gui Qml Quick)
add_executable(consumer main.cpp)
set_target_properties(consumer PROPERTIES CXX_STANDARD 17)
target_link_libraries(consumer PRIVATE Neetechs::UI Qt6::Gui Qt6::Qml Qt6::Quick)
