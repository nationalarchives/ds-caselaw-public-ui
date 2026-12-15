"""
Base settings to build other settings files upon.
"""

import datetime
from pathlib import Path

import django
import environ

ROOT_DIR = Path(__file__).resolve(strict=True).parent.parent.parent
# ds_judgements_public_ui/
APPS_DIR = ROOT_DIR / "ds_judgements_public_ui"
env = environ.Env()

READ_DOT_ENV_FILE = env.bool("DJANGO_READ_DOT_ENV_FILE", default=True)
if READ_DOT_ENV_FILE:
    # OS environment variables take precedence over variables from .env
    env.read_env(str(ROOT_DIR / ".env"))

# GENERAL
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#debug
DEBUG = env.bool("DJANGO_DEBUG", default=False)
# https://docs.djangoproject.com/en/dev/ref/settings/#secret-key
if env("SECRET_KEY", default=None):
    SECRET_KEY = env("SECRET_KEY")
# Presentation / default display timezone (UK local time, including BST).
# Datetimes are still stored and exchanged in UTC when USE_TZ is True.
# http://en.wikipedia.org/wiki/List_of_tz_zones_by_name
TIME_ZONE = "Europe/London"
# https://docs.djangoproject.com/en/dev/ref/settings/#site-id
SITE_ID = 1
# https://docs.djangoproject.com/en/dev/ref/settings/#use-l10n
USE_L10N = True
# https://docs.djangoproject.com/en/dev/ref/settings/#use-tz
# Keep True so the database and aware datetimes remain UTC on the storage layer.
USE_TZ = True

# DATABASES
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#databases
DATABASES = {"default": env.db("DATABASE_URL", default="sqlite://")}
DATABASES["default"]["ATOMIC_REQUESTS"] = True
# https://docs.djangoproject.com/en/stable/ref/settings/#std:setting-DEFAULT_AUTO_FIELD
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# URLS
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#root-urlconf
ROOT_URLCONF = "config.urls"
# https://docs.djangoproject.com/en/dev/ref/settings/#wsgi-application
WSGI_APPLICATION = "config.wsgi.application"
STORYBOOK_CORS_ALLOWED_ORIGINS = env.list(
    "STORYBOOK_CORS_ALLOWED_ORIGINS",
    default=[
        "http://localhost:6006",
        "http://127.0.0.1:6006",
        "https://nationalarchives.github.io",
    ],
)

# APPS
# ------------------------------------------------------------------------------
DJANGO_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    # "django.contrib.sites",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.humanize",
    "django.contrib.admin",
    # "django.forms",
]

THIRD_PARTY_APPS = [
    "waffle",
    "crispy_forms",
    "crispy_forms_gds",
    "django_vite",
]

LOCAL_APPS = [
    # Your stuff: custom apps go here
    "judgments.apps.JudgmentsConfig",
    "transactional_licence_form.apps.TransactionalLicenceFormConfig",
]
# https://docs.djangoproject.com/en/dev/ref/settings/#installed-apps
INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

# MIGRATIONS
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#migration-modules
MIGRATION_MODULES = {"sites": "ds_judgements_public_ui.contrib.sites.migrations"}

# AUTHENTICATION
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#authentication-backends
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",
]
# https://docs.djangoproject.com/en/dev/ref/settings/#auth-user-model
# AUTH_USER_MODEL = "users.User"
# https://docs.djangoproject.com/en/dev/ref/settings/#login-redirect-url
LOGIN_REDIRECT_URL = "users:redirect"
# https://docs.djangoproject.com/en/dev/ref/settings/#login-url
LOGIN_URL = "account_login"

