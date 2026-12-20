# Minimal docker-compose-file

## Start

Run `task BaseExampleStart` (or shorter: `task beu`) from the repository-base-folder.

## Access

The website is then reachable at `https://localhost:443`. The container uses the development-certificate of the
product, which is not trusted publicly, so the browser asks whether the certificate should be accepted.

## Maintenance-mode

Create the file `Volumes/worldexplorerc/Configuration/MaintenanceMode.enabled` to let the container serve the
maintenance-page instead of the website, and delete it to serve the website again.

## Stop

Run `task BaseExampleStop` (or shorter: `task bed`) from the repository-base-folder.
