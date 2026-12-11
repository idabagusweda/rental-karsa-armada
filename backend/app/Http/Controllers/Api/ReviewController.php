<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\StoreReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Review;
use App\Services\ReviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ReviewController extends Controller
{
    public function __construct(
        private ReviewService $reviewService
    ) {}

    /**
     * Daftar review publik terbaru — digunakan oleh landing page.
     * Tidak memerlukan autentikasi.
     */
    public function index(): AnonymousResourceCollection
    {
        $reviews = Review::query()
            ->with([
                'user',
                'vehicle.category',
            ])
            ->whereNotNull('comment')
            ->latest()
            ->limit(20)
            ->get();

        return ReviewResource::collection($reviews);
    }

    public function store(StoreReviewRequest $request): JsonResponse
    {
        $review = $this->reviewService->create(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Review berhasil dibuat.',
            'review' => new ReviewResource($review),
        ], 201);
    }
}
