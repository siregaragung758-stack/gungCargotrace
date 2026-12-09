<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $query = $user->notifications()->with('shipment:id,shipment_number');
        if ($request->query('unread') === '1') {
            $query->where('is_read', false);
        }

        $items = $query->orderByDesc('created_at')->limit(50)->get();

        return response()->json([
            'data' => $items,
            'unread' => $user->notifications()->where('is_read', false)->count(),
        ]);
    }

    public function markRead(Request $request, int $id)
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->update(['is_read' => true]);

        return response()->json(['message' => 'Marked as read.', 'unread' => $request->user()->notifications()->where('is_read', false)->count()]);
    }

    public function markAllRead(Request $request)
    {
        $request->user()->notifications()->where('is_read', false)->update(['is_read' => true]);

        return response()->json(['message' => 'All notifications marked as read.', 'unread' => 0]);
    }
}
