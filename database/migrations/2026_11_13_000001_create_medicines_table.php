<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The pharmacy's stock. The same medicine can appear more than once
// with different expiry dates (different batches).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('medicines', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('category', 60)->nullable();
            $table->decimal('unit_price', 10, 2)->default(0);       // Birr
            $table->unsignedInteger('stock')->default(0);
            $table->unsignedInteger('low_stock_level')->default(10);
            $table->date('expiry_date')->nullable();
            $table->timestamps();
            $table->softDeletes();                                   // "delete" hides it, history stays

            $table->index('name');
            $table->index('expiry_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('medicines');
    }
};
