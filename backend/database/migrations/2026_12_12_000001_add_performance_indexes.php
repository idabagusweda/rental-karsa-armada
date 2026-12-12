<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add indexes for the queries that run on every catalog load, checkout,
     * payment verification, and notification poll.
     */
    public function up(): void
    {
        Schema::table('rental_items', function (Blueprint $table) {
            // Availability check: vehicle + status + overlapping range.
            $table->index(
                ['vehicle_id', 'status', 'start_date', 'end_date'],
                'rental_items_availability_index'
            );
        });

        Schema::table('payments', function (Blueprint $table) {
            // Payment rules and admin queues filter by rental + status + type.
            $table->index(['rental_id', 'status', 'payment_type'], 'payments_rental_status_type_index');
        });

        Schema::table('notifications', function (Blueprint $table) {
            // Unread badge polls read_at per user.
            $table->index(['notifiable_type', 'notifiable_id', 'read_at'], 'notifications_unread_index');
        });

        Schema::table('rentals', function (Blueprint $table) {
            // Customer history and admin queues sort by created_at.
            $table->index(['user_id', 'created_at'], 'rentals_user_created_index');
            $table->index(['status', 'created_at'], 'rentals_status_created_index');
        });
    }

    public function down(): void
    {
        Schema::table('rental_items', function (Blueprint $table) {
            $table->dropIndex('rental_items_availability_index');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex('payments_rental_status_type_index');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->dropIndex('notifications_unread_index');
        });

        Schema::table('rentals', function (Blueprint $table) {
            $table->dropIndex('rentals_user_created_index');
            $table->dropIndex('rentals_status_created_index');
        });
    }
};
