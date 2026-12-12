<?php

namespace Tests\Unit;

use App\Models\Payment;
use App\Services\ReturnService;
use App\Services\ReviewService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ReturnAndReviewServiceTest extends TestCase
{
    use RefreshDatabase;

    private ReturnService $returns;

    private ReviewService $reviews;

    protected function setUp(): void
    {
        parent::setUp();
        $this->returns = app(ReturnService::class);
        $this->reviews = app(ReviewService::class);
    }

    private function assertValidation(string $field, callable $callback): void
    {
        try {
            $callback();
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey($field, $e->errors());
        }
    }

    private function activeRental(int $dailyRate = 100000): array
    {
        $vehicle = $this->vehicle($dailyRate);
        $rental = $this->rentalWithItem($this->customer(), $vehicle, 'active', 'active');

        return [$rental, $rental->items->first(), $vehicle];
    }

    public function test_only_admin_can_process_return(): void
    {
        [, $item] = $this->activeRental();

        $this->assertValidation('authorization', fn () => $this->returns->create(
            $this->customer(),
            ['rental_item_id' => $item->id, 'return_date' => '2026-10-12'],
        ));
    }

    public function test_on_time_return_has_no_fine(): void
    {
        [, $item] = $this->activeRental();

        $return = $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-12',
        ]);

        $this->assertSame(0, $return->late_days);
        $this->assertSame(0.0, (float) $return->fine_amount);
    }

    public function test_late_return_fine_is_late_days_times_daily_rate(): void
    {
        [, $item, $vehicle] = $this->activeRental(150000);

        $return = $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-14',
        ]);

        $this->assertSame(2, $return->late_days);
        $this->assertSame(300000.0, (float) $return->fine_amount);
        $this->assertSame($vehicle->daily_rate, 150000);
    }

    public function test_damage_fine_is_added_to_late_fine(): void
    {
        [, $item] = $this->activeRental(100000);

        $return = $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-13',
            'damage_fine' => 50000,
            'damage_notes' => 'Lecet bumper.',
        ]);

        $this->assertSame(150000.0, (float) $return->fine_amount);
        $this->assertSame('Lecet bumper.', $return->damage_notes);
    }

    public function test_return_before_start_date_is_rejected(): void
    {
        [, $item] = $this->activeRental();

        $this->assertValidation('return_date', fn () => $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-01',
        ]));
    }

    public function test_item_must_be_active_to_be_returned(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'active', 'pending');
        $item = $rental->items->first();

        $this->assertValidation('rental_item', fn () => $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-12',
        ]));
    }

    public function test_return_frees_vehicle_and_completes_rental_when_last_item(): void
    {
        [$rental, $item, $vehicle] = $this->activeRental();

        $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-12',
        ]);

        $this->assertSame('returned', $item->fresh()->status);
        $this->assertSame('available', $vehicle->fresh()->status);
        $this->assertSame('completed', $rental->fresh()->status);
    }

    public function test_review_requires_returned_item(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'active', 'active');
        $item = $rental->items->first();

        $this->assertValidation('rental_item_id', fn () => $this->reviews->create(
            $rental->user,
            ['rental_item_id' => $item->id, 'rating' => 5],
        ));
    }

    public function test_review_rejects_another_users_rental(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'completed', 'returned');
        $item = $rental->items->first();

        $this->assertValidation('rental_item_id', fn () => $this->reviews->create(
            $this->customer(),
            ['rental_item_id' => $item->id, 'rating' => 4],
        ));
    }

    public function test_review_creates_record_with_vehicle_snapshot(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'completed', 'returned');
        $item = $rental->items->first();

        $review = $this->reviews->create($rental->user, [
            'rental_item_id' => $item->id,
            'rating' => 5,
            'comment' => 'Bersih dan nyaman.',
        ]);

        $this->assertSame(5, (int) $review->rating);
        $this->assertSame($item->vehicle_id, $review->vehicle_id);
        $this->assertSame($rental->user_id, $review->user_id);
    }

    public function test_item_cannot_be_reviewed_twice(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'completed', 'returned');
        $item = $rental->items->first();
        $this->reviews->create($rental->user, ['rental_item_id' => $item->id, 'rating' => 5]);

        $this->assertValidation('rental_item_id', fn () => $this->reviews->create(
            $rental->user,
            ['rental_item_id' => $item->id, 'rating' => 4],
        ));
    }

    public function test_payment_is_not_created_automatically_by_return(): void
    {
        [, $item] = $this->activeRental(100000);

        $this->returns->create($this->admin(), [
            'rental_item_id' => $item->id,
            'return_date' => '2026-10-14',
            'damage_fine' => 20000,
        ]);

        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseHas('returns', ['rental_item_id' => $item->id, 'late_days' => 2]);
        $this->assertSame(0, Payment::count());
    }
}
