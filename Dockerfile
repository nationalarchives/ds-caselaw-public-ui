ARG PYTHON_VERSION=3.15-slim-bookworm@sha256:703fe652e2a2e47adbeaad9e7513221004a80f013c7c2e01a5ddccf2854c43cc

# define an alias for the specfic python version used in this file.
FROM python:${PYTHON_VERSION} AS python

# renovate: suite=bookworm depName=libpq5
ENV LIBPQ5_VERSION="15.18-0+deb12u1"
# renovate: suite=bookworm depName=libpq-dev
ENV LIBPQ_DEV_VERSION="15.18-0+deb12u1"

# Python build stage (shared by both local and production)
FROM python AS python-build-stage

ARG BUILD_ENVIRONMENT=production

# Install apt packages for building
RUN apt-get update && apt-get install --no-install-recommends -y \
  # dependencies for building Python packages
  build-essential=12.9 \
  # psycopg2 dependencies
  libpq5=${LIBPQ5_VERSION} \
  libpq-dev=${LIBPQ_DEV_VERSION} \
  # WeasyPrint dependencies
  weasyprint=57.2-1 \
  python3-cffi=1.15.1-5 \
  python3-brotli=1.0.9-2+deb12u1 \
  libpango-1.0-0=1.50.12+ds-1 \
  libpangoft2-1.0-0=1.50.12+ds-1 \
  && rm -rf /var/lib/apt/lists/*

# Requirements are installed here to ensure they will be cached.
COPY ./requirements .

# Create Python Dependency and Sub-Dependency Wheels.
RUN pip wheel --wheel-dir /usr/src/app/wheels  \
  -r ${BUILD_ENVIRONMENT}.txt


# Shared runtime stage (common dependencies for both local and production)
FROM python AS python-runtime-stage

ARG APP_HOME=/app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

WORKDIR ${APP_HOME}

# Install runtime system dependencies (shared by both local and production)
RUN apt-get update && apt-get install --no-install-recommends -y \
  # psycopg2 dependencies
  libpq5=${LIBPQ5_VERSION} \
  libpq-dev=${LIBPQ_DEV_VERSION} \
  # WeasyPrint dependencies
  weasyprint=57.2-1 \
  python3-cffi=1.15.1-5 \
  python3-brotli=1.0.9-2+deb12u1 \
  libpango-1.0-0=1.50.12+ds-1 \
  libpangoft2-1.0-0=1.50.12+ds-1 \
  && rm -rf /var/lib/apt/lists/*

# Copy python dependency wheels from python-build-stage
COPY --from=python-build-stage /usr/src/app/wheels  /wheels/

# Install python dependencies
RUN pip install --no-cache-dir --no-index --find-links=/wheels/ /wheels/* \
  && rm -rf /wheels/


# Local development stage
FROM python-runtime-stage AS python-local-stage

ARG APP_HOME=/app

ARG BUILD_ENVIRONMENT=local
ENV BUILD_ENV=${BUILD_ENVIRONMENT}

# Install additional development and debugging tools
RUN apt-get update && apt-get install --no-install-recommends -y \
  fonts-liberation=1:1.07.4-11 \
  lldb=1:14.0-55.7~deb12u1 \
  procps=2:4.0.2-3 \
  libcap2-bin=1:2.66-4+deb12u3+b1 \
  && rm -rf /var/lib/apt/lists/*

# Copy application code to WORKDIR
COPY . ${APP_HOME}

# Run as root for local development (no permission issues with volume mounts)
# Do nothing forever (use 'docker compose exec' to run commands)
CMD ["tail", "-f", "/dev/null"]


FROM python AS assets-build-stage

ARG APP_HOME=/app

ARG NODEJS_VERSION="22.23.4-1nodesource1"

WORKDIR ${APP_HOME}

RUN apt-get update && apt-get install --no-install-recommends -y \
  curl \
  && rm -rf /var/lib/apt/lists/*

# Install Node.js and clean up in one layer
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
  && apt-get install --no-install-recommends -y nodejs=${NODEJS_VERSION} \
  && apt-get purge -y --auto-remove -o APT::AutoRemove::RecommendsImportant=false \
  && rm -rf /var/lib/apt/lists/*

COPY package-lock.json package.json ./
RUN npm ci --engine-strict=true

COPY vite.config.mjs vite.inline.config.mjs ./
COPY ./ds_judgements_public_ui ./ds_judgements_public_ui
RUN npm run build


# Production stage
FROM python-runtime-stage AS python-production-stage

ARG APP_HOME=/app

ARG BUILD_ENVIRONMENT=production
ENV BUILD_ENV=${BUILD_ENVIRONMENT}

# Create non-root user for production
RUN addgroup --system django \
  && adduser --system --ingroup django --home /home/django django

# Copy application code (owned by root)
COPY . ${APP_HOME}
COPY --from=assets-build-stage /app/ds_judgements_public_ui/static ${APP_HOME}/ds_judgements_public_ui/static

# Copy and prepare production scripts (owned by root)
COPY ./compose/docker/entrypoint /entrypoint
RUN sed -i 's/\r$//g' /entrypoint
RUN chmod +x /entrypoint

COPY ./compose/docker/start /start
RUN sed -i 's/\r$//g' /start
RUN chmod +x /start

# Grant django user write access to directories written at runtime:
# - media/logs: application data
# - staticfiles: collectstatic outputs
RUN mkdir -p ${APP_HOME}/media ${APP_HOME}/logs ${APP_HOME}/staticfiles \
  && chown -R django:django \
    ${APP_HOME}/media \
    ${APP_HOME}/logs \
    ${APP_HOME}/staticfiles

RUN date -u +"%Y-%m-%dT%H:%M:%SZ" > ${APP_HOME}/BUILD_TIMESTAMP

# Run as non-root user in production
# User can write to media/logs/staticfiles but cannot modify application code
USER django

ENTRYPOINT ["/entrypoint"]

EXPOSE 5000

CMD ["/start"]
