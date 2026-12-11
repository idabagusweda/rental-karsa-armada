<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PaymentStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $customerName,
        public string $bookingCode,
        public int $paymentId,
        public string $paymentTypeLabel,
        public string $paymentMethodLabel,
        public string $formattedAmount,
        public string $statusLabel,
        public string $statusMessage,
        public ?string $rejectionReason = null,
        public ?string $paymentDate = null,
        public string $subjectLine = 'Pembaruan pembayaran Rental Karsa',
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->subjectLine);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.payment-status',
            text: 'emails.payment-status-text',
        );
    }
}
