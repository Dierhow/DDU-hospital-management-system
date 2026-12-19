<?php

namespace Tests\Unit;

use App\Models\User;
use Illuminate\Foundation\Auth\User as Authenticatable;
use PHPUnit\Framework\TestCase;

class UserModelTest extends TestCase
{
    public function test_user_model_is_available_to_laravel_authentication(): void
    {
        $user = new User;

        $this->assertInstanceOf(Authenticatable::class, $user);
        $this->assertSame('users', $user->getTable());

        $user->forceFill(['is_active' => 0]);
        $this->assertFalse($user->is_active);
    }

    public function test_staff_demographics_are_mass_assignable_and_age_is_cast_to_integer(): void
    {
        $user = new User([
            'age' => '42',
            'gender' => 'female',
        ]);

        $this->assertSame(42, $user->age);
        $this->assertSame('female', $user->gender);
    }
}
