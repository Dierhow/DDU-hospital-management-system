<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\Consultation;
use App\Models\Medicine;
use App\Models\Prescription;
use Illuminate\Http\Request;

class PharmacyController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name';

    // Include prescriptions explicitly sent while the doctor is waiting for lab results.
    private function groups(array $lineStatuses)
    {
        return Consultation::with([self::PATIENT, 'doctor:id,name', 'visit:id,emergency_name'])
            ->whereIn('status', ['completed', 'awaiting_results', 'in_progress'])
            ->whereHas('prescriptions', fn ($q) => $q->whereIn('status', $lineStatuses));
    }

    private function patientName($consultation): string
    {
        return $consultation->patient?->name ?? $consultation->visit?->emergency_name ?? 'Unknown patient';
    }

    // ---------- Medicine alerts: expired, expiring soon, low stock ----------
    private function medicineAlerts(): array
    {
        $items = [];

        foreach (Medicine::expired()->where('stock', '>', 0)->orderBy('expiry_date')->limit(30)->get() as $m) {
            $items[] = [
                'type'  => 'med_expired',
                'id'    => 'expired-' . $m->id,
                'title' => 'Expired: ' . $m->name,
                'text'  => "Expired on {$m->expiry_date->toDateString()}. {$m->stock} left on the shelf. Remove it.",
                'time'  => $m->expiry_date->toDateString(),
            ];
        }

        foreach (Medicine::expiringSoon(30)->where('stock', '>', 0)->orderBy('expiry_date')->limit(30)->get() as $m) {
            $days = (int) now()->startOfDay()->diffInDays($m->expiry_date->startOfDay(), false);

            $items[] = [
                'type'  => 'med_expiring',
                'id'    => 'expiring-' . $m->id,
                'title' => 'Expires soon: ' . $m->name,
                'text'  => $days === 0 ? 'Expires today.' : "Expires in {$days} day" . ($days === 1 ? '' : 's') . ". {$m->stock} in stock.",
                'time'  => $m->expiry_date->toDateString(),
            ];
        }

        foreach (Medicine::lowStock()->usable()->orderBy('stock')->limit(30)->get() as $m) {
            $items[] = [
                'type'  => 'med_low',
                'id'    => 'low-' . $m->id,
                'title' => 'Low stock: ' . $m->name,
                'text'  => "Only {$m->stock} left (the alert level is {$m->low_stock_level}).",
                'time'  => null,
            ];
        }

        return $items;
    }

    // ---------- Prescription and bill alerts ----------
    private function prescriptionAlerts(): array
    {
        $items = [];

        // payment verified: ready to dispense
        foreach ($this->groups(['paid'])->latest('updated_at')->limit(30)->get() as $c) {
            $items[] = [
                'type'            => 'bill_verified',
                'id'              => 'paid-' . $c->id,
                'title'           => 'Payment verified: ' . $this->patientName($c),
                'text'            => 'The accountant verified the bill. You can dispense now.',
                'time'            => $c->updated_at,
                'consultation_id' => $c->id,
                'stage'           => 'ready',
            ];
        }

        // the accountant refused the bill
        foreach ($this->groups(['bill_rejected'])->latest('updated_at')->limit(30)->get() as $c) {
            $reason = $c->prescriptions()->where('status', 'bill_rejected')->value('rejection_reason');

            $items[] = [
                'type'            => 'bill_rejected',
                'id'              => 'billrej-' . $c->id,
                'title'           => 'Bill rejected: ' . $this->patientName($c),
                'text'            => $reason ?: 'Fix the prices and send the bill again.',
                'time'            => $c->updated_at,
                'consultation_id' => $c->id,
                'stage'           => 'new',
            ];
        }

        // new prescriptions from doctors
        foreach ($this->groups(['pending'])->latest('updated_at')->limit(30)->get() as $c) {
            $count = $c->prescriptions()->where('status', 'pending')->count();

            $items[] = [
                'type'            => 'rx_new',
                'id'              => 'rx-' . $c->id,
                'title'           => 'New prescription: ' . $this->patientName($c),
                'text'            => "Dr. {$c->doctor?->name}: {$count} medicine" . ($count === 1 ? '' : 's'),
                'time'            => $c->updated_at,
                'consultation_id' => $c->id,
                'stage'           => 'new',
            ];
        }

        // bills sent and waiting for the accountant (information only)
        foreach ($this->groups(['billed'])->latest('updated_at')->limit(30)->get() as $c) {
            $items[] = [
                'type'            => 'bill_waiting',
                'id'              => 'billwait-' . $c->id,
                'title'           => 'Bill sent: ' . $this->patientName($c),
                'text'            => 'Waiting for the accountant to verify it.',
                'time'            => $c->updated_at,
                'consultation_id' => $c->id,
                'stage'           => 'waiting',
                'info'            => true,
            ];
        }

        return $items;
    }

    /**
     * GET /api/pharmacy/summary   (dashboard)
     */
    public function summary()
    {
        $today = now()->toDateString();
        $count = fn (array $statuses) => $this->groups($statuses)->count();

        return response()->json([
            'stats' => [
                'new'             => $count(['pending', 'bill_rejected']),
                'waiting'         => $count(['billed']),
                'ready'           => $count(['paid']),
                'dispensed_today' => Prescription::where('status', 'dispensed')
                                        ->whereDate('dispensed_at', $today)
                                        ->distinct()
                                        ->count('consultation_id'),
                'expired'         => Medicine::expired()->where('stock', '>', 0)->count(),
                'expiring'        => Medicine::expiringSoon(30)->where('stock', '>', 0)->count(),
                'low'             => Medicine::lowStock()->usable()->count(),
            ],

            'new'   => $this->groups(['pending', 'bill_rejected'])->oldest('updated_at')->limit(6)->get(),
            'ready' => $this->groups(['paid'])->oldest('updated_at')->limit(6)->get(),
            'alerts' => array_slice($this->medicineAlerts(), 0, 6),
        ]);
    }

    /**
     * GET /api/pharmacy/notifications
     * `count` only counts what needs an action (information items are listed but not counted).
     */
    public function notifications()
    {
        $order = [
            'med_expired' => 0, 'bill_verified' => 1, 'bill_rejected' => 2,
            'rx_new' => 3, 'med_low' => 4, 'med_expiring' => 5, 'bill_waiting' => 6,
        ];

        $items = collect(array_merge($this->prescriptionAlerts(), $this->medicineAlerts()))
            ->sortBy(fn ($item) => $order[$item['type']])
            ->values();

        return response()->json([
            'count' => $items->reject(fn ($item) => ! empty($item['info']))->count(),
            'items' => $items,
        ]);
    }

}
