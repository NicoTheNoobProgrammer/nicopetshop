<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Category;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create Admin
        User::create([
            'name' => 'Admin',
            'email' => 'admin@nicopetshop.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
            'phone' => '09171234567',
        ]);

        // Create Riders
        $riders = [
            ['name' => 'Juan Rider', 'email' => 'rider1@nicopetshop.com', 'phone' => '09181111111'],
            ['name' => 'Pedro Rider', 'email' => 'rider2@nicopetshop.com', 'phone' => '09182222222'],
            ['name' => 'Marco Rider', 'email' => 'rider3@nicopetshop.com', 'phone' => '09183333333'],
        ];

        foreach ($riders as $rider) {
            User::create([
                'name' => $rider['name'],
                'email' => $rider['email'],
                'password' => bcrypt('password123'),
                'role' => 'rider',
                'phone' => $rider['phone'],
                'is_available' => true,
                'latitude' => 14.5995 + (rand(-100, 100) / 10000),
                'longitude' => 120.9842 + (rand(-100, 100) / 10000),
            ]);
        }

        // Create a sample customer
        User::create([
            'name' => 'Sample Customer',
            'email' => 'customer@nicopetshop.com',
            'password' => bcrypt('password123'),
            'role' => 'customer',
            'phone' => '09191234567',
            'address' => '123 Pet Street, Manila, Philippines',
        ]);

        // Create Categories
        $categories = [
            ['name' => 'Dog Food', 'slug' => 'dog-food', 'description' => 'Premium dog food and treats'],
            ['name' => 'Cat Food', 'slug' => 'cat-food', 'description' => 'Delicious cat food and treats'],
            ['name' => 'Pet Accessories', 'slug' => 'pet-accessories', 'description' => 'Toys, collars, leashes and more'],
            ['name' => 'Pet Health', 'slug' => 'pet-health', 'description' => 'Vitamins, supplements and grooming'],
            ['name' => 'Aquarium', 'slug' => 'aquarium', 'description' => 'Fish food, tanks and accessories'],
            ['name' => 'Bird Supplies', 'slug' => 'bird-supplies', 'description' => 'Bird food, cages and accessories'],
        ];

        foreach ($categories as $category) {
            Category::create($category);
        }
    }
}
