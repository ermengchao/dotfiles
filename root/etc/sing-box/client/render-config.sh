#!/bin/sh
set -eu

use_orb=false
if [ "${1:-}" = --orb ]; then
    use_orb=true
    shift
fi

if [ "$#" -lt 1 ]; then
    printf 'Usage: sh %s [--orb] OUTPUT [chezmoi options...]\n' "$0" >&2
    exit 2
fi

case "$1" in
    /*) output=$1 ;;
    *) output=$PWD/$1 ;;
esac
shift

if [ -d "$output" ]; then
    printf 'Output must be a file: %s\n' "$output" >&2
    exit 2
fi

client_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
source_dir=$(CDPATH='' cd -- "$client_dir/../../.." && pwd -P)

umask 077
scratch=$(mktemp -d "${TMPDIR:-/tmp}/sing-box-client.XXXXXXXX")
merged=
trap 'rm -rf -- "$scratch"; if [ -n "$merged" ]; then rm -f -- "$merged"; fi' EXIT
trap 'exit 1' HUP INT TERM
fragments=$scratch/fragments
mkdir "$fragments"

for fragment in "$client_dir"/*.json "$client_dir"/*.json.tmpl; do
    [ -f "$fragment" ] || continue
    name=${fragment##*/}
    case "$name" in
        *.tmpl)
            chezmoi --source "$source_dir" execute-template "$@" --file "$fragment" \
                > "$fragments/${name%.tmpl}"
            ;;
        *) cp -- "$fragment" "$fragments/$name" ;;
    esac
done

merged=$(mktemp "$output.XXXXXXXX")
if [ "$use_orb" = true ]; then
    archive=$scratch/fragments.tar
    COPYFILE_DISABLE=1 tar --format=ustar -cf "$archive" -C "$fragments" .
    orb_script=$(cat <<'SH'
set -eu
umask 077
scratch=$(mktemp -d)
trap "rm -rf -- \"\$scratch\"" EXIT
trap "exit 1" HUP INT TERM
mkdir "$scratch/fragments"
tar -xf - -C "$scratch/fragments"
sing-box merge -C "$scratch/fragments" "$scratch/config.json" >/dev/null
sing-box check -c "$scratch/config.json" >&2
cat "$scratch/config.json"
SH
    )
    ssh -o BatchMode=yes -o ConnectTimeout=10 orb "sh -c '$orb_script'" < "$archive" > "$merged"
else
    sing-box merge -C "$fragments" "$merged" >/dev/null
    sing-box check -c "$merged"
fi
mv -f -- "$merged" "$output"
printf '%s\n' "$output"
