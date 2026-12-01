<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Adds every extra column the hospital app needs to the users table.
// Each column is added only if it does not exist yet, so it is safe to run.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {

            if (!Schema::hasColumn('users', 'first_name')) {
                $table->string('first_name', 60)->nullable();
            }

            if (!Schema::hasColumn('users', 'middle_name')) {
                $table->string('middle_name', 60)->nullable();
            }

            if (!Schema::hasColumn('users', 'last_name')) {
                $table->string('last_name', 60)->nullable();
            }

            if (!Schema::hasColumn('users', 'phone')) {
                $table->string('phone', 20)->nullable();
            }

            if (!Schema::hasColumn('users', 'is_active')) {
                $table->boolean('is_active')->default(true);
            }

            if (!Schema::hasColumn('users', 'last_login_at')) {
                $table->timestamp('last_login_at')->nullable();
            }

        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'first_name',
                'middle_name',
                'last_name',
                'phone',
                'is_active',
                'last_login_at',
            ]);
        });
    }
};