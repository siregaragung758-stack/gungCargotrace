<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $query = AuditLog::query()->with('actor:id,name,role');

        if ($action = $request->query('action')) {
            $query->where('action', $action);
        }
        if ($entity = $request->query('entity_type')) {
            $query->where('entity_type', $entity);
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('actor_name', 'like', "%{$q}%")
                    ->orWhere('action', 'like', "%{$q}%")
                    ->orWhere('entity_type', 'like', "%{$q}%");
            });
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);

        return $query->orderByDesc('created_at')->paginate($perPage);
    }
}
