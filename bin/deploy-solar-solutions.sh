#!/bin/sh
# Release the independent solar landing page only, preserving all other production files.
set -eu
umask 077
release_source=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd -P)
release_target=/home/tegwf0aqgwek/public_html
[ "$release_source" = /home/tegwf0aqgwek/repositories/dentweb_re_release ] || { echo 'Deployment refused: wrong clean checkout.' >&2; exit 1; }
[ -d "$release_target/includes" ] && [ -d "$release_target/assets/css" ]
[ -f "$release_target/images/Logopngsmallest.png" ] && [ -f "$release_target/images/marketing/solar-solutions-illustration.png" ]
release_files='solar-solutions/index.html
solar-solutions/style.css
solar-solutions/model.js
solar-solutions/planner.js
solar-solutions/logos/aps.png
solar-solutions/logos/bob.png
solar-solutions/logos/gvt.png
solar-solutions/logos/jreda.png
solar-solutions/logos/dwsd.png
solar-solutions/logos/jjm.png
solar-solutions/logos/jbvnl.png
solar-solutions/logos/pmsg.png
solar-solutions/logos/jharkhand.webp'
for dir in solar-solutions solar-solutions/logos; do
    [ ! -L "$release_target/$dir" ] || { echo "Deployment refused: symlink $dir" >&2; exit 1; }
    [ ! -e "$release_target/$dir" ] || [ -d "$release_target/$dir" ]
done
for release_file in $release_files; do
    [ -f "$release_source/$release_file" ] && [ ! -L "$release_source/$release_file" ]
    [ ! -L "$release_target/$release_file" ]
    [ ! -e "$release_target/$release_file" ] || [ -f "$release_target/$release_file" ]
done
release_backup=$(mktemp -d /home/tegwf0aqgwek/solar-solutions-release-backup.XXXXXXXX)
for release_file in $release_files; do
    if [ -f "$release_target/$release_file" ]; then
        mkdir -p "$release_backup/$(dirname "$release_file")"
        cp -p "$release_target/$release_file" "$release_backup/$release_file"
    else
        printf '%s\n' "$release_file" >> "$release_backup/new-files.txt"
    fi
done
for dir in solar-solutions solar-solutions/logos; do
    [ -d "$release_target/$dir" ] || mkdir -m 0755 "$release_target/$dir"
done
# Copy only this explicit whitelist; each replacement uses a temp file in the destination directory.
release_tmp=''
trap '[ -z "$release_tmp" ] || rm -f "$release_tmp"' EXIT HUP INT TERM
for release_file in $release_files; do
    [ ! -L "$release_target/$release_file" ]
    release_tmp=$(mktemp "$release_target/$(dirname "$release_file")/.solar-release.XXXXXXXX")
    cp "$release_source/$release_file" "$release_tmp"
    chmod 0644 "$release_tmp"
    mv -f "$release_tmp" "$release_target/$release_file"
    release_tmp=''
done
for release_file in $release_files; do
    cmp -s "$release_source/$release_file" "$release_target/$release_file"
done
printf 'Solar solutions release verified. Backup: %s\n' "$release_backup"
