<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Password reset email for accounts that registered with email/password.
 * Queued so a slow or failing mail transport never blocks the request.
 */
class ResetPasswordMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $customerName,
        public string $resetUrl,
        public int $expiresInMinutes = 60,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Reset password Rental Karsa');
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.reset-password',
            text: 'emails.reset-password-text',
        );
    }
}
