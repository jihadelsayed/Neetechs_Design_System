#!/bin/sh
# Stage a signed Debian 13 AMD64 repository snapshot locally. Never uploads.
# Do not deploy the result: it drops every other product. Publish with Neetechs_OS/packaging/apt.
# Input: one reviewed runtime/appearance/dev set from the qualified amd64 directory.
# Usage: sh packaging/create-apt-repo.sh DEB_DIR NEW_REPO_DIR SIGNING_FINGERPRINT
set -eu
umask 022
input=$(cd "${1:?DEB_DIR required}" && pwd)
out=${2:?NEW_REPO_DIR required}
key=${3:?GPG signing fingerprint required}
case "$key" in *[!0-9a-fA-F]*|'') echo "Use a full GPG fingerprint" >&2; exit 2;; esac
[ "${#key}" -eq 40 ] || { echo "Use a full 40-character GPG fingerprint" >&2; exit 2; }
[ ! -e "$out" ] || { echo "Output directory must be new" >&2; exit 2; }
command -v apt-ftparchive >/dev/null
command -v dpkg-deb >/dev/null
command -v gpg >/dev/null
gpg --list-secret-keys "$key" >/dev/null
# Require precisely one matched amd64 runtime/dev pair; arm64 is not promoted without native qualification.
set -- "$input"/neetechs-ui-qml_*_amd64.deb
[ "$#" -eq 1 ] && [ -f "$1" ] || { echo "Expected one runtime package" >&2; exit 2; }
runtime=$1
set -- "$input"/neetechs-ui-dev_*_amd64.deb
[ "$#" -eq 1 ] && [ -f "$1" ] || { echo "Expected one development package" >&2; exit 2; }
dev=$1
set -- "$input"/neetechs-ui-appearance_*_amd64.deb
[ "$#" -eq 1 ] && [ -f "$1" ] || { echo "Expected one appearance package" >&2; exit 2; }
appearance=$1
[ "$(dpkg-deb -f "$appearance" Package)" = neetechs-ui-appearance ]
[ "$(dpkg-deb -f "$appearance" Architecture)" = amd64 ]
[ "$(dpkg-deb -f "$runtime" Version)" = "$(dpkg-deb -f "$appearance" Version)" ]
[ "$(dpkg-deb -f "$runtime" Package)" = neetechs-ui-qml ]
[ "$(dpkg-deb -f "$dev" Package)" = neetechs-ui-dev ]
[ "$(dpkg-deb -f "$runtime" Architecture)" = amd64 ]
[ "$(dpkg-deb -f "$dev" Architecture)" = amd64 ]
[ "$(dpkg-deb -f "$runtime" Version)" = "$(dpkg-deb -f "$dev" Version)" ]
mkdir -p "$out/pool/main/n/neetechs-ui" "$out/dists/trixie/main/binary-amd64"
cp "$runtime" "$appearance" "$dev" "$out/pool/main/n/neetechs-ui/"
cd "$out"
apt-ftparchive packages pool > dists/trixie/main/binary-amd64/Packages
gzip -n -c dists/trixie/main/binary-amd64/Packages > dists/trixie/main/binary-amd64/Packages.gz
release=$(mktemp)
trap 'rm -f "$release"' EXIT
apt-ftparchive -o APT::FTPArchive::Release::Origin=Neetechs \
  -o APT::FTPArchive::Release::Label=Neetechs \
  -o APT::FTPArchive::Release::Suite=trixie \
  -o APT::FTPArchive::Release::Codename=trixie \
  -o APT::FTPArchive::Release::Architectures=amd64 \
  -o APT::FTPArchive::Release::Components=main release dists/trixie > "$release"
cp "$release" dists/trixie/Release
gpg --local-user "$key" --output dists/trixie/InRelease --clearsign dists/trixie/Release
gpg --local-user "$key" --output dists/trixie/Release.gpg --armor --detach-sign dists/trixie/Release
gpg --export "$key" > neetechs-archive-keyring.gpg
test -s neetechs-archive-keyring.gpg
gpgv --keyring "$(pwd)/neetechs-archive-keyring.gpg" dists/trixie/InRelease
echo "Signed candidate prepared. Verify in clean Debian; no hosting or upload was performed."
