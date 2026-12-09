<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Carrier;
use App\Models\Location;
use App\Models\Notification;
use App\Models\Shipment;
use App\Models\ShipmentException;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->truncateAll();

        $now = Carbon::now();

        // -----------------------------------------------------------------
        // Users
        // -----------------------------------------------------------------
        $admin = User::create([
            'name' => 'Dimas Pratama', 'email' => 'admin@cargotrace.test',
            'password' => Hash::make('password'), 'role' => User::ROLE_ADMIN,
            'company' => 'CargoTrace HQ', 'phone' => '+62 811 000 111',
        ]);
        $operator = User::create([
            'name' => 'Sari Wulandari', 'email' => 'operator@cargotrace.test',
            'password' => Hash::make('password'), 'role' => User::ROLE_OPERATOR,
            'company' => 'CargoTrace Operations', 'phone' => '+62 811 000 222',
        ]);
        $operator2 = User::create([
            'name' => 'Bagus Nugroho', 'email' => 'operator2@cargotrace.test',
            'password' => Hash::make('password'), 'role' => User::ROLE_OPERATOR,
            'company' => 'CargoTrace Operations', 'phone' => '+62 811 000 223',
        ]);

        $customers = collect([
            ['name' => 'Rina Kartika', 'email' => 'customer@cargotrace.test', 'company' => 'Nusantara Textiles'],
            ['name' => 'Andi Saputra', 'email' => 'andi@borneo-electronics.test', 'company' => 'Borneo Electronics'],
            ['name' => 'Mei Ling Tan', 'email' => 'meiling@straits-trading.test', 'company' => 'Straits Trading Co'],
            ['name' => 'Putri Anggraini', 'email' => 'putri@java-agro.test', 'company' => 'Java Agro Export'],
        ])->map(fn ($c) => User::create([
            'name' => $c['name'], 'email' => $c['email'], 'company' => $c['company'],
            'password' => Hash::make('password'), 'role' => User::ROLE_CUSTOMER,
            'phone' => '+62 812 555 ' . rand(1000, 9999),
        ]));

        // -----------------------------------------------------------------
        // Carriers
        // -----------------------------------------------------------------
        $carriers = collect([
            ['MAEU', 'Maersk Line', 'sea', 'bookings@maersk.example'],
            ['CMDU', 'CMA CGM', 'sea', 'bookings@cma-cgm.example'],
            ['EK', 'Emirates SkyCargo', 'air', 'cargo@emirates.example'],
            ['FDX', 'FedEx Freight', 'air', 'freight@fedex.example'],
            ['PIL', 'PIL Pacific', 'sea', 'ops@pil.example'],
            ['DHL', 'DHL Global Forwarding', 'air', 'freight@dhl.example'],
        ])->mapWithKeys(function ($c) {
            $carrier = Carrier::create([
                'code' => $c[0], 'name' => $c[1], 'mode' => $c[2], 'contact_email' => $c[3],
            ]);

            return [$c[0] => $carrier];
        });

        // -----------------------------------------------------------------
        // Locations (all three continents on one map)
        // -----------------------------------------------------------------
        $locationData = [
            ['SIN', 'Port of Singapore', 'Singapore', 'Singapore', 'port', 1.2644, 103.8220],
            ['JKT', 'Tanjung Priok', 'Indonesia', 'Jakarta', 'port', -6.1045, 106.8860],
            ['PKG', 'Port Klang', 'Malaysia', 'Port Klang', 'port', 3.0000, 101.4000],
            ['SHA', 'Yangshan Port', 'China', 'Shanghai', 'port', 30.6300, 122.0600],
            ['TYO', 'Narita Cargo', 'Japan', 'Tokyo', 'airport', 35.5494, 139.7798],
            ['RTM', 'Port of Rotterdam', 'Netherlands', 'Rotterdam', 'port', 51.9490, 4.1420],
            ['HAM', 'Port of Hamburg', 'Germany', 'Hamburg', 'port', 53.5410, 9.9840],
            ['LAX', 'Port of Los Angeles', 'United States', 'Los Angeles', 'port', 33.7395, -118.2610],
            ['NYC', 'Port of New York', 'United States', 'New York', 'port', 40.6700, -74.0450],
            ['LBG', 'Port of Long Beach', 'United States', 'Long Beach', 'port', 33.7540, -118.2160],
            ['SEA', 'Port of Sydney', 'Australia', 'Sydney', 'port', -33.8500, 151.2200],
            ['MEL', 'Port of Melbourne', 'Australia', 'Melbourne', 'port', -37.8400, 144.9200],
        ];
        $locations = collect($locationData)->mapWithKeys(function ($l) {
            $loc = Location::create([
                'code' => $l[0], 'name' => $l[1], 'country' => $l[2], 'city' => $l[3],
                'type' => $l[4], 'lat' => $l[5], 'lng' => $l[6],
            ]);

            return [$l[0] => $loc];
        });

        // -----------------------------------------------------------------
        // Unified lane configuration (the three group scenarios, merged
        // into ONE world — no separate grouping in the app)
        // -----------------------------------------------------------------
        $lanes = [
            'A' => [
                'region' => 'Southeast Asia → Europe',
                'origins' => ['SIN', 'PKG', 'JKT'],
                'dests' => ['RTM', 'HAM'],
                'carriers' => ['MAEU', 'CMDU'],
                'threshold' => 12,
                'transit' => [22, 30],
                'main_exception' => 'CUSTOMS_HOLD',
            ],
            'B' => [
                'region' => 'Asia → North America',
                'origins' => ['SHA', 'TYO'],
                'dests' => ['LAX', 'NYC', 'LBG'],
                'carriers' => ['EK', 'FDX'],
                'threshold' => 18,
                'transit' => [2, 4],
                'main_exception' => 'WEATHER_DELAY',
            ],
            'C' => [
                'region' => 'Southeast Asia → Australia',
                'origins' => ['SIN', 'JKT'],
                'dests' => ['SEA', 'MEL'],
                'carriers' => ['PIL', 'DHL'],
                'threshold' => 24,
                'transit' => [8, 12],
                'main_exception' => 'DOCUMENTATION_ISSUE',
            ],
        ];

        $cargoTypes = [
            'Textiles & Apparel', 'Consumer Electronics', 'Automotive Parts',
            'Refrigerated Seafood', 'Industrial Machinery', 'Furniture',
            'Pharmaceuticals', 'Coffee Beans', 'Chemicals (Non-Hazmat)', 'Packaged Food',
        ];
        $itemPool = [
            'Cartons of cotton fabric', 'Pallet of laptops', 'Brake assemblies',
            'Reefer container of frozen tuna', 'CNC machine unit', 'Flat-pack furniture set',
            'Temperature-controlled vaccine vials', 'Bags of green coffee', 'Drums of glycerin',
            'Pallet of instant noodles',
        ];

        $statusOrder = ['CREATED', 'BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
        // Weighted target statuses for a believable mix.
        $statusWeights = [2, 2, 2, 8, 9];

        $sequence = 0;
        $notifications = [];
        $audits = [];

        $laneKeys = ['A', 'B', 'A', 'C', 'B', 'A', 'C', 'B', 'A', 'B', 'C', 'A', 'B', 'A', 'C', 'B', 'A', 'C', 'B', 'A', 'B', 'C', 'A', 'B'];

        foreach ($laneKeys as $laneKey) {
            $sequence++;
            $lane = $lanes[$laneKey];
            $origin = $locations[$lane['origins'][array_rand($lane['origins'])]];
            $destCode = $lane['dests'][array_rand($lane['dests'])];
            $destination = $locations[$destCode];
            $carrier = $carriers[$lane['carriers'][array_rand($lane['carriers'])]];
            $customer = $customers[$sequence % $customers->count()];

            $transportDays = rand($lane['transit'][0], $lane['transit'][1]);

            // Pick target status via weighted choice.
            $targetIndex = $this->weightedPick($statusWeights);
            $delivered = $targetIndex === 4;

            // Historical departure so the timeline makes sense.
            $daysAgo = $delivered
                ? $transportDays + rand(3, 16)
                : rand(1, max(2, $transportDays));
            $departure = $now->copy()->subDays($daysAgo)->subHours(rand(0, 20));

            $expectedArrival = $departure->copy()
                ->addDays($transportDays)
                ->addHours(rand(2, 18));

            // Delay decision.
            $delayed = rand(1, 100) <= 55;
            $delayHours = 0;
            if ($delayed) {
                $bucket = rand(1, 100);
                $delayHours = $bucket <= 40 ? rand(1, 6) : ($bucket <= 80 ? rand(7, 24) : rand(25, 72));
            }
            $estimatedArrival = $delayed
                ? $expectedArrival->copy()->addHours($delayHours)
                : $expectedArrival->copy()->subHours(rand(0, 14));

            $deliveredTime = null;
            if ($delivered) {
                $deliveredTime = $estimatedArrival->copy();
                if ($deliveredTime->gt($now)) {
                    $deliveredTime = $now->copy()->subHours(rand(1, 8));
                }
                if ($deliveredTime->lt($departure)) {
                    $deliveredTime = $departure->copy()->addHours(rand(6, 24));
                }
            }

            $shipmentNumber = 'CT-' . $now->format('ymd') . '-' . str_pad($sequence, 4, '0', STR_PAD_LEFT);

            $shipment = Shipment::create([
                'shipment_number' => $shipmentNumber,
                'reference' => strtoupper($laneKey) . '-' . strtoupper(Str::random(6)),
                'customer_id' => $customer->id,
                'carrier_id' => $carrier->id,
                'origin_location_id' => $origin->id,
                'destination_location_id' => $destination->id,
                'cargo_type' => $cargoTypes[array_rand($cargoTypes)],
                'weight_kg' => rand(800, 24000) + rand(0, 99) / 100,
                'volume_m3' => rand(4, 68) + rand(0, 9) / 10,
                'expected_departure' => $departure,
                'expected_arrival' => $expectedArrival,
                'estimated_arrival' => $estimatedArrival,
                'actual_departure' => $targetIndex >= 3 ? $departure->copy()->addHours(rand(1, 30)) : null,
                'actual_arrival' => $deliveredTime,
                'current_status' => $statusOrder[$targetIndex],
                'delay_threshold_hours' => $lane['threshold'],
                'lane_region' => $lane['region'],
                'notes' => 'Unified demo shipment across ' . $lane['region'] . '.',
                'created_by' => $operator->id,
            ]);

            // Items
            $itemCount = rand(1, 3);
            for ($i = 0; $i < $itemCount; $i++) {
                $shipment->items()->create([
                    'description' => $itemPool[array_rand($itemPool)],
                    'quantity' => rand(1, 40),
                    'weight_kg' => rand(50, 4000) + rand(0, 99) / 100,
                    'hs_code' => (string) rand(1000, 9999) . '.' . rand(10, 99),
                ]);
            }

            // ---- Tracking timeline (chronological, immutable history) ----
            $baseStart = $departure->copy()->subHours(rand(12, 48));
            $end = $delivered ? $deliveredTime : $now->copy();
            if ($end->lte($baseStart)) {
                $end = $baseStart->copy()->addHours(2);
            }
            $fractions = [0.0, 0.12, 0.30, 0.60, 1.0];

            $transitProgress = rand(35, 80) / 100;
            $lastLat = $origin->lat;
            $lastLng = $origin->lng;

            for ($i = 0; $i <= $targetIndex; $i++) {
                $status = $statusOrder[$i];
                $t = $baseStart->copy()->addMinutes((int) round($end->diffInMinutes($baseStart) * $fractions[$i]));

                if ($i === 3) { // IN_TRANSIT — somewhere along the route
                    [$lat, $lng] = $this->interpolate($origin->lat, $origin->lng, $destination->lat, $destination->lng, $transitProgress);
                    $locName = 'En route (' . $origin->code . ' → ' . $destination->code . ')';
                } elseif ($i === 4 || $status === 'DELIVERED') {
                    $lat = $destination->lat;
                    $lng = $destination->lng;
                    $locName = $destination->name;
                } else {
                    $lat = $origin->lat;
                    $lng = $origin->lng;
                    $locName = $origin->name;
                }

                $descriptions = [
                    'CREATED' => 'Shipment registered in the CargoTrace system.',
                    'BOOKED' => 'Booking confirmed with ' . $carrier->name . '.',
                    'PICKED_UP' => 'Cargo picked up from shipper at ' . $origin->name . '.',
                    'IN_TRANSIT' => 'Cargo departed ' . $origin->code . ' and is en route to ' . $destination->code . '.',
                    'DELIVERED' => 'Delivered to consignee at ' . $destination->name . '.',
                ];

                $shipment->trackingEvents()->create([
                    'status' => $status,
                    'event_time' => $t,
                    'location_id' => in_array($status, ['CREATED', 'BOOKED', 'PICKED_UP'], true) ? $origin->id : ($status === 'DELIVERED' ? $destination->id : null),
                    'location_name' => $locName,
                    'lat' => $lat,
                    'lng' => $lng,
                    'description' => $descriptions[$status],
                    'is_exception' => false,
                    'created_by' => $operator->id,
                ]);

                $lastLat = $lat;
                $lastLng = $lng;
            }

            // ---- Exceptions ----
            $makeException = (rand(1, 100) <= ($delivered ? 55 : 65));
            if ($makeException) {
                $exceptionType = rand(1, 100) <= 60
                    ? $lane['main_exception']
                    : ShipmentException::TYPES[array_rand(ShipmentException::TYPES)];
                $severity = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'][$this->weightedPick([2, 4, 3, 1])];
                $detectedAt = $departure->copy()->addHours(rand(2, max(3, (int) $departure->diffInHours($now) - 1)));

                if ($delivered) {
                    $excStatus = 'RESOLVED';
                    $resolvedAt = $detectedAt->copy()->addHours(rand(3, 30));
                    if ($resolvedAt->gt($now)) {
                        $resolvedAt = $now->copy()->subHours(rand(1, 4));
                    }
                } else {
                    $excStatus = ['OPEN', 'INVESTIGATING', 'RESOLVED'][$this->weightedPick([3, 2, 1])];
                    $resolvedAt = $excStatus === 'RESOLVED' ? $detectedAt->copy()->addHours(rand(2, 20)) : null;
                }

                $exception = $shipment->exceptions()->create([
                    'type' => $exceptionType,
                    'severity' => $severity,
                    'status' => $excStatus,
                    'description' => $this->exceptionDescription($exceptionType),
                    'detected_at' => $detectedAt,
                    'resolved_at' => $resolvedAt,
                    'created_by' => $operator->id,
                ]);

                // Timeline marker for the exception.
                $shipment->trackingEvents()->create([
                    'status' => null,
                    'event_time' => $detectedAt,
                    'location_name' => $lastLat ? $shipment->trackingEvents()->latest('event_time')->first()?->location_name : $origin->name,
                    'lat' => $lastLat,
                    'lng' => $lastLng,
                    'description' => 'Exception logged: ' . str_replace('_', ' ', $exceptionType) . ' (' . strtolower($severity) . ').',
                    'is_exception' => true,
                    'created_by' => $operator->id,
                ]);

                // Staff notification for active high-severity exceptions.
                if (in_array($excStatus, ['OPEN', 'INVESTIGATING'], true) && in_array($severity, ['HIGH', 'CRITICAL'], true)) {
                    foreach ([$admin, $operator, $operator2] as $staff) {
                        $notifications[] = [
                            'user_id' => $staff->id,
                            'shipment_id' => $shipment->id,
                            'type' => 'exception',
                            'title' => 'Action needed: ' . $shipmentNumber,
                            'message' => str_replace('_', ' ', $exceptionType) . ' (' . strtolower($severity) . ') on ' . $shipment->lane_region . '.',
                            'is_read' => false,
                            'created_at' => $detectedAt,
                            'updated_at' => $detectedAt,
                        ];
                    }
                }
            }

            // ---- Customer notification about latest status ----
            $notifications[] = [
                'user_id' => $customer->id,
                'shipment_id' => $shipment->id,
                'type' => 'status',
                'title' => 'Shipment ' . $shipmentNumber . ' is ' . $shipment->current_status,
                'message' => $origin->code . ' → ' . $destination->code . ' · ' . $carrier->name . '. ETA ' . $estimatedArrival->toFormattedDateString() . '.',
                'is_read' => (bool) rand(0, 1),
                'created_at' => $end,
                'updated_at' => $end,
            ];

            // ---- Audit trail ----
            $audits[] = [
                'actor_id' => $operator->id,
                'actor_name' => $operator->name,
                'action' => 'shipment.created',
                'entity_type' => 'shipment',
                'entity_id' => $shipment->id,
                'details' => json_encode(['shipment_number' => $shipmentNumber, 'lane_region' => $lane['region']]),
                'ip_address' => '127.0.0.1',
                'created_at' => $baseStart,
                'updated_at' => $baseStart,
            ];
            $audits[] = [
                'actor_id' => $operator->id,
                'actor_name' => $operator->name,
                'action' => 'shipment.status_changed',
                'entity_type' => 'shipment',
                'entity_id' => $shipment->id,
                'details' => json_encode(['to' => $shipment->current_status]),
                'ip_address' => '127.0.0.1',
                'created_at' => $end,
                'updated_at' => $end,
            ];
        }

        Notification::insert($notifications);
        AuditLog::insert($audits);

        $this->command->info(sprintf(
            'Seeded %d shipments across %d lanes, %d users, %d carriers, %d locations.',
            Shipment::count(),
            count($lanes),
            User::count(),
            Carrier::count(),
            Location::count()
        ));
    }

    private function interpolate(float $lat1, float $lng1, float $lat2, float $lng2, float $f): array
    {
        return [
            round($lat1 + ($lat2 - $lat1) * $f, 6),
            round($lng1 + ($lng2 - $lng1) * $f, 6),
        ];
    }

    private function weightedPick(array $weights): int
    {
        $total = array_sum($weights);
        $roll = rand(1, $total);
        $cumulative = 0;
        foreach ($weights as $index => $weight) {
            $cumulative += $weight;
            if ($roll <= $cumulative) {
                return $index;
            }
        }

        return array_key_last($weights);
    }

    private function exceptionDescription(string $type): string
    {
        return match ($type) {
            'CUSTOMS_HOLD' => 'Customs authority requested additional documentation before clearance.',
            'WEATHER_DELAY' => 'Severe weather conditions forced a temporary routing delay.',
            'PORT_CONGESTION' => 'Destination port experiencing high berth congestion.',
            'DAMAGED' => 'Cargo damage detected during handling inspection.',
            'MISROUTED' => 'Shipment was diverted to an unintended hub and is being re-routed.',
            'DOCUMENTATION_ISSUE' => 'Commercial invoice mismatch flagged during document review.',
            default => 'Operational exception under review.',
        };
    }

    private function truncateAll(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        foreach ([
            'notifications', 'audit_logs', 'shipment_exceptions', 'tracking_events',
            'shipment_items', 'shipments', 'locations', 'carriers',
            'personal_access_tokens', 'users',
        ] as $table) {
            DB::table($table)->truncate();
        }
        DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }
}
