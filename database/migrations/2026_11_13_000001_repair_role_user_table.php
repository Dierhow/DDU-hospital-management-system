<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('role_user')) {
            Schema::create('role_user', function (Blueprint $table) {
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
                $table->primary(['user_id', 'role_id']);
                $table->timestamps();
            });

            return;
        }

        $hasUserId = Schema::hasColumn('role_user', 'user_id');
        $hasRoleId = Schema::hasColumn('role_user', 'role_id');

        if (! $hasUserId || ! $hasRoleId) {
            Schema::table('role_user', function (Blueprint $table) use ($hasUserId, $hasRoleId) {
                if (! $hasUserId) {
                    $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
                }

                if (! $hasRoleId) {
                    $table->foreignId('role_id')->nullable()->constrained('roles')->cascadeOnDelete();
                }

                $table->unique(['user_id', 'role_id']);
            });
        }
    }

    public function down(): void
    {
        if (
            ! Schema::hasTable('role_user')
            || ! Schema::hasColumn('role_user', 'id')
            || ! Schema::hasColumn('role_user', 'user_id')
            || ! Schema::hasColumn('role_user', 'role_id')
        ) {
            return;
        }

        Schema::table('role_user', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'role_id']);
            $table->dropConstrainedForeignId('role_id');
            $table->dropConstrainedForeignId('user_id');
        });
    }
};
