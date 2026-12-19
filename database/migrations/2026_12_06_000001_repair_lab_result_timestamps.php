<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('lab_requests', 'resulted_at')) {
            Schema::table('lab_requests', function (Blueprint $table) {
                $table->timestamp('resulted_at')->nullable();
            });
        }

        if (! Schema::hasColumn('lab_requests', 'critical_communicated_at')) {
            Schema::table('lab_requests', function (Blueprint $table) {
                $table->timestamp('critical_communicated_at')->nullable();
            });
        }
    }

    public function down(): void
    {
        // The lab workflow migration owns these columns.
    }
};
