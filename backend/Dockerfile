FROM php:8.4-cli-alpine

# Install system dependencies and PHP extensions
RUN apk upgrade --no-cache \
    && apk add --no-cache \
    git \
    curl \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libxml2-dev \
    zip \
    unzip \
    icu-dev \
    oniguruma-dev \
    sqlite-dev \
    linux-headers \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo pdo_mysql pdo_sqlite mbstring bcmath intl opcache gd

# Get latest Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Set working directory
WORKDIR /var/www/html

# Create an unprivileged runtime user. Containers run as this user so an
# exploited process cannot write outside the application directory.
RUN addgroup -g 1000 -S app \
    && adduser -u 1000 -S app -G app

# Copy entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Ensure writable paths exist and belong to the runtime user before the bind
# mount from the host is applied.
RUN mkdir -p storage/framework/{cache,sessions,views} storage/logs bootstrap/cache \
    && chown -R app:app storage bootstrap/cache

# Do not advertise the PHP version in responses.
COPY php.ini /usr/local/etc/php/conf.d/zz-hardening.ini

EXPOSE 8000

# Run as the unprivileged user for both the entrypoint and the app server.
USER app

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]

# Start development server
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000", "--no-reload"]
