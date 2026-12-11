FROM mcr.microsoft.com/playwright/python:v1.66.0-noble@sha256:32b42101e8c7e01caef809e7211a7114be177e3ebf4ebc68220fe66d2d316f9a
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 9222

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD test -f /proc/self/status || exit 1

USER root

CMD ["tail", "-f", "/dev/null"]