# PASSWORDS
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#password-hashers
PASSWORD_HASHERS = [
    # https://docs.djangoproject.com/en/dev/topics/auth/passwords/#using-argon2-with-django
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
    "django.contrib.auth.hashers.BCryptSHA256PasswordHasher",
]
# https://docs.djangoproject.com/en/dev/ref/settings/#auth-password-validators
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# MIDDLEWARE
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#middleware
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "config.middleware.CacheHeaderMiddleware",
    "config.middleware.LinkHeaderMiddleware",
    "config.middleware.RobotsTagMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.common.BrokenLinkEmailsMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "rollbar.contrib.django.middleware.RollbarNotifierMiddleware",
    "config.middleware.FeedbackLinkMiddleware",
    "config.middleware.LicensingEmailAddressMiddleware",
    "config.middleware.StructuredBreadcrumbsMiddleware",
    "waffle.middleware.WaffleMiddleware",
]

STORAGES = {
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    }
}

# STATIC
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#static-root
STATIC_ROOT = str(ROOT_DIR / "staticfiles")
# https://docs.djangoproject.com/en/dev/ref/settings/#static-url
STATIC_URL = "/static/"
# https://docs.djangoproject.com/en/dev/ref/contrib/staticfiles/#std:setting-STATICFILES_DIRS
STATICFILES_DIRS = [str(APPS_DIR / "static")]
# https://docs.djangoproject.com/en/dev/ref/contrib/staticfiles/#staticfiles-finders
STATICFILES_FINDERS = [
    "django.contrib.staticfiles.finders.FileSystemFinder",
    "django.contrib.staticfiles.finders.AppDirectoriesFinder",
]

VITE_DEV_SERVER_ENABLED = env.bool("VITE_DEV_SERVER_ENABLED", default=False)

DJANGO_VITE = {
    "default": {
        "dev_mode": VITE_DEV_SERVER_ENABLED,
        "dev_server_host": env("VITE_DEV_SERVER_HOST", default="localhost"),
        "dev_server_port": env.int("VITE_DEV_SERVER_PORT", default=5173),
        "manifest_path": str(APPS_DIR / "static" / "manifest.json"),
        "static_url_prefix": "../" if VITE_DEV_SERVER_ENABLED else "",
    }
}

# MEDIA
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#media-root
MEDIA_ROOT = str(APPS_DIR / "media")
# https://docs.djangoproject.com/en/dev/ref/settings/#media-url
MEDIA_URL = "/media/"

# TEMPLATES
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#templates
TEMPLATES = [
    {
        # https://docs.djangoproject.com/en/dev/ref/settings/#std:setting-TEMPLATES-BACKEND
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "NAME": "django",
        # https://docs.djangoproject.com/en/dev/ref/settings/#dirs
        "DIRS": [str(APPS_DIR / "templates"), django.__path__[0] + "/forms/templates"],
        # https://docs.djangoproject.com/en/dev/ref/settings/#app-dirs
        "APP_DIRS": True,
        "OPTIONS": {
            "debug": DEBUG,
            # https://docs.djangoproject.com/en/dev/ref/settings/#template-context-processors
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.template.context_processors.media",
                "django.template.context_processors.static",
                "django.template.context_processors.tz",
                "django.contrib.messages.context_processors.messages",
                "judgments.context_processors.cookie_consent",
                "judgments.context_processors.cookie_settings",
                "judgments.context_processors.environment",
            ],
        },
    },
    {
        "BACKEND": "django.template.backends.jinja2.Jinja2",
        "NAME": "jinja",
        "DIRS": [str(APPS_DIR / "templates"), str(ROOT_DIR / "transactional_licence_form/templates")],
        "APP_DIRS": False,
        "OPTIONS": {
            "environment": "judgments.jinja.environment",
            "auto_reload": DEBUG,
            "context_processors": [
                "django.template.context_processors.request",
                "judgments.context_processors.cookie_consent",
                "judgments.context_processors.cookie_settings",
                "judgments.context_processors.environment",
            ],
            "extensions": ["waffle.jinja.WaffleExtension"],
        },
    },
]

CRISPY_ALLOWED_TEMPLATE_PACKS = ["gds"]
CRISPY_TEMPLATE_PACK = "gds"

# https://docs.djangoproject.com/en/dev/ref/settings/#form-renderer
FORM_RENDERER = "django.forms.renderers.TemplatesSetting"

# FIXTURES
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#fixture-dirs
FIXTURE_DIRS = (str(APPS_DIR / "fixtures"),)

