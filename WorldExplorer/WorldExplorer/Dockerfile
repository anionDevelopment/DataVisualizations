ARG image_debian
FROM ${image_debian}
ARG CodeUnitVersion
LABEL version=${CodeUnitVersion}
RUN mkdir /Workspace && \
    mkdir /Workspace/Application && \
    mkdir /Workspace/Application/Frontend && \
    mkdir /Workspace/Application/Frontend/WebApplicationFiles && \
    mkdir /Workspace/Configuration && \
    mkdir /Workspace/Logs && \
    mkdir /Workspace/Other && \
    mkdir /Workspace/Other/Certificates && \
    mkdir /Workspace/Other/EntryPoint && \
    apt-get update && \
    apt-get install -y curl nginx && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /Workspace/Other/EntryPoint

ADD Other/Resources/DependentCodeUnits/WorldExplorerWebsite/BuildResult_WebApplication /Workspace/Application/Frontend/WebApplicationFiles
COPY Other/Resources/DevelopmentCertificate/DataVisualizationsDevelopmentCertificate.crt /Workspace/Other/Certificates
COPY Other/Resources/DevelopmentCertificate/DataVisualizationsDevelopmentCertificate.key /Workspace/Other/Certificates
COPY WorldExplorer/nginx.conf /Workspace/Application/Frontend
COPY WorldExplorer/nginx.loadings-settings.conf /Workspace/Application/Frontend

COPY WorldExplorer/EntryPoint.sh /Workspace/Other/EntryPoint
RUN chmod +x /Workspace/Other/EntryPoint/EntryPoint.sh
COPY WorldExplorer/HealthCheck.sh /Workspace/Other/EntryPoint
RUN chmod +x /Workspace/Other/EntryPoint/HealthCheck.sh

HEALTHCHECK --interval=30s --timeout=20s --start-period=2m CMD ./HealthCheck.sh

ENTRYPOINT ["./EntryPoint.sh"]
