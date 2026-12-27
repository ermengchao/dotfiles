#!/usr/bin/env fish

set -l port (chezmoi execute-template '{{ .ports.moviepilot.port }}')
set -lx MP_TOKEN (chezmoi execute-template '{{ onepasswordRead "op://Development/MoviePilot/api token" }}')

set -l api_url "http://127.0.0.1:$port/api/v1/system/setting"

set -l Downloaders '{{ includeTemplate "dot_config/moviepilot/downloaders.json.tmpl" . }}'
set -l Directories '{{ include "dot_config/moviepilot/directories.json" }}'
set -l MediaServers '{{ includeTemplate "dot_config/moviepilot/mediaservers.json.tmpl" . }}'

for key in Downloaders Directories MediaServers
    chezmoi execute-template "$$key" |
        curl -fsS \
            --noproxy '*' \
            --variable %MP_TOKEN \
            --expand-header 'X-API-KEY: {{MP_TOKEN}}' \
            --json @- \
            "$api_url/$key" |
        jq -e '.success == true' >/dev/null
    or exit 1

    echo "Imported $key"
end
