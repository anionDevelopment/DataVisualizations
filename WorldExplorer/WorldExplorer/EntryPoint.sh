#!/bin/bash

cd /Workspace/Application/Frontend
exec nginx -c /Workspace/Application/Frontend/nginx.conf -g "daemon off;"
