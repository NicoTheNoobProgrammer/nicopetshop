<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderTracking;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $query = Order::with(['customer', 'rider', 'items.product', 'latestTracking']);

        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($q2) use ($search) {
                      $q2->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        $orders = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json($orders);
    }

    public function show(int $id)
    {
        $order = Order::with(['customer', 'rider', 'items.product', 'tracking'])
            ->findOrFail($id);

        return response()->json($order);
    }

    public function updateStatus(Request $request, int $id)
    {
        $request->validate([
            'status' => 'required|in:pending,confirmed,preparing,out_for_delivery,delivered,cancelled',
        ]);

        $order = Order::findOrFail($id);
        $oldStatus = $order->status;
        $newStatus = $request->status;

        $order->update(['status' => $newStatus]);

        if ($newStatus === 'delivered') {
            $order->update(['delivered_at' => now()]);
        }

        // If cancelled, restore stock
        if ($newStatus === 'cancelled' && $oldStatus !== 'cancelled') {
            foreach ($order->items as $item) {
                $item->product->increment('stock', $item->quantity);
            }
        }

        // Map order status to tracking status
        $trackingStatusMap = [
            'pending' => 'pending',
            'confirmed' => 'confirmed',
            'preparing' => 'preparing',
            'out_for_delivery' => 'in_transit',
            'delivered' => 'delivered',
            'cancelled' => 'delivered',
        ];

        $descriptions = [
            'pending' => 'Order is pending.',
            'confirmed' => 'Order has been confirmed by admin.',
            'preparing' => 'Order is being prepared.',
            'out_for_delivery' => 'Order is out for delivery.',
            'delivered' => 'Order has been delivered successfully.',
            'cancelled' => 'Order has been cancelled.',
        ];

        OrderTracking::create([
            'order_id' => $order->id,
            'status' => $trackingStatusMap[$newStatus],
            'description' => $descriptions[$newStatus],
        ]);

        return response()->json(
            Order::with(['customer', 'rider', 'items.product', 'tracking'])->find($order->id)
        );
    }
}
