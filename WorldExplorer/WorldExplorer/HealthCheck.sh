#!/bin/bash
set -o errexit

#the health-check asks the route which the maintenance-mode does not switch off (see nginx.loadings-settings.conf):
#a website which is deliberately in maintenance-mode is doing what it was told to do and is not an unhealthy container.
curl --fail --silent --show-error "http://127.0.0.1:8080/HealthCheck"
