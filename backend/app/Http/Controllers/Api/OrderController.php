<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderTracking;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $orders = Order::with(['items.product', 'rider', 'latestTracking'])
            ->where('customer_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json($orders);
    }

    public function show(Request $request, int $id)
    {
        $order = Order::with(['items.product', 'rider', 'tracking'])
            ->where('customer_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json($order);
    }

    public function store(Request $request)
    {
        $request->validate([
            'shipping_address' => 'required|string',
            'shipping_lat' => 'nullable|numeric',
            'shipping_lng' => 'nullable|numeric',
            'notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $cartItems = CartItem::with('product')
            ->where('user_id', $user->id)
            ->get();

        if ($cartItems->isEmpty()) {
            return response()->json(['message' => 'Cart is empty.'], 400);
        }

        // Validate stock for all items
        foreach ($cartItems as $cartItem) {
            if ($cartItem->product->stock < $cartItem->quantity) {
                return response()->json([
                    'message' => "Insufficient stock for {$cartItem->product->name}. Available: {$cartItem->product->stock}"
                ], 400);
            }
        }

        return DB::transaction(function () use ($request, $user, $cartItems) {
            // Calculate totals
            $subtotal = $cartItems->sum(function ($item) {
                return $item->product->price * $item->quantity;
            });
            $deliveryFee = 50.00;
            $total = $subtotal + $deliveryFee;

            // Auto-assign rider (pick the one with fewest active deliveries)
            $rider = User::where('role', 'rider')
                ->where('is_available', true)
                ->withCount(['deliveries as active_deliveries_count' => function ($q) {
                    $q->whereNotIn('status', ['delivered', 'cancelled']);
                }])
                ->orderBy('active_deliveries_count', 'asc')
                ->first();

            // Create order
            $order = Order::create([
                'order_number' => Order::generateOrderNumber(),
                'customer_id' => $user->id,
                'rider_id' => $rider?->id,
                'status' => 'pending',
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'total' => $total,
                'shipping_address' => $request->shipping_address,
                'shipping_lat' => $request->shipping_lat,
                'shipping_lng' => $request->shipping_lng,
                'notes' => $request->notes,
            ]);

            // Create order items and reduce stock
            foreach ($cartItems as $cartItem) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $cartItem->product_id,
                    'quantity' => $cartItem->quantity,
                    'price' => $cartItem->product->price,
                    'subtotal' => $cartItem->product->price * $cartItem->quantity,
                ]);

                // Reduce stock
                $cartItem->product->decrement('stock', $cartItem->quantity);
            }

            // Create initial tracking entry
            OrderTracking::create([
                'order_id' => $order->id,
                'status' => 'pending',
                'description' => 'Order placed successfully.',
            ]);

            // Clear cart
            CartItem::where('user_id', $user->id)->delete();

            return response()->json(
                Order::with(['items.product', 'rider', 'tracking'])->find($order->id),
                201
            );
        });
    }

    public function tracking(Request $request, int $id)
    {
        $order = Order::with(['tracking', 'rider'])
            ->where('customer_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json([
            'order' => $order,
            'tracking' => $order->tracking,
            'rider' => $order->rider ? [
                'name' => $order->rider->name,
                'phone' => $order->rider->phone,
                'latitude' => $order->rider->latitude,
                'longitude' => $order->rider->longitude,
            ] : null,
        ]);
    }

    public function cancel(Request $request, int $id)
    {
        $order = Order::where('customer_id', $request->user()->id)
            ->findOrFail($id);

        if (!in_array($order->status, ['pending', 'confirmed'])) {
            return response()->json(['message' => 'Order cannot be cancelled at this stage.'], 400);
        }

        // Restore stock
        foreach ($order->items as $item) {
            $item->product->increment('stock', $item->quantity);
        }

        $order->update(['status' => 'cancelled']);

        OrderTracking::create([
            'order_id' => $order->id,
            'status' => 'delivered', // reuse status for cancellation log
            'description' => 'Order cancelled by customer.',
        ]);

        return response()->json(['message' => 'Order cancelled successfully.']);
    }
}
