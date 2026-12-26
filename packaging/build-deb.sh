#!/bin/sh
# Builds neetechs-ui-qml, neetechs-ui-appearance and neetechs-ui-dev with dpkg-deb. Never installs or publishes.
#   sh packaging/build-deb.sh OUTPUT_DIR [amd64|arm64]
# The content has no compiled code; only the multiarch directory differs between architectures.
set -eu
src=$(cd "$(dirname "$0")/.." && pwd)
out=${1:?usage: build-deb.sh OUTPUT_DIR [amd64|arm64]}
arch=${2:-$(dpkg --print-architecture)}
case $arch in
    amd64) triplet=x86_64-linux-gnu ;;
    arm64) triplet=aarch64-linux-gnu ;;
    *) echo "unsupported architecture: $arch" >&2; exit 2 ;;
esac
version=$(sed -n 's/^project(NeetechsUI VERSION \([0-9.]*\).*/\1/p' "$src/CMakeLists.txt" | tr -d '\r')-1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
umask 022
mkdir -p "$out"

python3 -B "$src/scripts/generate-system-appearance.py" --check
cmake -S "$src" -B "$work/build" -DBUILD_TESTING=OFF -DCMAKE_INSTALL_PREFIX=/usr -DCMAKE_INSTALL_LIBDIR="lib/$triplet" >/dev/null
cmake --build "$work/build" >/dev/null
DESTDIR="$work/root" cmake --install "$work/build" >/dev/null
test -f "$work/root/usr/share/neetechs-ui/translations/neetechs_ui_ar.qm" || { echo "translations missing (install qt6-l10n-tools)" >&2; exit 1; }

pack() {
    name=$1; depends=$2; recommends=$3; summary=$4; shift 4
    dir="$work/$name"
    for path in "$@"; do
        mkdir -p "$dir/$(dirname "$path")"
        cp -r "$work/root/$path" "$dir/$path"
    done
    mkdir -p "$dir/DEBIAN" "$dir/usr/share/doc/$name"
    tr -d '\r' < "$src/LICENSE" > "$dir/usr/share/doc/$name/copyright"
    find "$dir/usr" -type f -exec chmod 644 {} +
    find "$dir" -type d -exec chmod 755 {} +
    {
        echo "Package: $name"
        echo "Version: $version"
        echo "Architecture: $arch"
        echo "Maintainer: Neetechs <noreply@neetechs.com>"
        echo "Section: libs"
        echo "Priority: optional"
        echo "Depends: $depends"
        [ -z "$recommends" ] || echo "Recommends: $recommends"
        [ -z "${takes_over:-}" ] || { echo "Replaces: $takes_over"; echo "Breaks: $takes_over"; }
        echo "Installed-Size: $(du -sk "$dir/usr" | cut -f1)"
        echo "Homepage: https://github.com/jihadelsayed/Neetechs_Design_System"
        echo "Description: $summary"
    } > "$dir/DEBIAN/control"
    (cd "$dir" && find usr -type f -print0 | sort -z | xargs -0 md5sum > DEBIAN/md5sums)
    dpkg-deb --root-owner-group --build "$dir" "$out/${name}_${version}_${arch}.deb" >/dev/null
    echo "$out/${name}_${version}_${arch}.deb"
}

pack neetechs-ui-qml \
    "qml6-module-qtquick (>= 6.8), qml6-module-qtquick-controls, qml6-module-qtquick-effects, qml6-module-qtquick-templates, qml6-module-qtquick-window, qml6-module-qtqml-workerscript" \
    "breeze-icon-theme" "Neetechs design system components for Qt Quick (import Neetechs.UI)" \
    "usr/lib/$triplet/qt6/qml/Neetechs" "usr/share/neetechs-ui/translations"
# The dark and light schemes and the terminal scheme used to ship inside the Environment package.
takes_over="neetechs-environment (<< 0.3.6)"
pack neetechs-ui-appearance "breeze-gtk-theme, breeze-icon-theme, fonts-noto-core, fonts-noto-mono" \
    "kde-style-breeze" "Neetechs appearance for KDE, Qt and GTK applications" \
    "usr/share/color-schemes" "usr/share/konsole" "usr/share/org.kde.syntax-highlighting" "usr/share/themes" "usr/share/neetechs-ui/xdg"
takes_over=
pack neetechs-ui-dev "neetechs-ui-qml (= $version)" "" \
    "Neetechs design system CMake package and C++ tokens (Neetechs::UI)" \
    "usr/lib/$triplet/cmake/NeetechsUI" "usr/include/neetechs-ui"
