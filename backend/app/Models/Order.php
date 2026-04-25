<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'order_number', 'customer_id', 'rider_id', 'status',
        'subtotal', 'delivery_fee', 'total',
        'shipping_address', 'shipping_lat', 'shipping_lng',
        'notes', 'delivered_at',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'delivery_fee' => 'decimal:2',
        'total' => 'decimal:2',
        'shipping_lat' => 'decimal:7',
        'shipping_lng' => 'decimal:7',
        'delivered_at' => 'datetime',
    ];

    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function rider()
    {
        return $this->belongsTo(User::class, 'rider_id');
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function tracking()
    {
        return $this->hasMany(OrderTracking::class)->orderBy('created_at', 'asc');
    }

    public function latestTracking()
    {
        return $this->hasOne(OrderTracking::class)->latestOfMany();
    }

    public static function generateOrderNumber(): string
    {
        return 'NPS-' . strtoupper(uniqid());
    }
}