# SECURITY
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#session-cookie-httponly
SESSION_COOKIE_HTTPONLY = True
# https://docs.djangoproject.com/en/dev/ref/settings/#csrf-cookie-httponly
CSRF_COOKIE_HTTPONLY = True
# https://docs.djangoproject.com/en/dev/ref/settings/#secure-browser-xss-filter
SECURE_BROWSER_XSS_FILTER = True
# https://docs.djangoproject.com/en/dev/ref/settings/#x-frame-options
X_FRAME_OPTIONS = "DENY"
# https://docs.djangoproject.com/en/4.0/ref/settings/#secure-ssl-redirect
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", True)

# EMAIL
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#email-backend
EMAIL_BACKEND = env(
    "DJANGO_EMAIL_BACKEND",
    default="django.core.mail.backends.smtp.EmailBackend",
)
# https://docs.djangoproject.com/en/dev/ref/settings/#email-timeout
EMAIL_TIMEOUT = 5

# ADMIN
# ------------------------------------------------------------------------------
# Django Admin URL.
ADMIN_URL = "admin/"
# https://docs.djangoproject.com/en/dev/ref/settings/#admins
ADMINS: list[tuple[str, str]] = []
# https://docs.djangoproject.com/en/dev/ref/settings/#managers
MANAGERS = ADMINS

# LOGGING
# ------------------------------------------------------------------------------
# https://docs.djangoproject.com/en/dev/ref/settings/#logging
# See https://docs.djangoproject.com/en/dev/topics/logging for
# more details on how to customize your logging configuration.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"verbose": {"format": "%(levelname)s %(asctime)s %(module)s %(process)d %(thread)d %(message)s"}},
    "handlers": {
        "console": {
            "level": "DEBUG",
            "class": "logging.StreamHandler",
            "formatter": "verbose",
        }
    },
    "root": {"level": "INFO", "handlers": ["console"]},
}

# Your stuff...
# ------------------------------------------------------------------------------
APPEND_SLASH = False
WHITENOISE_MAX_AGE = 3600  # set Cache-Control header on static-served images
_BUILD_TIMESTAMP_FILE = ROOT_DIR / "BUILD_TIMESTAMP"
BUILD_TIMESTAMP = _BUILD_TIMESTAMP_FILE.read_text().strip() if _BUILD_TIMESTAMP_FILE.is_file() else "unknown"

MARKLOGIC_HOST = env("MARKLOGIC_HOST", default=None)
MARKLOGIC_USER = env("MARKLOGIC_USER", default=None)
MARKLOGIC_PASSWORD = env("MARKLOGIC_PASSWORD", default=None)
MARKLOGIC_USE_HTTPS = env("MARKLOGIC_USE_HTTPS", default=False)

# SMTP credentials for transaacitonal licence form delivery

TRANSACTIONAL_LICENCE_FROM_EMAIL = env("TRANSACTIONAL_LICENCE_FROM_EMAIL", default=None)
TRANSACTIONAL_LICENCE_DELIVERY_EMAIL = env("TRANSACTIONAL_LICENCE_DELIVERY_EMAIL", default=None)
TRANSACTIONAL_LICENCE_EMAIL_SUBJECT = env("TRANSACTIONAL_LICENCE_EMAIL_SUBJECT", default=None)
SES_SMTP_USERNAME = env("SES_SMTP_USERNAME", default=None)
SES_SMTP_PASSWORD = env("SES_SMTP_PASSWORD", default=None)
SES_SMTP_SERVER = env("SES_SMTP_SERVER", default=None)
SES_SMTP_PORT = env("SES_SMTP_PORT", default=None)

# This is the minimum year the site currently says it handles
MINIMUM_WARNING_YEAR = 2003
# Constant enforcing the minimum possible year a user can search for
MINIMUM_ALLOWED_YEAR = 1000

# The parser assigns this date when a judgment has no clear date or it cannot identify one.
# Judgments with this date are excluded from the Atom feed.
DUMMY_DATE = datetime.date(1000, 1, 1)
