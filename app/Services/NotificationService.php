<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\Shipment;
use App\Models\User;

class NotificationService
{
    public function notifyUser(int $userId, string $title, string $message, string $type = 'info', ?int $shipmentId = null): Notification
    {
        return Notification::create([
            'user_id' => $userId,
            'shipment_id' => $shipmentId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'is_read' => false,
        ]);
    }

    public function notifyShipmentCustomer(Shipment $shipment, string $title, string $message, string $type = 'info'): void
    {
        if ($shipment->customer_id) {
            $this->notifyUser($shipment->customer_id, $title, $message, $type, $shipment->id);
        }
    }

    public function notifyStaff(string $title, string $message, string $type = 'info', ?int $shipmentId = null): void
    {
        $staffIds = User::whereIn('role', [User::ROLE_ADMIN, User::ROLE_OPERATOR])->pluck('id');

        foreach ($staffIds as $id) {
            $this->notifyUser($id, $title, $message, $type, $shipmentId);
        }
    }
}
