<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Invoice {{ $invoice['invoice']['number'] }}</title>
    <style>
        @page {
            margin: 18mm 18mm 19mm 18mm;
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            color: #111111;
            font-family: "DejaVu Sans", sans-serif;
            font-size: 9pt;
            line-height: 1.35;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        .header td {
            vertical-align: top;
        }

        .brand {
            font-size: 17pt;
            font-weight: bold;
            letter-spacing: 0.2pt;
        }

        .issuer {
            margin-top: 4pt;
            color: #444444;
            font-size: 8pt;
            line-height: 1.4;
        }

        .doc-title {
            text-align: right;
            font-size: 20pt;
            font-weight: bold;
            letter-spacing: 2pt;
        }

        .doc-meta {
            margin-top: 5pt;
            text-align: right;
            color: #444444;
            font-size: 8.5pt;
            line-height: 1.45;
        }

        .doc-meta strong {
            color: #111111;
        }

        .status {
            display: inline-block;
            margin-top: 3pt;
            padding: 2pt 7pt;
            border: 0.7pt solid #888888;
            border-radius: 2pt;
            color: #222222;
            font-size: 8pt;
            font-weight: bold;
        }

        .rule {
            margin: 10pt 0 10pt 0;
            border-top: 0.8pt solid #cfcfcf;
        }

        .info {
            margin-bottom: 10pt;
        }

        .info td {
            width: 50%;
            padding-right: 14pt;
            vertical-align: top;
        }

        .info td + td {
            padding-right: 0;
            padding-left: 14pt;
            border-left: 0.7pt solid #e2e2e2;
        }

        .label {
            margin-bottom: 3pt;
            color: #666666;
            font-size: 7.5pt;
            font-weight: bold;
            letter-spacing: 0.5pt;
            text-transform: uppercase;
        }

        .value {
            font-size: 9pt;
            line-height: 1.4;
        }

        .value strong {
            font-size: 10pt;
        }

        .muted {
            color: #555555;
        }

        .section-title {
            margin: 9pt 0 4pt 0;
            color: #111111;
            font-size: 10pt;
            font-weight: bold;
            page-break-after: avoid;
        }

        .section-title.first {
            margin-top: 0;
        }

        .data-table {
            margin-bottom: 4pt;
        }

        .data-table th {
            padding: 5pt 4pt;
            border-top: 0.8pt solid #bdbdbd;
            border-bottom: 0.8pt solid #bdbdbd;
            background: #f3f3f3;
            color: #222222;
            font-size: 7.6pt;
            font-weight: bold;
            text-align: left;
            vertical-align: bottom;
        }

        .data-table td {
            padding: 3.5pt 4pt;
            border-bottom: 0.6pt solid #dedede;
            color: #222222;
            font-size: 8.3pt;
            vertical-align: top;
        }

        .data-table tr {
            page-break-inside: avoid;
        }

        .data-table thead {
            display: table-header-group;
        }

        .data-table .num {
            text-align: right;
            white-space: nowrap;
        }

        .data-table .center {
            text-align: center;
        }

        .unit-name {
            font-weight: bold;
        }

        .unit-plate {
            margin-top: 1pt;
            color: #666666;
            font-family: "DejaVu Sans Mono", monospace;
            font-size: 7.6pt;
        }

        .addon-row td {
            padding-top: 1pt;
            padding-bottom: 4pt;
            border-bottom: 0.6pt solid #dedede;
            color: #555555;
            font-size: 7.8pt;
        }

        .addon-note {
            padding-left: 12pt;
        }

        .totals-wrap {
            margin-top: 6pt;
            page-break-inside: avoid;
        }

        .totals {
            width: 48%;
            margin-left: 52%;
        }

        .totals td {
            padding: 2.5pt 0;
            font-size: 8.5pt;
            vertical-align: top;
        }

        .totals .amount {
            text-align: right;
            white-space: nowrap;
        }

        .totals tr.subtotal td {
            padding-top: 6pt;
            border-top: 0.8pt solid #bdbdbd;
            font-weight: bold;
        }

        .totals tr.final td {
            padding-top: 6pt;
            border-top: 0.8pt solid #9a9a9a;
            font-weight: bold;
            font-size: 9pt;
        }

        .totals .outstanding {
            font-size: 12pt;
            font-weight: bold;
        }

        .note-box {
            margin-top: 7pt;
            padding: 5pt 9pt;
            border: 0.7pt solid #d5d5d5;
            background: #fafafa;
            color: #333333;
            font-size: 8.3pt;
            page-break-inside: avoid;
        }

        .note-box p {
            margin: 0;
        }

        .note-box p + p {
            margin-top: 4pt;
        }

        .empty {
            padding: 7pt 4pt;
            color: #666666;
            font-size: 8.3pt;
        }

        .keep {
            page-break-inside: avoid;
        }
    </style>
</head>
<body>
    <table class="header">
        <tr>
            <td style="width: 55%;">
                <div class="brand">{{ $invoice['issuer']['name'] }}</div>
                <div class="issuer">
                    {{ $invoice['issuer']['address'] }}<br>
                    {{ $invoice['issuer']['email'] }}<br>
                    {{ $invoice['issuer']['phone'] }}
                </div>
            </td>
            <td style="width: 45%;">
                <div class="doc-title">INVOICE</div>
                <div class="doc-meta">
                    Nomor invoice<br>
                    <strong>{{ $invoice['invoice']['number'] }}</strong><br>
                    Tanggal terbit {{ $invoice['invoice']['issued_at'] }}<br>
                    <span class="status">{{ $invoice['invoice']['status'] }}</span>
                </div>
            </td>
        </tr>
    </table>

    <div class="rule"></div>

    <table class="info">
        <tr>
            <td>
                <div class="label">Ditagihkan kepada</div>
                <div class="value">
                    <strong>{{ $invoice['customer']['name'] }}</strong><br>
                    {{ $invoice['customer']['email'] }}<br>
                    @if ($invoice['customer']['phone'])
                        {{ $invoice['customer']['phone'] }}
                    @endif
                </div>
            </td>
            <td>
                <div class="label">Detail pesanan</div>
                <div class="value">
                    Kode booking <strong>{{ $invoice['order']['booking_code'] }}</strong><br>
                    Tanggal pesan {{ $invoice['order']['ordered_at'] }}<br>
                    Status rental {{ $invoice['order']['status'] }}
                </div>
            </td>
        </tr>
    </table>

    <div class="section-title first">Rincian unit</div>
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 4%;" class="center">No</th>
                <th style="width: 24%;">Kendaraan</th>
                <th style="width: 29%;">Periode</th>
                <th style="width: 5%;" class="center">Hari</th>
                <th style="width: 12%;" class="num">Tarif per hari</th>
                <th style="width: 12%;" class="num">Sewa</th>
                <th style="width: 14%;" class="num">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($invoice['items'] as $item)
                <tr>
                    <td class="center">{{ $item['no'] }}</td>
                    <td>
                        <div class="unit-name">{{ $item['vehicle'] }}</div>
                        @if ($item['license_plate'])
                            <div class="unit-plate">{{ $item['license_plate'] }}</div>
                        @endif
                    </td>
                    <td>{{ $item['period'] }}</td>
                    <td class="center">{{ $item['days'] }}</td>
                    <td class="num">{{ $item['daily_rate'] }}</td>
                    <td class="num">{{ $item['rent'] }}</td>
                    <td class="num">{{ $item['subtotal'] }}</td>
                </tr>
                @if (count($item['addons']) > 0)
                    <tr class="addon-row">
                        <td></td>
                        <td colspan="6" class="addon-note">
                            Layanan tambahan:
                            @foreach ($item['addons'] as $addon)
                                {{ $addon['name'] }}, {{ $addon['formatted'] }}@if (!$loop->last); @endif
                            @endforeach
                        </td>
                    </tr>
                @endif
            @endforeach
        </tbody>
    </table>

    <div class="totals-wrap">
        <table class="totals">
            <tr>
                <td>Sewa kendaraan</td>
                <td class="amount">{{ $invoice['totals']['rent'] }}</td>
            </tr>
            <tr>
                <td>Layanan tambahan</td>
                <td class="amount">{{ $invoice['totals']['addons'] }}</td>
            </tr>
            @if ($invoice['totals']['fine_raw'] > 0)
                <tr>
                    <td>Denda</td>
                    <td class="amount">{{ $invoice['totals']['fine'] }}</td>
                </tr>
            @endif
            <tr class="subtotal">
                <td>Total tagihan</td>
                <td class="amount">{{ $invoice['totals']['grand_total'] }}</td>
            </tr>
            <tr>
                <td>Pembayaran terverifikasi</td>
                <td class="amount">{{ $invoice['totals']['verified'] }}</td>
            </tr>
            <tr class="final">
                <td>Sisa tagihan</td>
                <td class="amount outstanding">{{ $invoice['totals']['outstanding'] }}</td>
            </tr>
        </table>
    </div>

    <div class="section-title keep">Riwayat pembayaran</div>
    @if (count($invoice['payments']) > 0)
        <table class="data-table">
            <thead>
                <tr>
                    <th style="width: 20%;">Tanggal</th>
                    <th style="width: 14%;">Jenis</th>
                    <th style="width: 16%;">Metode</th>
                    <th style="width: 18%;" class="num">Jumlah</th>
                    <th style="width: 32%;">Status</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($invoice['payments'] as $payment)
                    <tr>
                        <td>{{ $payment['date'] }}</td>
                        <td>{{ $payment['type'] }}</td>
                        <td>{{ $payment['method'] }}</td>
                        <td class="num">{{ $payment['amount'] }}</td>
                        <td>{{ $payment['status'] }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @else
        <div class="empty">Belum ada pembayaran.</div>
    @endif

    @if (count($invoice['returns']) > 0)
        <div class="section-title keep">Pengembalian unit</div>
        <table class="data-table">
            <thead>
                <tr>
                    <th style="width: 25%;">Unit</th>
                    <th style="width: 17%;">Tanggal kembali</th>
                    <th style="width: 12%;" class="center">Terlambat (hari)</th>
                    <th style="width: 17%;" class="num">Denda</th>
                    <th style="width: 29%;">Catatan</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($invoice['returns'] as $return)
                    <tr>
                        <td>
                            <span class="unit-name">{{ $return['unit'] }}</span>
                            @if ($return['license_plate'])
                                <div class="unit-plate">{{ $return['license_plate'] }}</div>
                            @endif
                        </td>
                        <td>{{ $return['return_date'] }}</td>
                        <td class="center">{{ $return['late_days'] }}</td>
                        <td class="num">{{ $return['fine'] }}</td>
                        <td>{{ $return['notes'] ?: '-' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    @if ($invoice['notes'] || $invoice['payment_instruction'])
        <div class="note-box">
            @if ($invoice['notes'])
                <p><strong>Catatan pesanan:</strong> {{ $invoice['notes'] }}</p>
            @endif
            @if ($invoice['payment_instruction'])
                <p><strong>Petunjuk pembayaran:</strong> {{ $invoice['payment_instruction'] }}</p>
            @endif
        </div>
    @endif
</body>
</html>
