<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/stripe-helper.php';

only_method('POST');

$body        = get_json_body();
$programmeId = clean_text($body['programmeId'] ?? '', 60);
$email       = clean_email($body['email']      ?? '');
$nom         = clean_text($body['nom']         ?? '', 120);

if (!$programmeId || !$email) {
    json_response(400, ['error' => 'Informations manquantes.']);
}

if (!isset(PROGRAMMES[$programmeId])) {
    json_response(404, ['error' => 'Programme introuvable.']);
}

$programme = PROGRAMMES[$programmeId];

$result = stripe_request('POST', 'checkout/sessions', [
    'mode'                                                    => 'payment',
    'customer_email'                                          => $email,
    'locale'                                                  => 'fr',
    'line_items[0][price_data][currency]'                     => 'eur',
    'line_items[0][price_data][product_data][name]'           => $programme['nom'],
    'line_items[0][price_data][product_data][description]'    => 'Programme PDF — Citadel Coaching',
    'line_items[0][price_data][unit_amount]'                  => $programme['prix'] * 100,
    'line_items[0][quantity]'                                 => 1,
    'metadata[programmeId]'                                   => $programmeId,
    'metadata[nom]'                                           => $nom,
    'success_url'                                             => SITE_URL . '/succes-programme?session_id={CHECKOUT_SESSION_ID}',
    'cancel_url'                                              => SITE_URL . '/programmes/' . $programmeId,
]);

if ($result['status'] !== 200) {
    stripe_error_response($result);
}

json_response(200, ['url' => $result['body']['url']]);
