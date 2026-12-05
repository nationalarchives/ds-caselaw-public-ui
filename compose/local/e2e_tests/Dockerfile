FROM mcr.microsoft.com/playwright/python:v1.65.3-noble@sha256:59cd210e49bfff2705f50a78ee85563b73f2e2f8875808533c69a3f8d83063f1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 9222

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD test -f /proc/self/status || exit 1

USER root

CMD ["tail", "-f", "/dev/null"]
