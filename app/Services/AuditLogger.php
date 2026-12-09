<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class AuditLogger
{
    public function log(string $action, string $entityType, ?int $entityId = null, array $details = [], ?User $actor = null): AuditLog
    {
        $actor = $actor ?? Auth::user();

        return AuditLog::create([
            'actor_id' => $actor?->id,
            'actor_name' => $actor?->name,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'details' => $details ?: null,
            'ip_address' => request()?->ip(),
        ]);
    }
}
