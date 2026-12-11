<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Rental;
use App\Services\InvoiceData;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    public function __construct(private InvoiceData $invoiceData) {}

    public function show(Request $request, int $rental)
    {
        $rentalData = Rental::query()
            ->with([
                'user',
                'items.vehicle',
                'items.addons',
                'items.returns',
                'payments',
            ])
            ->findOrFail($rental);

        $user = $request->user();
        abort_unless(
            $user->id === $rentalData->user_id || $user->role === 'admin',
            403,
            'Anda tidak memiliki akses ke invoice ini.'
        );

        $invoice = $this->invoiceData->for($rentalData);

        $pdf = Pdf::loadView('invoices.pdf', ['invoice' => $invoice])
            ->setPaper('a4', 'portrait')
            ->setOption('defaultFont', 'DejaVu Sans')
            ->setOption('isRemoteEnabled', false);

        $dompdf = $pdf->getDomPDF();
        $dompdf->render();

        $canvas = $dompdf->getCanvas();
        $font = $dompdf->getFontMetrics()->getFont('DejaVu Sans', 'normal');
        $pageWidth = $canvas->get_width();
        $pageHeight = $canvas->get_height();
        $right = $pageWidth - 51;

        $canvas->page_text(51, $pageHeight - 52, $invoice['footer']['contact'], $font, 7, [0.35, 0.35, 0.35]);
        $canvas->page_text($right - 145, $pageHeight - 52, 'Dicetak pada '.$invoice['invoice']['printed_at'], $font, 7, [0.35, 0.35, 0.35]);
        $canvas->page_text(51, $pageHeight - 40, $invoice['footer']['note'], $font, 7, [0.35, 0.35, 0.35]);
        $canvas->page_text($right - 80, $pageHeight - 40, 'Halaman {PAGE_NUM} dari {PAGE_COUNT}', $font, 7, [0.35, 0.35, 0.35]);

        $filename = 'Invoice_'.preg_replace('/[^A-Za-z0-9._-]/', '_', $rentalData->booking_code).'.pdf';

        return response($dompdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}
