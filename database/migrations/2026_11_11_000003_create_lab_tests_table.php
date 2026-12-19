<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// The list of tests a doctor can order. The laboratory processes them.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lab_tests', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('category', 40);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['category', 'name']);
        });

        $catalog = [
            'Blood' => [
                'Complete blood count (CBC)', 'Hemoglobin', 'ESR',
                'Blood group and Rh', 'Malaria smear',
            ],
            'Chemistry' => [
                'Fasting blood glucose', 'Random blood glucose', 'Creatinine',
                'Urea (BUN)', 'ALT (SGPT)', 'AST (SGOT)', 'Lipid profile',
            ],
            'Urine' => [
                'Urinalysis', 'Urine culture and sensitivity', 'Pregnancy test (urine)',
            ],
            'Stool' => [
                'Stool examination (ova and parasites)', 'Stool occult blood', 'Stool culture',
            ],
            'Microbiology' => [
                'Sputum AFB (TB)', 'Wound swab culture', 'Throat swab culture',
            ],
            'Serology' => [
                'HIV rapid test', 'Hepatitis B surface antigen (HBsAg)',
                'VDRL / RPR', 'Widal test', 'H. pylori antigen',
            ],
        ];

        $rows = [];
        foreach ($catalog as $category => $names) {
            foreach ($names as $name) {
                $rows[] = [
                    'name'       => $name,
                    'category'   => $category,
                    'is_active'  => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
        }

        DB::table('lab_tests')->insert($rows);
    }

    public function down(): void
    {
        Schema::dropIfExists('lab_tests');
    }
};
