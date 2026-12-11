<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rental_addons', function (Blueprint $table) {
            $table->foreignId('addon_id')
                ->nullable()
                ->after('rental_item_id')
                ->constrained('addons')
                ->nullOnDelete();
            $table->unsignedInteger('quantity')->default(1)->after('price');
            $table->decimal('unit_price', 10, 2)->nullable()->after('quantity');
            $table->string('price_type', 20)->nullable()->after('unit_price');
        });
    }

    public function down(): void
    {
        Schema::table('rental_addons', function (Blueprint $table) {
            $table->dropForeign(['addon_id']);
            $table->dropColumn(['addon_id', 'quantity', 'unit_price', 'price_type']);
        });
    }
};
