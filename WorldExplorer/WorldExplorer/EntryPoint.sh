#!/bin/bash
set -e

# Writes the configuration of the website (see runtime-configuration.ts of WorldExplorerWebsite) from the environment-variables
# of the container, so that one image can be used by every installation. The file is written once and nginx serves it for the
# folder of every language of the website (see nginx.loadings-settings.conf):
# - "ImprintUrl" (optional): the absolute http- or https-address of the imprint of the operator. If it is set, the menu of the
#   website contains a link to it; if it is not set, the menu contains no imprint.
# The address is checked before it is written, because it is inserted into a json-file: an address which contains a quote or a
# backslash would break that file, and an address which is not an http- or https-address would not lead to a website. A wrong
# address stops the container with an error instead of starting a website with a broken configuration.
runtime_configuration_file=/Workspace/Application/Frontend/RuntimeConfiguration.json
url_pattern='^https?://[^[:space:]"\\]+$'
if [ -z "${ImprintUrl}" ]; then
    imprint_url_value=null
elif [[ "${ImprintUrl}" =~ $url_pattern ]]; then
    imprint_url_value="\"${ImprintUrl}\""
else
    echo "The environment-variable \"ImprintUrl\" is not an absolute http- or https-address without spaces, quotes and backslashes: ${ImprintUrl}" >&2
    exit 1
fi
printf '{\n    "imprintUrl": %s\n}\n' "${imprint_url_value}" > "${runtime_configuration_file}"

cd /Workspace/Application/Frontend
exec nginx -c /Workspace/Application/Frontend/nginx.conf -g "daemon off;"
