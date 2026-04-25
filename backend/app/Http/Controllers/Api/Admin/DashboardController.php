<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function index()
    {
        // General stats
        $totalOrders = Order::count();
        $totalRevenue = Order::where('status', '!=', 'cancelled')->sum('total');
        $totalProducts = Product::count();
        $totalCustomers = User::where('role', 'customer')->count();
        $totalRiders = User::where('role', 'rider')->count();

        // Orders by status
        $ordersByStatus = Order::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        // Recent orders
        $recentOrders = Order::with(['customer', 'rider'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        // Daily sales (last 30 days)
        $dailySales = Order::where('status', '!=', 'cancelled')
            ->where('created_at', '>=', Carbon::now()->subDays(30))
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('SUM(total) as revenue'),
                DB::raw('COUNT(*) as orders')
            )
            ->groupBy('date')
            ->orderBy('date', 'asc')
            ->get();

        // Top selling products
        $topProducts = Product::withCount(['orderItems as total_sold' => function ($q) {
                $q->select(DB::raw('COALESCE(SUM(quantity), 0)'));
            }])
            ->withSum(['orderItems as total_revenue' => function ($q) {
                // Only from non-cancelled orders
            }], 'subtotal')
            ->orderByDesc('total_sold')
            ->limit(5)
            ->get();

        // Monthly revenue (last 12 months)
        $monthlyRevenue = Order::where('status', '!=', 'cancelled')
            ->where('created_at', '>=', Carbon::now()->subMonths(12))
            ->select(
                DB::raw('YEAR(created_at) as year'),
                DB::raw('MONTH(created_at) as month'),
                DB::raw('SUM(total) as revenue'),
                DB::raw('COUNT(*) as orders')
            )
            ->groupBy('year', 'month')
            ->orderBy('year', 'asc')
            ->orderBy('month', 'asc')
            ->get();

        return response()->json([
            'stats' => [
                'total_orders' => $totalOrders,
                'total_revenue' => number_format($totalRevenue, 2, '.', ''),
                'total_products' => $totalProducts,
                'total_customers' => $totalCustomers,
                'total_riders' => $totalRiders,
            ],
            'orders_by_status' => $ordersByStatus,
            'recent_orders' => $recentOrders,
            'daily_sales' => $dailySales,
            'top_products' => $topProducts,
            'monthly_revenue' => $monthlyRevenue,
        ]);
    }
}
