<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/stripe-helper.php';

only_method('GET');

$sessionId = $_GET['session_id'] ?? '';
if (!valid_session_id($sessionId)) {
    json_response(400, ['error' => 'session_id invalide ou manquant.']);
}

$result = stripe_request('GET', 'checkout/sessions/' . urlencode($sessionId));
if ($result['status'] === 404) {
    json_response(404, ['error' => 'Paiement introuvable.']);
}
if ($result['status'] !== 200) {
    stripe_error_response($result);
}

$session = $result['body'];

if (($session['payment_status'] ?? '') !== 'paid') {
    json_response(402, ['error' => 'Paiement non confirmé.']);
}

$programmeId = $session['metadata']['programmeId'] ?? '';

if (!$programmeId || !isset(PROGRAMMES[$programmeId])) {
    json_response(404, ['error' => 'Programme introuvable.']);
}

json_response(200, [
    'nom'           => PROGRAMMES[$programmeId]['nom'],
    'pdfUrl'        => PDF_URLS[$programmeId] ?? '',
    'customerEmail' => $session['customer_details']['email'] ?? '',
]);
