#!/bin/sh
set -e

# Salin .env jika belum ada
if [ ! -f /var/www/html/.env ]; then
    echo "Creating .env from .env.example..."
    cp /var/www/html/.env.example /var/www/html/.env
fi

# Pastikan dependencies composer terinstal
if [ ! -f /var/www/html/vendor/autoload.php ]; then
    echo "Installing Composer dependencies (first time)..."
    composer install --no-interaction --prefer-dist
fi

# Generate APP_KEY otomatis jika belum ada
if ! grep -q "APP_KEY=base64:" /var/www/html/.env 2>/dev/null; then
    echo "Generating Application Key..."
    php artisan key:generate --force || true
fi

# Pastikan file pada disk public dapat diakses melalui web server.
php artisan storage:link || true

# Terapkan migrasi yang belum jalan. `--force` wajib karena APP_ENV produksi
# menolak migrasi tanpa konfirmasi; tanpa langkah ini deploy baru akan jalan
# dengan skema lama dan gagal saat query.
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    php artisan migrate --force || echo "PERINGATAN: migrate gagal, periksa koneksi database." >&2
fi

# Jalankan command utama
exec "$@"
