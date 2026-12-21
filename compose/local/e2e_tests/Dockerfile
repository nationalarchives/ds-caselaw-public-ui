FROM mcr.microsoft.com/playwright/python:v1.66.1-noble@sha256:3904b649889b853eb51d148a6d0aa07e6c3146d749ec99ec894d0c265143fb8c
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 9222

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD test -f /proc/self/status || exit 1

USER root

CMD ["tail", "-f", "/dev/null"]
