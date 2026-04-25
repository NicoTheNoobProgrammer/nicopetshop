<?php

namespace App\Http\Controllers\Api\Rider;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderTracking;
use Illuminate\Http\Request;

class DeliveryController extends Controller
{
    public function index(Request $request)
    {
        $query = Order::with(['customer', 'items.product', 'latestTracking'])
            ->where('rider_id', $request->user()->id);

        if ($request->has('status') && $request->status !== 'all') {
            if ($request->status === 'active') {
                $query->whereNotIn('status', ['delivered', 'cancelled']);
            } else {
                $query->where('status', $request->status);
            }
        }

        $deliveries = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json($deliveries);
    }

    public function show(Request $request, int $id)
    {
        $order = Order::with(['customer', 'items.product', 'tracking'])
            ->where('rider_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json($order);
    }

    public function updateStatus(Request $request, int $id)
    {
        $request->validate([
            'status' => 'required|in:confirmed,preparing,out_for_delivery,delivered',
        ]);

        $order = Order::where('rider_id', $request->user()->id)->findOrFail($id);

        $newStatus = $request->status;
        $order->update(['status' => $newStatus]);

        if ($newStatus === 'delivered') {
            $order->update(['delivered_at' => now()]);
        }

        $trackingStatusMap = [
            'confirmed' => 'confirmed',
            'preparing' => 'preparing',
            'out_for_delivery' => 'in_transit',
            'delivered' => 'delivered',
        ];

        $descriptions = [
            'confirmed' => 'Rider confirmed the order.',
            'preparing' => 'Order is being prepared for pickup.',
            'out_for_delivery' => 'Rider picked up the order and is on the way.',
            'delivered' => 'Order delivered successfully.',
        ];

        OrderTracking::create([
            'order_id' => $order->id,
            'status' => $trackingStatusMap[$newStatus],
            'description' => $descriptions[$newStatus],
            'latitude' => $request->user()->latitude,
            'longitude' => $request->user()->longitude,
        ]);

        return response()->json(
            Order::with(['customer', 'items.product', 'tracking'])->find($order->id)
        );
    }

    public function updateLocation(Request $request)
    {
        $request->validate([
            'latitude' => 'required|numeric',
            'longitude' => 'required|numeric',
        ]);

        $user = $request->user();
        $user->update([
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
        ]);

        // Also update tracking for active deliveries
        $activeOrders = Order::where('rider_id', $user->id)
            ->whereNotIn('status', ['delivered', 'cancelled', 'pending'])
            ->get();

        foreach ($activeOrders as $order) {
            OrderTracking::create([
                'order_id' => $order->id,
                'status' => 'in_transit',
                'description' => 'Rider location updated.',
                'latitude' => $request->latitude,
                'longitude' => $request->longitude,
            ]);
        }

        return response()->json([
            'message' => 'Location updated.',
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
        ]);
    }

    public function stats(Request $request)
    {
        $rider = $request->user();

        $totalDeliveries = Order::where('rider_id', $rider->id)->count();
        $completedDeliveries = Order::where('rider_id', $rider->id)->where('status', 'delivered')->count();
        $activeDeliveries = Order::where('rider_id', $rider->id)
            ->whereNotIn('status', ['delivered', 'cancelled'])->count();
        $totalEarnings = Order::where('rider_id', $rider->id)
            ->where('status', 'delivered')
            ->sum('delivery_fee');

        return response()->json([
            'total_deliveries' => $totalDeliveries,
            'completed_deliveries' => $completedDeliveries,
            'active_deliveries' => $activeDeliveries,
            'total_earnings' => number_format($totalEarnings, 2, '.', ''),
        ]);
    }
}
